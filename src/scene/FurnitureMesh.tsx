import { useCursor } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FURNITURE_FINISH_COLORS,
  getCatalogFurniture,
  type FurnitureFinish,
} from '@/catalog/furniture'
import { hitFloorAtClient } from '@/lib/dropOnFloor'
import type { PlacedFurniture } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const EMPTY: PlacedFurniture[] = []

function FurniturePiece({ item }: { item: PlacedFurniture }) {
  const selected = useEditorStore((s) => s.selectedFurnitureId === item.id)
  const selectFurniture = useEditorStore((s) => s.selectFurniture)
  const moveSelectedFurniture = useEditorStore((s) => s.moveSelectedFurniture)
  const setOrbitControlsEnabled = useEditorStore(
    (s) => s.setOrbitControlsEnabled,
  )
  const { camera, gl } = useThree()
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

  const mat = useMemo(
    () => ({
      color,
      roughness: 0.72,
      metalness: finish === 'alu' ? 0.35 : 0.04,
      envMapIntensity: 0.28,
    }),
    [color, finish],
  )

  const endDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setOrbitControlsEnabled(true)
  }

  useEffect(
    () => () => {
      if (dragRef.current) {
        dragRef.current = null
        setOrbitControlsEnabled(true)
      }
    },
    [setOrbitControlsEnabled],
  )

  useCursor(hover && !item.locked)

  if (!cat || item.hidden) return null

  const w = item.width ?? cat.width
  const d = item.depth ?? cat.depth
  const h = item.height ?? cat.height
  const shape = cat.shape ?? 'box'
  const rotY = ((item.rotationY ?? 0) * Math.PI) / 180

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
    setOrbitControlsEnabled(false)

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

    const finish = () => {
      endDrag()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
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
      {shape === 'round' ? (
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[w / 2, w / 2, h, 24]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      ) : (
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      )}
      {/* Plateau / assise hint pour tables & chaises */}
      {cat.kind.startsWith('table') || cat.kind === 'counter' ? (
        <mesh position={[0, h - 1.2, 0]} castShadow>
          <boxGeometry
            args={[
              shape === 'round' ? w * 0.98 : w + 2,
              2.4,
              shape === 'round' ? w * 0.98 : d + 2,
            ]}
          />
          <meshStandardMaterial
            color="#ebe6de"
            roughness={0.55}
            metalness={0.05}
            envMapIntensity={0.22}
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
