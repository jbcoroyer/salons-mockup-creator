import { useMemo } from 'react'
import {
  FURNITURE_FINISH_COLORS,
  getCatalogFurniture,
  type FurnitureFinish,
} from '@/catalog/furniture'
import type { PlacedFurniture } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const EMPTY: PlacedFurniture[] = []

function FurniturePiece({ item }: { item: PlacedFurniture }) {
  const selected = useEditorStore((s) => s.selectedFurnitureId === item.id)
  const selectFurniture = useEditorStore((s) => s.selectFurniture)
  const cat = getCatalogFurniture(item.catalogId)
  if (!cat || item.hidden) return null

  const w = item.width ?? cat.width
  const d = item.depth ?? cat.depth
  const h = item.height ?? cat.height
  const finish = (item.finish ?? cat.finish) as FurnitureFinish
  const color = FURNITURE_FINISH_COLORS[finish]
  const shape = cat.shape ?? 'box'
  const rotY = ((item.rotationY ?? 0) * Math.PI) / 180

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
    <group
      position={[item.x, 0, item.z]}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        selectFurniture(item.id)
      }}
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
          <ringGeometry args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.62, 32]} />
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
