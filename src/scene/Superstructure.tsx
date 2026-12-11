import { Html } from '@react-three/drei'
import { getShowPreset, type Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const DEFAULT_CORNICE = 24
const DEFAULT_LIGHTBOX = 100
const NAME_PLATE = { w: 120, h: 25 }

/**
 * Partie haute institutionnelle (non éditable) : corniche, caissons,
 * tubes tricolores, dalle nom — pour le beau rendu.
 */
export function Superstructure() {
  const stand = useEditorStore((s) => s.stand)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const preset = getShowPreset(presetId)

  if (!showUpper || !preset) return null

  const branding = preset.superstructure?.branding ?? 'France'
  if (branding === 'none') return null

  const corniceH = preset.superstructure?.cornice ?? DEFAULT_CORNICE
  const lightboxH = preset.superstructure?.lightboxHeight ?? DEFAULT_LIGHTBOX
  const backWall = stand.walls.find((w) => w.side === 'back')

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallCornice key={`cornice-${wall.id}`} wall={wall} height={corniceH} />
      ))}

      {backWall ? (
        <>
          <BrandingHeader
            wall={backWall}
            corniceH={corniceH}
            lightboxH={lightboxH}
            label={branding === 'ChooseFrance' ? 'Choose France' : 'France'}
            companyName={stand.company.name}
          />
          <CorniceLights wall={backWall} corniceH={corniceH} />
        </>
      ) : null}
    </group>
  )
}

function wallPose(wall: Wall) {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const dx = x1 - x0
  const dz = z1 - z0
  const length = Math.hypot(dx, dz)
  return {
    length,
    midX: (x0 + x1) / 2,
    midZ: (z0 + z1) / 2,
    rotationY: Math.atan2(dx, dz),
  }
}

function WallCornice({ wall, height }: { wall: Wall; height: number }) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  return (
    <mesh
      position={[midX, wall.height + height / 2, midZ]}
      rotation={[0, rotationY, 0]}
      castShadow
    >
      <boxGeometry args={[wall.thickness + 4, height, length + 2]} />
      <meshStandardMaterial color="#f7f4ef" roughness={0.55} metalness={0.05} />
    </mesh>
  )
}

function BrandingHeader({
  wall,
  corniceH,
  lightboxH,
  label,
  companyName,
}: {
  wall: Wall
  corniceH: number
  lightboxH: number
  label: string
  companyName: string
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  const faceSign = wall.side === 'front' ? 1 : -1
  const faceZ = faceSign * (wall.thickness / 2 + 4)
  const baseY = wall.height + corniceH
  const boxY = baseY + lightboxH / 2
  const plateY = wall.height + corniceH / 2

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, boxY, faceZ]} castShadow>
        <boxGeometry args={[Math.max(length - 16, 80), lightboxH, 10]} />
        <meshStandardMaterial
          color="#f8f6f2"
          emissive="#fff6ea"
          emissiveIntensity={0.28}
          roughness={0.42}
        />
      </mesh>

      <TricolorTubes
        length={Math.max(length - 36, 60)}
        y={baseY + lightboxH - 8}
        z={faceZ + 6}
      />

      <Html
        position={[0, boxY + lightboxH * 0.12, faceZ + 8]}
        center
        distanceFactor={420}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '20px',
            fontWeight: 600,
            letterSpacing: '0.14em',
            color: '#1a3358',
            whiteSpace: 'nowrap',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      </Html>

      <mesh position={[0, plateY, faceZ]} castShadow>
        <boxGeometry
          args={[Math.min(NAME_PLATE.w, length * 0.4), NAME_PLATE.h, 4]}
        />
        <meshStandardMaterial
          color="#eef3ff"
          emissive="#dce8ff"
          emissiveIntensity={0.6}
          roughness={0.28}
        />
      </mesh>
      <Html
        position={[0, plateY, faceZ + 4]}
        center
        distanceFactor={300}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div
          style={{
            fontFamily: 'system-ui, sans-serif',
            fontSize: '13px',
            fontWeight: 600,
            letterSpacing: '0.1em',
            color: '#243044',
            whiteSpace: 'nowrap',
            textTransform: 'uppercase',
          }}
        >
          {companyName}
        </div>
      </Html>
    </group>
  )
}

function TricolorTubes({
  length,
  y,
  z,
}: {
  length: number
  y: number
  z: number
}) {
  const colors = ['#0055a4', '#f5f5f5', '#ef4135'] as const
  const seg = length / 3
  return (
    <group position={[0, y, z]}>
      {colors.map((color, i) => (
        <mesh key={color} position={[-length / 2 + seg * (i + 0.5), 0, 0]}>
          <boxGeometry args={[seg - 2, 5, 5]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.5}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  )
}

function CorniceLights({ wall, corniceH }: { wall: Wall; corniceH: number }) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  const count = Math.max(2, Math.floor(length / 130))
  const faceSign = wall.side === 'front' ? 1 : -1

  return (
    <group
      position={[midX, wall.height + corniceH - 2, midZ]}
      rotation={[0, rotationY, 0]}
    >
      {Array.from({ length: count }, (_, i) => {
        const x = -length / 2 + (length * (i + 1)) / (count + 1)
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[3, 4, 6, 12]} />
              <meshStandardMaterial
                color="#d8d0c4"
                roughness={0.5}
                metalness={0.2}
              />
            </mesh>
            <pointLight
              position={[0, -25, faceSign * 40]}
              intensity={40}
              distance={420}
              decay={2}
              color="#fff1dc"
            />
          </group>
        )
      })}
    </group>
  )
}
