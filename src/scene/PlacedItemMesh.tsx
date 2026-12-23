import { useCursor } from '@react-three/drei'
import { type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { FINISH_COLORS } from '@/catalog/elements'
import {
  wallItemFaceX,
  wallItemLocalFromStore,
  wallItemStoreFromLocal,
} from '@/lib/gizmoPlacement'
import {
  GIZMO_SCREEN_SIZE,
  isGizmoPointerTarget,
} from '@/lib/gizmoInteraction'
import { resolvePlacedElement } from '@/lib/placedItems'
import {
  aisleLocalSign,
  bakeZoneCanvas,
  wallLength,
  wallRotationY,
} from '@/lib/printZones'
import type { PlacedItem, Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { SelectionGizmo } from './SelectionGizmo'

/** Snapshot stable quand `placedItems` est absent (évite getSnapshot → nouvel []). */
const EMPTY_ITEMS: PlacedItem[] = []

type Props = {
  item: PlacedItem
  wall: Wall
}

/** Cadre / caisson / écran accroché — coords locales au groupe mur. */
export function PlacedItemMesh({ item, wall }: Props) {
  // Ne jamais dépendre de l’objet catalogue entier (nouvelle ref à chaque render).
  const catalog = useMemo(
    () => resolvePlacedElement(item),
    [
      item.catalogId,
      item.width,
      item.height,
      item.depth,
      item.finish,
    ],
  )
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectItem = useEditorStore((s) => s.selectItem)
  const moveSelectedItem = useEditorStore((s) => s.moveSelectedItem)
  const asset = useEditorStore((s) =>
    item.assetId ? s.assets[item.assetId] : undefined,
  )
  const groupRef = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)
  const [gizmoDragging, setGizmoDragging] = useState(false)

  const selected = selectedItemId === item.id
  useCursor(hover && !item.locked)

  const w = catalog?.width ?? 1
  const h = catalog?.height ?? 1
  const d = catalog?.depth ?? 1
  const acceptsVisual = Boolean(catalog?.acceptsVisual)
  const acceptsVideo = Boolean(catalog?.acceptsVideo)
  const offsetX = item.offset[0]
  const offsetY = item.offset[1]

  const edgeGeo = useMemo(
    () =>
      new THREE.EdgesGeometry(
        new THREE.BoxGeometry(d + 0.6, h + 0.6, w + 0.6),
      ),
    [d, h, w],
  )

  const [map, setMap] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    let cancelled = false
    let owned: THREE.Texture | null = null
    let video: HTMLVideoElement | null = null

    const clearMap = () => {
      setMap((prev) => {
        if (prev) prev.dispose()
        return null
      })
    }

    if (!asset?.displayUrl || !acceptsVisual || item.hidden) {
      clearMap()
      return
    }

    const isVideo =
      asset.mime.startsWith('video/') ||
      asset.name.toLowerCase().endsWith('.mp4')

    if (isVideo && acceptsVideo) {
      video = document.createElement('video')
      video.src = asset.displayUrl
      video.crossOrigin = 'anonymous'
      video.loop = true
      video.muted = true
      video.playsInline = true
      void video.play().catch(() => undefined)
      video.onloadeddata = () => {
        if (cancelled || !video) return
        owned = new THREE.VideoTexture(video)
        owned.colorSpace = THREE.SRGBColorSpace
        setMap((prev) => {
          if (prev && prev !== owned) prev.dispose()
          return owned
        })
      }
      return () => {
        cancelled = true
        video?.pause()
      }
    }

    const img = new Image()
    img.decoding = 'async'
    if (!asset.displayUrl.startsWith('blob:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = bakeZoneCanvas(
          img,
          w,
          h,
          item.fit,
          [offsetX, offsetY],
          item.scale,
        )
        owned = new THREE.CanvasTexture(canvas)
        owned.colorSpace = THREE.SRGBColorSpace
        owned.anisotropy = 4
        owned.needsUpdate = true
        setMap((prev) => {
          if (prev && prev !== owned) prev.dispose()
          return owned
        })
      } catch {
        if (!cancelled) clearMap()
      }
    }
    img.onerror = () => {
      if (!cancelled) clearMap()
    }
    img.src = asset.displayUrl

    return () => {
      cancelled = true
    }
  }, [
    acceptsVisual,
    acceptsVideo,
    asset?.displayUrl,
    asset?.mime,
    asset?.name,
    item.hidden,
    item.fit,
    item.scale,
    offsetX,
    offsetY,
    w,
    h,
  ])

  if (!catalog || item.hidden) return null

  const len = wallLength(wall)
  const aisle = aisleLocalSign(wall.side)
  const faceX = wallItemFaceX(aisle, wall.thickness, catalog.depth)
  const local = wallItemLocalFromStore(
    item.x,
    item.y,
    wall.height,
    len,
    catalog.width,
    catalog.height,
    faceX,
  )
  const frameColor = FINISH_COLORS[catalog.finish]
  const isScreen = catalog.kind === 'screen'
  const isLightbox = catalog.kind === 'lightbox' || Boolean(catalog.emissive)
  const inset = catalog.kind === 'pvc' || catalog.finish === 'none' ? 0 : 1.8
  const visualW = Math.max(1, catalog.width - inset * 2)
  const visualH = Math.max(1, catalog.height - inset * 2)
  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (isGizmoPointerTarget()) return
    selectItem(item.id)
  }

  const onGizmoDragEnd = (obj: THREE.Object3D) => {
    setGizmoDragging(false)
    // Profondeur d’accroche fixe — seuls Y (hauteur) et Z (long mur)
    obj.position.x = faceX
    const next = wallItemStoreFromLocal(
      obj.position.y,
      obj.position.z,
      wall.height,
      len,
      catalog.width,
      catalog.height,
    )
    moveSelectedItem(next.x, next.y, true)
  }

  return (
    <>
      <group
        ref={groupRef}
        {...(gizmoDragging
          ? {}
          : { position: [local.x, local.y, local.z] as [number, number, number] })}
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[catalog.depth, catalog.height, catalog.width]} />
          <meshStandardMaterial
            color={isScreen ? '#111111' : frameColor}
            roughness={isScreen ? 0.35 : 0.55}
            metalness={catalog.finish === 'alu' ? 0.55 : 0.05}
            emissive={
              isLightbox ? '#e8eef5' : selected ? '#6a6560' : '#000000'
            }
            emissiveIntensity={
              isLightbox ? 0.45 : selected ? 0.1 : hover ? 0.04 : 0
            }
            transparent={catalog.kind === 'pvc'}
            opacity={catalog.kind === 'pvc' ? 0.92 : 1}
          />
        </mesh>

        {acceptsVisual ? (
          <mesh
            position={[aisle * (catalog.depth / 2 + 0.2), 0, 0]}
            // Même convention que PrintZoneMesh : normale vers l’allée, pas de flip UV
            rotation={[0, aisle > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <planeGeometry args={[visualW, visualH]} />
            {map ? (
              <meshStandardMaterial
                map={map}
                roughness={isScreen ? 0.22 : isLightbox ? 0.42 : 0.76}
                metalness={isScreen ? 0.08 : 0}
                envMapIntensity={isScreen ? 0.35 : 0.12}
                emissive={isScreen || isLightbox ? '#ffffff' : '#000000'}
                emissiveMap={isScreen || isLightbox ? map : undefined}
                emissiveIntensity={isScreen ? 0.42 : isLightbox ? 0.28 : 0}
                toneMapped
                side={THREE.FrontSide}
              />
            ) : (
              <meshStandardMaterial
                color={isScreen ? '#0a0a0a' : '#ece8e1'}
                roughness={isScreen ? 0.25 : 0.7}
                metalness={0}
                emissive={isLightbox ? '#e8eef5' : '#000000'}
                emissiveIntensity={isLightbox ? 0.12 : 0}
                side={THREE.FrontSide}
              />
            )}
          </mesh>
        ) : null}

        {selected ? (
          <lineSegments geometry={edgeGeo}>
            <lineBasicMaterial color="#c45c26" />
          </lineSegments>
        ) : null}
      </group>

      {selected && !item.locked ? (
        <SelectionGizmo
          object={groupRef}
          active
          space="local"
          axes={{ showX: false, showY: true, showZ: true }}
          size={GIZMO_SCREEN_SIZE}
          translationSnap={5}
          onDragStart={() => setGizmoDragging(true)}
          onDragEnd={onGizmoDragEnd}
        />
      ) : null}
    </>
  )
}

/**
 * Hit monde → coords face mur (x le long, y depuis sol).
 * Inverse de la rotation Y Three.js du groupe WallMesh (pas sin/cos(-rot)).
 */
export function faceFromWorldPoint(
  point: THREE.Vector3,
  wall: Wall,
): { x: number; y: number } {
  const midX = (wall.start[0] + wall.end[0]) / 2
  const midZ = (wall.start[1] + wall.end[1]) / 2
  const rot = wallRotationY(wall)
  const dx = point.x - midX
  const dz = point.z - midZ
  const sin = Math.sin(rot)
  const cos = Math.cos(rot)
  // localZ = dx·sin(rot) + dz·cos(rot)  (inverse de R_y)
  const localZ = dx * sin + dz * cos
  const len = wallLength(wall)
  return {
    x: localZ + len / 2,
    y: point.y,
  }
}

export function WallPlacedItems({ wall }: { wall: Wall }) {
  // Selector stable : même référence si placedItems inchangé (pas de .filter ici)
  const all = useEditorStore((s) => s.stand.placedItems ?? EMPTY_ITEMS)
  const items = useMemo(
    () => all.filter((it) => it.attachedToWallId === wall.id),
    [all, wall.id],
  )
  return (
    <>
      {items.map((it) => (
        <PlacedItemMesh key={it.id} item={it} wall={wall} />
      ))}
    </>
  )
}
