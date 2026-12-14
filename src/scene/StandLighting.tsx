import { useMemo } from 'react'
import { aisleLocalSign, wallLength, wallRotationY } from '@/lib/printZones'
import type { Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const LED = {
  color: '#f2f6ff',
  emissive: '#e8f0ff',
  intensity: 2.4,
} as const

/** Bande LED fine (émissive, bloom-friendly). */
function LedStrip({
  args,
  position,
}: {
  args: [number, number, number]
  position: [number, number, number]
}) {
  return (
    <mesh position={position} castShadow={false}>
      <boxGeometry args={args} />
      <meshStandardMaterial
        color={LED.color}
        emissive={LED.emissive}
        emissiveIntensity={LED.intensity}
        roughness={0.35}
        metalness={0.05}
        toneMapped={false}
      />
    </mesh>
  )
}

/** LED plinthe + corniche sur chaque mur (face allée). */
function WallLeds({ wall, corniceH }: { wall: Wall; corniceH: number }) {
  const len = wallLength(wall)
  if (len < 1) return null
  const aisle = aisleLocalSign(wall.side)
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const rotY = wallRotationY(wall)
  const faceX = aisle * (wall.thickness / 2 + 0.6)
  const stripLen = Math.max(10, len - 8)

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotY, 0]}>
      <LedStrip args={[1.2, 1.6, stripLen]} position={[faceX, 3.2, 0]} />
      {corniceH > 0 ? (
        <LedStrip
          args={[2.2, 1.4, stripLen]}
          position={[faceX + aisle * 1.2, wall.height + corniceH * 0.15, 0]}
        />
      ) : null}
    </group>
  )
}

/**
 * Spots plafond soft au-dessus du stand.
 * Shadows via Directional SoftShadows seulement (FPS).
 */
function CeilingSpots({
  width,
  depth,
  height,
}: {
  width: number
  depth: number
  height: number
}) {
  const spots = useMemo(() => {
    const cols = width > 450 ? 3 : 2
    const rows = depth > 350 ? 2 : 1
    const list: { x: number; z: number }[] = []
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        list.push({
          x: -width / 2 + ((i + 0.5) / cols) * width,
          z: -depth / 2 + ((j + 0.5) / rows) * depth,
        })
      }
    }
    return list
  }, [width, depth])

  const y = height + 95

  return (
    <group>
      {spots.map((s, i) => (
        <group key={i} position={[s.x, y, s.z]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[4, 5, 8, 12]} />
            <meshStandardMaterial
              color="#3a4048"
              roughness={0.55}
              metalness={0.35}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
            <circleGeometry args={[3.2, 16]} />
            <meshStandardMaterial
              color="#fff8f0"
              emissive="#ffe8c8"
              emissiveIntensity={1.8}
              toneMapped={false}
              roughness={0.4}
            />
          </mesh>
          {/* Target défaut (0,0,0) = centre stand → pools soft */}
          <spotLight
            position={[0, 0, 0]}
            angle={0.48}
            penumbra={0.85}
            intensity={52}
            distance={580}
            decay={2}
            color="#fff4e8"
            castShadow={false}
          />
        </group>
      ))}
    </group>
  )
}

/** Éclairage stand type salon : LEDs linéaires + spots soft. */
export function StandLighting() {
  const stand = useEditorStore((s) => s.stand)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const corniceH = 30
  const maxH = Math.max(250, ...stand.walls.map((w) => w.height))

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallLeds
          key={`led-${wall.id}`}
          wall={wall}
          corniceH={showUpper ? corniceH : 0}
        />
      ))}
      <CeilingSpots
        width={stand.widthAxis}
        depth={stand.depthAxis}
        height={maxH}
      />
    </group>
  )
}
