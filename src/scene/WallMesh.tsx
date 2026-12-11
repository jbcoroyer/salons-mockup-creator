import { useCursor } from '@react-three/drei'
import { useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import type { Wall, WallMaterial } from '@/presets'
import { wallMaterialColor } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'

type WallMeshProps = {
  wall: Wall
}

/** Mur cliquable — hover + sélection avec feedback doux. */
export function WallMesh({ wall }: WallMeshProps) {
  const selectedWallId = useEditorStore((s) => s.selectedWallId)
  const selectWall = useEditorStore((s) => s.selectWall)
  const setHoveredWall = useEditorStore((s) => s.setHoveredWall)
  const [localHover, setLocalHover] = useState(false)

  const selected = selectedWallId === wall.id
  const highlighted = selected || localHover
  useCursor(localHover)

  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const dx = x1 - x0
  const dz = z1 - z0
  const length = Math.hypot(dx, dz)
  if (length < 0.1) return null

  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const rotationY = Math.atan2(dx, dz)
  const base = wallMaterialColor(wall.material as WallMaterial)
  const color = selected ? '#c4a484' : localHover ? '#e2d4c2' : base

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectWall(wall.id)
  }

  return (
    <mesh
      position={[midX, wall.height / 2, midZ]}
      rotation={[0, rotationY, 0]}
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
        color={color}
        roughness={0.82}
        metalness={0.02}
        emissive={highlighted ? '#8b5e3c' : '#000000'}
        emissiveIntensity={selected ? 0.12 : localHover ? 0.06 : 0}
      />
    </mesh>
  )
}
