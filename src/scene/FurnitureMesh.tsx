import { useCursor, useGLTF } from '@react-three/drei'
import { type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { LOADING_IDS, useAppLoading } from '@/lib/appLoading'
import {
  Box3,
  Color,
  Vector3,
  type Group,
  type Mesh,
  type Object3D,
} from 'three'
import {
  catalogFurniture,
  FURNITURE_FINISH_COLORS,
  furnitureModelUrl,
  getCatalogFurniture,
  type CatalogFurniture,
  type FurnitureFinish,
} from '@/catalog/furniture'
import { furnitureStoreFromWorld } from '@/lib/gizmoPlacement'
import {
  GIZMO_SCREEN_SIZE,
  isGizmoPointerTarget,
} from '@/lib/gizmoInteraction'
import { FURNITURE_SNAP_CM } from '@/lib/furniturePlacement'
import type { PlacedFurniture } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import {
  BfFurnitureMesh,
  isBfCatalogItem,
  usesBfProceduralMesh,
} from './BfFurnitureMeshes'
import { SelectionGizmo } from './SelectionGizmo'
import { dressFurnitureTree } from './furniturePbr'
import { useFurnitureSurfaceMaps } from './pbrTextures'

const EMPTY: PlacedFurniture[] = []

/** Heuristique : modèles Poly Haven / 3dassets en mètres si bbox < ~20. */
function unitToCm(size: Vector3): number {
  const max = Math.max(size.x, size.y, size.z)
  return max > 0 && max < 20 ? 100 : 1
}

function prepareClone(
  scene: Object3D,
  finish: FurnitureFinish,
  tint: string,
  /** GLB BF déjà teintés (blanc/chrome/verre) — ne pas écraser. */
  preserveMaterials = false,
): Object3D {
  const clone = scene.clone(true)
  const tintColor = new Color(tint)
  clone.traverse((obj) => {
    const mesh = obj as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      if (!mat) continue
      const m = mat as {
        roughness?: number
        metalness?: number
        envMapIntensity?: number
        transparent?: boolean
        color?: Color
        map?: unknown
        clone: () => typeof mat
      }
      const copy = m.clone() as typeof m
      if (preserveMaterials) {
        if (copy.envMapIntensity != null) {
          copy.envMapIntensity = Math.max(copy.envMapIntensity ?? 0.3, 0.3)
        }
        mesh.material = copy as Mesh['material']
        continue
      }
      if (copy.roughness != null) {
        copy.roughness = Math.min(Math.max(copy.roughness ?? 0.65, 0.45), 0.92)
      }
      if (copy.metalness != null && finish !== 'alu') {
        copy.metalness = Math.min(copy.metalness ?? 0.05, 0.12)
      }
      if (copy.envMapIntensity != null) copy.envMapIntensity = 0.3
      if (copy.color && (finish === 'white' || finish === 'black') && !copy.map) {
        copy.color.copy(tintColor)
      }
      mesh.material = copy as Mesh['material']
    }
  })
  return clone
}

function fitModelToCatalog(
  root: Object3D,
  width: number,
  depth: number,
  height: number,
): { scale: number; offset: [number, number, number] } {
  const box = new Box3().setFromObject(root)
  const size = new Vector3()
  box.getSize(size)
  const center = new Vector3()
  box.getCenter(center)
  if (size.y < 1e-4) {
    return { scale: 1, offset: [0, 0, 0] }
  }
  const toCm = unitToCm(size)
  const nativeW = size.x * toCm
  const nativeH = size.y * toCm
  const nativeD = size.z * toCm
  const sx = width / Math.max(nativeW, 1e-3)
  const sy = height / Math.max(nativeH, 1e-3)
  const sz = depth / Math.max(nativeD, 1e-3)
  const fit = Math.min(sx, sy, sz)
  const scale = fit * toCm
  return {
    scale,
    offset: [-center.x * scale, -box.min.y * scale, -center.z * scale],
  }
}

function FurnitureGlb({
  url,
  width,
  depth,
  height,
  finish,
  tint,
  preserveMaterials = false,
}: {
  url: string
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  tint: string
  preserveMaterials?: boolean
}) {
  const { scene } = useGLTF(url)
  const maps = useFurnitureSurfaceMaps()
  const model = useMemo(() => {
    const clone = prepareClone(scene, finish, tint, preserveMaterials)
    dressFurnitureTree(clone, maps)
    return clone
  }, [scene, finish, tint, preserveMaterials, maps])
  const fit = useMemo(
    () => fitModelToCatalog(model, width, depth, height),
    [model, width, depth, height],
  )

  return (
    <group scale={fit.scale} position={fit.offset}>
      <primitive object={model} />
    </group>
  )
}

function FurnitureProxy({
  cat,
  width,
  depth,
  height,
  finish,
  color,
}: {
  cat: CatalogFurniture
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  color: string
}) {
  const shape = cat.shape ?? 'box'
  const maps = useFurnitureSurfaceMaps()
  const surface = finish === 'alu' ? maps.metal : maps.laminate
  const mat = useMemo(
    () => ({
      color,
      roughness: 0.72,
      metalness: finish === 'alu' ? 0.35 : 0.04,
      envMapIntensity: 0.28,
      map: surface.map,
      roughnessMap: surface.roughnessMap,
      normalMap: surface.normalMap,
      normalScale: surface.normalScale,
    }),
    [color, finish, surface],
  )

  return (
    <>
      {shape === 'round' ? (
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[width / 2, width / 2, height, 24]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      ) : (
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      )}
    </>
  )
}

/** Fallback Suspense : mesh BF si catalogue guide, sinon proxy + overlay. */
function FurnitureGlbFallback({
  cat,
  width,
  depth,
  height,
  finish,
  color,
}: {
  cat: CatalogFurniture
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  color: string
}) {
  useEffect(() => {
    const id = `${LOADING_IDS.glb}:${cat.id}`
    useAppLoading
      .getState()
      .begin(id, 'glb', `Chargement — ${cat.label}…`)
    return () => {
      useAppLoading.getState().end(id)
    }
  }, [cat.id, cat.label])

  if (isBfCatalogItem(cat)) {
    return (
      <BfFurnitureMesh
        cat={cat}
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  }

  return (
    <FurnitureProxy
      cat={cat}
      width={width}
      depth={depth}
      height={height}
      finish={finish}
      color={color}
    />
  )
}

function FurnitureBody({
  cat,
  width,
  depth,
  height,
  finish,
  color,
}: {
  cat: CatalogFurniture
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  color: string
}) {
  if (usesBfProceduralMesh(cat)) {
    return (
      <BfFurnitureMesh
        cat={cat}
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  }
  const modelUrl = furnitureModelUrl(cat)
  if (modelUrl) {
    return (
      <Suspense
        fallback={
          <FurnitureGlbFallback
            cat={cat}
            width={width}
            depth={depth}
            height={height}
            finish={finish}
            color={color}
          />
        }
      >
        <FurnitureGlb
          url={modelUrl}
          width={width}
          depth={depth}
          height={height}
          finish={finish}
          tint={color}
          preserveMaterials={isBfCatalogItem(cat)}
        />
      </Suspense>
    )
  }
  return (
    <FurnitureProxy
      cat={cat}
      width={width}
      depth={depth}
      height={height}
      finish={finish}
      color={color}
    />
  )
}

function FurniturePiece({ item }: { item: PlacedFurniture }) {
  const selected = useEditorStore((s) => s.selectedFurnitureId === item.id)
  const selectFurniture = useEditorStore((s) => s.selectFurniture)
  const moveSelectedFurniture = useEditorStore((s) => s.moveSelectedFurniture)
  const groupRef = useRef<Group>(null)
  const [hover, setHover] = useState(false)
  const [gizmoDragging, setGizmoDragging] = useState(false)

  const cat = getCatalogFurniture(item.catalogId)
  const finish = (item.finish ?? cat?.finish ?? 'white') as FurnitureFinish
  const color = FURNITURE_FINISH_COLORS[finish]

  useCursor(hover && !item.locked)

  if (!cat || item.hidden) return null

  const w = item.width ?? cat.width
  const d = item.depth ?? cat.depth
  const h = item.height ?? cat.height
  const rotY = ((item.rotationY ?? 0) * Math.PI) / 180
  const modelUrl = furnitureModelUrl(cat)
  const shape = cat.shape ?? 'box'
  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    // Flèche gizmo survolée : ne pas voler la sélection (mesh derrière)
    if (isGizmoPointerTarget()) return
    selectFurniture(item.id)
  }

  const onGizmoDragEnd = (obj: Object3D) => {
    setGizmoDragging(false)
    // Sol : rester à Y = 0
    obj.position.y = 0
    const next = furnitureStoreFromWorld(obj.position.x, obj.position.z)
    moveSelectedFurniture(next.x, next.z)
  }

  return (
    <>
      <group
        ref={groupRef}
        {...(gizmoDragging
          ? { rotation: [0, rotY, 0] as [number, number, number] }
          : {
              position: [item.x, 0, item.z] as [number, number, number],
              rotation: [0, rotY, 0] as [number, number, number],
            })}
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
      >
        <FurnitureBody
          cat={cat}
          width={w}
          depth={d}
          height={h}
          finish={finish}
          color={color}
        />
        {/* Hitbox catalogue : les GLB ont souvent des géométries trop fines pour le pick */}
        {modelUrl ? (
          <mesh position={[0, h / 2, 0]} userData={{ furnitureHitTarget: true }}>
            {shape === 'round' ? (
              <cylinderGeometry args={[w / 2, w / 2, h, 16]} />
            ) : (
              <boxGeometry args={[w, h, d]} />
            )}
            <meshBasicMaterial
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        ) : null}
        {selected ? (
          <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.62, 32]}
            />
            <meshBasicMaterial color="#3b82f6" transparent opacity={0.85} />
          </mesh>
        ) : null}
      </group>

      {selected && !item.locked ? (
        <SelectionGizmo
          object={groupRef}
          active
          space="world"
          axes={{ showX: true, showY: false, showZ: true }}
          size={GIZMO_SCREEN_SIZE}
          translationSnap={FURNITURE_SNAP_CM}
          onDragStart={() => setGizmoDragging(true)}
          onDragEnd={onGizmoDragEnd}
        />
      ) : null}
    </>
  )
}

export function StandFurniture() {
  const furniture = useEditorStore((s) => s.stand.furniture ?? EMPTY)
  return (
    <group>
      {furniture.map((it) => (
        <FurniturePiece key={it.id} item={it} />
      ))}
    </group>
  )
}

/** Précharge tous les GLB catalogue (dont BF). */
for (const url of new Set(
  catalogFurniture
    .map((c) => furnitureModelUrl(c))
    .filter((u): u is string => !!u),
)) {
  useGLTF.preload(url)
}
