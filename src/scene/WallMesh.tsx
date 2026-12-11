import { useCursor } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import type { Mesh } from 'three'
import type { Wall, WallMaterial } from '@/presets'
import { wallMaterialColor } from '@/lib/standGeometry'
import { registerWallMesh } from '@/lib/wallHitRegistry'
import { wallLength, wallRotationY } from '@/lib/printZones'
import { useEditorStore } from '@/store/editorStore'
import { PrintZoneMesh } from './PrintZoneMesh'
import { WallPlacedItems } from './PlacedItemMesh'
import { useWallPbrMaps } from './pbrTextures'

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
  const maps = useWallPbrMaps(Math.max(length, 1), wall.height)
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
  const base = wallMaterialColor(wall.material as WallMaterial)
  const color = selected ? '#d4b89a' : localHover ? '#e8dccf' : base

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectWall(wall.id)
    useEditorStore.getState().selectItem(null)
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
          roughness={0.78}
          metalness={0.03}
          envMapIntensity={0.55}
          emissive={highlighted ? '#6b5340' : '#000000'}
          emissiveIntensity={selected ? 0.08 : localHover ? 0.04 : 0}
        />
      </mesh>

      {wall.printZones.map((zone) => (
        <PrintZoneMesh key={zone.id} wall={wall} zone={zone} />
      ))}
      <WallPlacedItems wall={wall} />
    </group>
  )
}
