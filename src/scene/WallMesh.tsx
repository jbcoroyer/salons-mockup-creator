import { useCursor } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import type { Mesh } from 'three'
import type { Wall, WallMaterial } from '@/presets'
import { wallMaterialColor } from '@/lib/standGeometry'
import { registerWallMesh } from '@/lib/wallHitRegistry'
import { wallLength, wallRotationY } from '@/lib/printZones'
import { isGizmoPointerTarget } from '@/lib/gizmoInteraction'
import { useEditorStore } from '@/store/editorStore'
import { PrintZoneMesh } from './PrintZoneMesh'
import { WallPlacedItems } from './PlacedItemMesh'
import { useWallPbrMaps, wallUsesWoodMaps } from './pbrTextures'

type WallMeshProps = {
  wall: Wall
}

/** Mur cliquable — PBR + zones + objets accrochés. */
export function WallMesh({ wall }: WallMeshProps) {
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const selectedZone = useEditorStore((s) => s.selectedZone)
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectWall = useEditorStore((s) => s.selectWall)
  const setHoveredWall = useEditorStore((s) => s.setHoveredWall)
  const [localHover, setLocalHover] = useState(false)
  const meshRef = useRef<Mesh>(null)

  const selected =
    selectedWallId === wall.id && !selectedZone && !selectedItemId
  const highlighted = selected || localHover
  useCursor(localHover)

  const length = wallLength(wall)
  const maps = useWallPbrMaps(
    Math.max(length, 1),
    wall.height,
    wall.material as WallMaterial,
  )
  useEffect(() => {
    registerWallMesh(wall.id, meshRef.current)
    return () => registerWallMesh(wall.id, null)
  }, [wall.id, length, wall.height, wall.thickness])

  if (length < 0.1) return null

  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const rotationY = wallRotationY(wall)
  const wood = wallUsesWoodMaps(wall.material as WallMaterial)
  const base = wallMaterialColor(wall.material as WallMaterial)
  const color = wood
    ? selected
      ? '#c4b8a8'
      : localHover
        ? '#d8d2c8'
        : base
    : selected
      ? '#d3e3fd'
      : localHover
        ? '#e8f0fe'
        : base

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    // Flèche gizmo (souvent au-dessus du mur) : ne pas voler la sélection
    if (isGizmoPointerTarget()) return
    const state = useEditorStore.getState()
    // Cadre sélectionné sur ce mur : le raycast mur passe derrière les flèches —
    // désélection uniquement via clic vide (onPointerMissed).
    if (state.selectedItemId) {
      const item = (state.stand.placedItems ?? []).find(
        (it) => it.id === state.selectedItemId,
      )
      if (
        item &&
        !item.locked &&
        item.attachedToWallId === wall.id
      ) {
        return
      }
    }
    selectWall(wall.id)
    state.selectItem(null)
  }

  return (
    <group position={[midX, wall.height / 2, midZ]} rotation={[0, rotationY, 0]}>
      <mesh
        ref={meshRef}
        castShadow
        receiveShadow
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation()
          setLocalHover(true)
          setHoveredWall(wall.id)
        }}
        onPointerOut={() => {
          setLocalHover(false)
          setHoveredWall(null)
        }}
      >
        <boxGeometry args={[wall.thickness, wall.height, length]} />
        <meshStandardMaterial
          map={maps.map}
          roughnessMap={maps.roughnessMap}
          normalMap={maps.normalMap}
          normalScale={maps.normalScale}
          color={color}
          roughness={wood ? 0.74 : 0.62}
          metalness={0.02}
          envMapIntensity={wood ? 0.38 : 0.22}
          emissive={highlighted ? '#4a4844' : '#000000'}
          emissiveIntensity={selected ? 0.05 : localHover ? 0.025 : 0}
        />
      </mesh>

      {wall.printZones.map((zone) => (
        <PrintZoneMesh key={zone.id} wall={wall} zone={zone} />
      ))}
      <WallPlacedItems wall={wall} />
    </group>
  )
}
