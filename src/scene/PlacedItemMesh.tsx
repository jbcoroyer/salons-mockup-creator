import { useCursor } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { FINISH_COLORS } from '@/catalog/elements'
import { resolvePlacedElement } from '@/lib/placedItems'
import {
  aisleLocalSign,
  bakeZoneCanvas,
  wallLength,
  wallRotationY,
} from '@/lib/printZones'
import type { PlacedItem, Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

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
  const setOrbitControlsEnabled = useEditorStore(
    (s) => s.setOrbitControlsEnabled,
  )
  const asset = useEditorStore((s) =>
    item.assetId ? s.assets[item.assetId] : undefined,
  )
  const [hover, setHover] = useState(false)
  const dragRef = useRef<{
    startFaceX: number
    startFaceY: number
    origX: number
    origY: number
  } | null>(null)

  const endDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setOrbitControlsEnabled(true)
  }

  useEffect(
    () => () => {
      // Restaure la caméra si le mesh disparaît en plein drag
      if (dragRef.current) {
        dragRef.current = null
        setOrbitControlsEnabled(true)
      }
    },
    [setOrbitControlsEnabled],
  )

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
  const faceX = aisle * (wall.thickness / 2 + catalog.depth / 2 + 0.4)
  const localZ = -len / 2 + item.x + catalog.width / 2
  const localY = -wall.height / 2 + item.y + catalog.height / 2
  const frameColor = FINISH_COLORS[catalog.finish]
  const isScreen = catalog.kind === 'screen'
  const isLightbox = catalog.kind === 'lightbox' || Boolean(catalog.emissive)
  const inset = catalog.kind === 'pvc' || catalog.finish === 'none' ? 0 : 1.8
  const visualW = Math.max(1, catalog.width - inset * 2)
  const visualH = Math.max(1, catalog.height - inset * 2)

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectItem(item.id)
    if (item.locked) return
    const face = faceFromLocalHit(e, wall)
    dragRef.current = {
      startFaceX: face.x,
      startFaceY: face.y,
      origX: item.x,
      origY: item.y,
    }
    // OrbitControls écoute le DOM : stopPropagation R3F ne suffit pas
    setOrbitControlsEnabled(false)
    const finish = () => {
      endDrag()
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragRef.current || item.locked) return
    e.stopPropagation()
    const face = faceFromLocalHit(e, wall)
    const dx = face.x - dragRef.current.startFaceX
    const dy = face.y - dragRef.current.startFaceY
    moveSelectedItem(
      dragRef.current.origX + dx,
      dragRef.current.origY + dy,
      true,
    )
  }

  const onPointerUp = () => {
    endDrag()
  }

  return (
    <group position={[faceX, localY, localZ]}>
      <mesh
        castShadow
        receiveShadow
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
      >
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
            <meshBasicMaterial
              map={map}
              toneMapped={false}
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
  )
}

/** Hit monde → coords face mur (x le long, y depuis sol). */
function faceFromLocalHit(
  e: ThreeEvent<PointerEvent>,
  wall: Wall,
): { x: number; y: number } {
  const midX = (wall.start[0] + wall.end[0]) / 2
  const midZ = (wall.start[1] + wall.end[1]) / 2
  const rot = wallRotationY(wall)
  const dx = e.point.x - midX
  const dz = e.point.z - midZ
  const sin = Math.sin(-rot)
  const cos = Math.cos(-rot)
  const localZ = dx * sin + dz * cos
  const len = wallLength(wall)
  return {
    x: localZ + len / 2,
    y: e.point.y,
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
