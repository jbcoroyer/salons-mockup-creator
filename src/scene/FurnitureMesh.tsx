import { useCursor, useGLTF } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box3, Color, Vector3, type Mesh, type Object3D } from 'three'
import {
  catalogFurniture,
  FURNITURE_FINISH_COLORS,
  furnitureModelUrl,
  getCatalogFurniture,
  type CatalogFurniture,
  type FurnitureFinish,
} from '@/catalog/furniture'
import { hitFloorAtClient } from '@/lib/dropOnFloor'
import type { PlacedFurniture } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import {
  BfFurnitureMesh,
  usesBfProceduralMesh,
} from './BfFurnitureMeshes'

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
        color?: Color
        map?: unknown
        clone: () => typeof mat
      }
      const copy = m.clone() as typeof m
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
}: {
  url: string
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  tint: string
}) {
  const { scene } = useGLTF(url)
  const model = useMemo(
    () => prepareClone(scene, finish, tint),
    [scene, finish, tint],
  )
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
  const mat = useMemo(
    () => ({
      color,
      roughness: 0.72,
      metalness: finish === 'alu' ? 0.35 : 0.04,
      envMapIntensity: 0.28,
    }),
    [color, finish],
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
      <FurnitureGlb
        url={modelUrl}
        width={width}
        depth={depth}
        height={height}
        finish={finish}
        tint={color}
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

function FurniturePiece({ item }: { item: PlacedFurniture }) {
  const selected = useEditorStore((s) => s.selectedFurnitureId === item.id)
  const selectFurniture = useEditorStore((s) => s.selectFurniture)
  const moveSelectedFurniture = useEditorStore((s) => s.moveSelectedFurniture)
  const setOrbitControlsEnabled = useEditorStore(
    (s) => s.setOrbitControlsEnabled,
  )
  const { camera, gl, controls } = useThree()
  const [hover, setHover] = useState(false)
  const dragRef = useRef<{
    startX: number
    startZ: number
    origX: number
    origZ: number
  } | null>(null)

  const cat = getCatalogFurniture(item.catalogId)
  const finish = (item.finish ?? cat?.finish ?? 'white') as FurnitureFinish
  const color = FURNITURE_FINISH_COLORS[finish]

  const setOrbit = (enabled: boolean) => {
    // Impératif : OrbitControls écoute le DOM avant le re-render React
    if (controls && 'enabled' in controls) {
      ;(controls as { enabled: boolean }).enabled = enabled
    }
    setOrbitControlsEnabled(enabled)
  }

  const endDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setOrbit(true)
  }

  useEffect(
    () => () => {
      if (!dragRef.current) return
      dragRef.current = null
      if (controls && 'enabled' in controls) {
        ;(controls as { enabled: boolean }).enabled = true
      }
      setOrbitControlsEnabled(true)
    },
    [controls, setOrbitControlsEnabled],
  )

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
    selectFurniture(item.id)
    if (item.locked) return

    const hit = hitFloorAtClient(
      e.nativeEvent.clientX,
      e.nativeEvent.clientY,
      gl.domElement,
      camera,
    )
    if (!hit) return

    dragRef.current = {
      startX: hit.x,
      startZ: hit.z,
      origX: item.x,
      origZ: item.z,
    }
    setOrbit(false)

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return
      const next = hitFloorAtClient(
        ev.clientX,
        ev.clientY,
        gl.domElement,
        camera,
      )
      if (!next) return
      moveSelectedFurniture(
        dragRef.current.origX + (next.x - dragRef.current.startX),
        dragRef.current.origZ + (next.z - dragRef.current.startZ),
      )
    }

    const finishDrag = () => {
      endDrag()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
  }

  return (
    <group
      position={[item.x, 0, item.z]}
      rotation={[0, rotY, 0]}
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

/** Précharge les GLB encore référencés (props hors BF). */
for (const url of new Set(
  catalogFurniture
    .filter((c) => !usesBfProceduralMesh(c))
    .map((c) => furnitureModelUrl(c))
    .filter((u): u is string => !!u),
)) {
  useGLTF.preload(url)
}
