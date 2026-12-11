import { getShowPreset, type Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const DEFAULT_CORNICE = 22
/** Hauteur visuelle du bandeau — assis pile sur la corniche. */
const DEFAULT_LIGHTBOX = 55

/**
 * Partie haute : un seul bloc collé au mur (corniche + bandeau + tubes).
 * Plus de panneau qui flotte ni de « pieds » entre mur et enseigne.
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
  const lightboxH = Math.min(
    preset.superstructure?.lightboxHeight ?? DEFAULT_LIGHTBOX,
    70,
  )
  const label = branding === 'ChooseFrance' ? 'CHOOSE FRANCE' : 'FRANCE'

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallTopCap key={`cap-${wall.id}`} wall={wall} corniceH={corniceH} />
      ))}

      {stand.walls
        .filter((w) => w.side === 'back')
        .map((wall) => (
          <group key={`header-${wall.id}`}>
            <BrandingBand
              wall={wall}
              corniceH={corniceH}
              lightboxH={lightboxH}
              label={label}
              companyName={stand.company.name}
            />
            <UnderCorniceLights wall={wall} corniceH={corniceH} />
          </group>
        ))}
    </group>
  )
}

function wallPose(wall: Wall) {
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const dx = x1 - x0
  const dz = z1 - z0
  return {
    length: Math.hypot(dx, dz),
    midX: (x0 + x1) / 2,
    midZ: (z0 + z1) / 2,
    rotationY: Math.atan2(dx, dz),
  }
}

/** Corniche continue, même section que le mur, posée pile dessus. */
function WallTopCap({ wall, corniceH }: { wall: Wall; corniceH: number }) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  return (
    <mesh
      position={[midX, wall.height + corniceH / 2, midZ]}
      rotation={[0, rotationY, 0]}
      castShadow
    >
      <boxGeometry args={[wall.thickness + 2, corniceH, length]} />
      <meshStandardMaterial color="#f4f0ea" roughness={0.5} metalness={0.04} />
    </mesh>
  )
}

/**
 * Bandeau collé sur la corniche du mur de fond (face intérieure).
 * Texte = meshes 3D simples (pas de Html flottant).
 */
function BrandingBand({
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

  // Face intérieure du mur (vers le stand)
  const faceSign = wall.side === 'front' ? 1 : -1
  const faceOffset = faceSign * (wall.thickness / 2 + 5)
  const bandBottom = wall.height + corniceH
  const bandCenterY = bandBottom + lightboxH / 2
  const bandWidth = Math.max(length - 8, 60)

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      {/* Caisson — bas pile sur la corniche */}
      <mesh position={[0, bandCenterY, faceOffset]} castShadow>
        <boxGeometry args={[bandWidth, lightboxH, 12]} />
        <meshStandardMaterial
          color="#faf7f2"
          emissive="#fff8ee"
          emissiveIntensity={0.2}
          roughness={0.4}
        />
      </mesh>

      {/* Tubes BBR intégrés en bas du caisson */}
      <TricolorBar
        width={bandWidth * 0.92}
        y={bandBottom + 5}
        z={faceOffset + 7}
      />

      {/* « FRANCE » — lettres en relief sur le caisson */}
      <BrandLettering
        text={label}
        y={bandCenterY + 4}
        z={faceOffset + 7}
        color="#1a3358"
      />

      {/* Dalle nom encastrée dans la corniche (face intérieure) */}
      <mesh
        position={[0, wall.height + corniceH / 2, faceOffset - 1]}
        castShadow
      >
        <boxGeometry args={[Math.min(120, bandWidth * 0.45), corniceH - 4, 3]} />
        <meshStandardMaterial
          color="#e8eef8"
          emissive="#d0dcf0"
          emissiveIntensity={0.45}
          roughness={0.3}
        />
      </mesh>
      <BrandLettering
        text={companyName.toUpperCase()}
        y={wall.height + corniceH / 2}
        z={faceOffset + 2}
        color="#2a3548"
        size={0.35}
      />
    </group>
  )
}

function TricolorBar({
  width,
  y,
  z,
}: {
  width: number
  y: number
  z: number
}) {
  const colors = ['#0055a4', '#f2f2f2', '#ef4135'] as const
  const seg = width / 3
  return (
    <group position={[0, y, z]}>
      {colors.map((color, i) => (
        <mesh key={color} position={[-width / 2 + seg * (i + 0.5), 0, 0]}>
          <boxGeometry args={[seg - 1, 6, 4]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.4}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Lettres approximatives via une plaque + petits plots — assez pour lire
 * sans Html détaché. Pour un vrai typo on passera en texture plus tard.
 */
function BrandLettering({
  text,
  y,
  z,
  color,
  size = 0.55,
}: {
  text: string
  y: number
  z: number
  color: string
  size?: number
}) {
  const charW = 14 * size
  const charH = 22 * size
  const gap = 4 * size
  const total = text.length * charW + Math.max(0, text.length - 1) * gap
  let x = -total / 2

  return (
    <group position={[0, y, z]}>
      {text.split('').map((ch, i) => {
        if (ch === ' ') {
          x += charW * 0.6
          return null
        }
        const cx = x + charW / 2
        x += charW + gap
        return (
          <mesh key={`${ch}-${i}`} position={[cx, 0, 0]}>
            <boxGeometry args={[charW * 0.7, charH, 2]} />
            <meshStandardMaterial color={color} roughness={0.45} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Spots discrets sous la corniche (pas de plots entre mur et bandeau). */
function UnderCorniceLights({
  wall,
  corniceH,
}: {
  wall: Wall
  corniceH: number
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  const count = Math.max(2, Math.floor(length / 140))
  const faceSign = wall.side === 'front' ? 1 : -1

  return (
    <group
      position={[midX, wall.height + corniceH - 1, midZ]}
      rotation={[0, rotationY, 0]}
    >
      {Array.from({ length: count }, (_, i) => {
        const x = -length / 2 + (length * (i + 1)) / (count + 1)
        return (
          <group key={i} position={[x, 0, faceSign * (wall.thickness / 2 + 2)]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[2, 2.5, 3, 10]} />
              <meshStandardMaterial
                color="#cfc6ba"
                roughness={0.45}
                metalness={0.25}
              />
            </mesh>
            <pointLight
              position={[0, -30, faceSign * 35]}
              intensity={35}
              distance={380}
              decay={2}
              color="#fff1dc"
            />
          </group>
        )
      })}
    </group>
  )
}
