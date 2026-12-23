import { useCursor } from '@react-three/drei'
import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { getShowPreset, type PrintZone, type Wall } from '@/presets'
import { isGizmoPointerTarget } from '@/lib/gizmoInteraction'
import {
  aisleLocalSign,
  bakeZoneCanvas,
  wallLength,
} from '@/lib/printZones'
import { useEditorStore } from '@/store/editorStore'

type Props = {
  wall: Wall
  zone: PrintZone
}

export function PrintZoneMesh({ wall, zone }: Props) {
  const assetId = zone.assetId
  const asset = useEditorStore((s) =>
    assetId ? s.assets[assetId] : undefined,
  )
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const selectZone = useEditorStore((s) => s.selectZone)
  const showBleed = useEditorStore((s) => s.showBleedOverlay)
  const bleedCm = useEditorStore(
    (s) => getShowPreset(s.selectedPresetId)?.bleedCm ?? 5,
  )

  const selected =
    selectedZone?.wallId === wall.id && selectedZone.zoneId === zone.id
  const [hover, setHover] = useState(false)
  useCursor(hover)

  const len = wallLength(wall)
  const aisle = aisleLocalSign(wall.side)
  const faceX = aisle * (wall.thickness / 2 + 0.8)

  const localZ = -len / 2 + zone.x + zone.width / 2
  const localY = -wall.height / 2 + zone.y + zone.height / 2

  const [map, setMap] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    let cancelled = false
    let tex: THREE.CanvasTexture | null = null

    if (!asset?.displayUrl) {
      setMap(null)
      return
    }

    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = bakeZoneCanvas(
          img,
          zone.width,
          zone.height,
          zone.fit,
          zone.offset,
          zone.scale,
        )
        tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = 4
        tex.needsUpdate = true
        setMap(tex)
      } catch {
        setMap(null)
      }
    }
    img.onerror = () => {
      if (!cancelled) setMap(null)
    }
    img.src = asset.displayUrl

    return () => {
      cancelled = true
      tex?.dispose()
    }
  }, [
    asset?.displayUrl,
    zone.width,
    zone.height,
    zone.fit,
    zone.offset[0],
    zone.offset[1],
    zone.scale,
  ])

  const planeGeo = useMemo(
    () => new THREE.PlaneGeometry(zone.width, zone.height),
    [zone.width, zone.height],
  )
  const edgeGeo = useMemo(
    () => new THREE.EdgesGeometry(planeGeo),
    [planeGeo],
  )
  const bleedInset = showBleed
    ? Math.min(bleedCm, zone.width / 4, zone.height / 4)
    : 0
  const bleedGeo = useMemo(() => {
    if (bleedInset <= 0) return null
    return new THREE.EdgesGeometry(
      new THREE.PlaneGeometry(
        Math.max(2, zone.width - bleedInset * 2),
        Math.max(2, zone.height - bleedInset * 2),
      ),
    )
  }, [bleedInset, zone.height, zone.width])

  useEffect(() => () => planeGeo.dispose(), [planeGeo])
  useEffect(() => () => edgeGeo.dispose(), [edgeGeo])
  useEffect(() => () => bleedGeo?.dispose(), [bleedGeo])

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (isGizmoPointerTarget()) return
    // Même logique que WallMesh : cadre sélectionné sur ce mur → ignore
    const state = useEditorStore.getState()
    if (state.selectedItemId) {
      const item = (state.stand.placedItems ?? []).find(
        (it) => it.id === state.selectedItemId,
      )
      if (item && !item.locked && item.attachedToWallId === wall.id) {
        return
      }
    }
    selectZone({ wallId: wall.id, zoneId: zone.id })
  }

  const emptyColor = selected ? '#d3e3fd' : hover ? '#e8f0fe' : '#f1f3f4'
  const edgeColor = selected ? '#0b57d0' : hover ? '#5f6368' : '#dadce0'

  /**
   * Normale vers l’allée (FrontSide lisible, pas de DoubleSide = pas de miroir).
   * rotY +π/2 → normale +X ; rotY −π/2 → normale −X.
   * Pas de flip UV : le UV natif est correct quand la face avant regarde l’allée.
   */
  const planeRotY = aisle > 0 ? Math.PI / 2 : -Math.PI / 2

  return (
    <group position={[faceX, localY, localZ]} rotation={[0, planeRotY, 0]}>
      <mesh
        geometry={planeGeo}
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
        castShadow
        receiveShadow
      >
        {map ? (
          <meshStandardMaterial
            map={map}
            roughness={0.78}
            metalness={0}
            envMapIntensity={0.12}
            side={THREE.FrontSide}
          />
        ) : (
          <meshStandardMaterial
            color={emptyColor}
            roughness={0.7}
            metalness={0.02}
            emissive={selected ? '#0b57d0' : '#000000'}
            emissiveIntensity={selected ? 0.1 : 0}
            side={THREE.FrontSide}
          />
        )}
      </mesh>

      <lineSegments position={[0, 0, 0.15]} geometry={edgeGeo}>
        <lineBasicMaterial color={edgeColor} />
      </lineSegments>

      {bleedGeo ? (
        <lineSegments position={[0, 0, 0.2]} geometry={bleedGeo}>
          <lineBasicMaterial color="#c45c3a" transparent opacity={0.8} />
        </lineSegments>
      ) : null}

      {!map ? (
        <group position={[0, 0, 0.1]}>
          <mesh>
            <planeGeometry args={[Math.min(zone.width * 0.35, 40), 2]} />
            <meshBasicMaterial color="#d4c8b8" />
          </mesh>
          <mesh>
            <planeGeometry args={[2, Math.min(zone.height * 0.35, 40)]} />
            <meshBasicMaterial color="#d4c8b8" />
          </mesh>
        </group>
      ) : null}
    </group>
  )
}
