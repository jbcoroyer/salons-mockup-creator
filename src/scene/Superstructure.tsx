import { getShowPreset, type OpenSide, type Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const CORNICE_H = 28
/** Caisson France au-dessus du fond (réf. pavillon). */
const FASCIA_H = 90
/** Totem logo en tête de cloison — aligné sur le mur (brief 50×50). */
const TOTEM = { size: 50, depth: 8 }

/**
 * Partie haute type Pavillon France :
 * - corniche bois sur les murs
 * - bandeau France aligné sur le mur de fond
 * - totem logo 50×50 pile dans l’axe / l’épaisseur du mur de séparation
 */
export function Superstructure() {
  const stand = useEditorStore((s) => s.stand)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const preset = getShowPreset(presetId)

  if (!showUpper || !preset) return null

  const branding = preset.superstructure?.branding ?? 'France'
  if (branding === 'none') return null

  const corniceH = preset.superstructure?.cornice ?? CORNICE_H
  const fasciaH = preset.superstructure?.lightboxHeight ?? FASCIA_H
  const label = branding === 'ChooseFrance' ? 'CHOOSE FRANCE' : 'FRANCE'

  const backWall = stand.walls.find((w) => w.side === 'back')
  const sideWalls = stand.walls.filter(
    (w) => w.side === 'left' || w.side === 'right',
  )

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallCornice key={`cornice-${wall.id}`} wall={wall} height={corniceH} />
      ))}

      {backWall ? (
        <FranceFascia
          wall={backWall}
          corniceH={corniceH}
          fasciaH={fasciaH}
          label={label}
          companyName={stand.company.name}
        />
      ) : null}

      {sideWalls.map((wall) => (
        <EndTotem
          key={`totem-${wall.id}`}
          wall={wall}
          corniceH={corniceH}
        />
      ))}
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
    x0,
    z0,
    x1,
    z1,
    dx,
    dz,
  }
}

/** Corniche = même axe / épaisseur que le mur, posée dessus. */
function WallCornice({ wall, height }: { wall: Wall; height: number }) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  return (
    <mesh
      position={[midX, wall.height + height / 2, midZ]}
      rotation={[0, rotationY, 0]}
      castShadow
    >
      <boxGeometry args={[wall.thickness, height, length]} />
      <meshStandardMaterial color="#d4c2a5" roughness={0.75} metalness={0.02} />
    </mesh>
  )
}

/**
 * Bandeau France : dans le même plan que le mur de fond
 * (même centre, même rotation) — pas décalé au milieu du stand.
 */
function FranceFascia({
  wall,
  corniceH,
  fasciaH,
  label,
  companyName,
}: {
  wall: Wall
  corniceH: number
  fasciaH: number
  label: string
  companyName: string
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  const y = wall.height + corniceH + fasciaH / 2
  // Légèrement plus épais que le mur, toujours centré sur l’axe du mur
  const depth = Math.max(wall.thickness + 4, 12)
  const width = Math.max(length - 4, 80)

  // Face allée : côté intérieur pour un mur de fond
  const faceSign = wall.side === 'front' ? 1 : -1
  const faceZ = faceSign * (depth / 2 + 0.5)

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, y, 0]} castShadow>
        <boxGeometry args={[depth, fasciaH, width]} />
        <meshStandardMaterial color="#f7f5f1" roughness={0.45} />
      </mesh>

      {/* Tubes BBR sur la face visible */}
      <TricolorStrip
        width={width * 0.5}
        y={wall.height + corniceH + 10}
        z={faceZ}
      />

      <LetterPlate
        text={label}
        y={y + 6}
        z={faceZ}
        color="#1e3a5f"
        charW={12}
        charH={18}
      />

      {/* Dalle nom sur la corniche, alignée mur */}
      <mesh position={[0, wall.height + corniceH / 2, faceSign * (wall.thickness / 2 + 1)]}>
        <boxGeometry args={[Math.min(120, width * 0.4), corniceH - 6, 3]} />
        <meshStandardMaterial
          color="#e8eef8"
          emissive="#cfd9ec"
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>
      <LetterPlate
        text={companyName.toUpperCase()}
        y={wall.height + corniceH / 2}
        z={faceSign * (wall.thickness / 2 + 3)}
        color="#2a3548"
        charW={7}
        charH={10}
      />

      <FasciaSpots width={width} y={wall.height + corniceH + fasciaH - 4} />
    </group>
  )
}

/**
 * Totem en tête de cloison de séparation :
 * caisson 50×50 centré sur l’épaisseur du mur, à l’extrémité libre (allée),
 * posé sur la corniche — continuité verticale avec le mur.
 */
function EndTotem({ wall, corniceH }: { wall: Wall; corniceH: number }) {
  const pose = wallPose(wall)
  if (pose.length < 1 || !wall.side) return null

  const ends = sideWallEnds(wall)
  if (!ends) return null

  const box = TOTEM.size
  const topY = wall.height + corniceH
  const boxY = topY + box / 2

  // Centre du totem : dans l’axe du mur, reculé de box/2 depuis l’extrémité
  // libre → face avant du cube = bout du mur (alignement vertical).
  const cx = ends.free.x + ends.inward.x * (box / 2)
  const cz = ends.free.z + ends.inward.z * (box / 2)

  return (
    <group position={[cx, 0, cz]} rotation={[0, pose.rotationY, 0]}>
      {/* Caisson 50×50 — centré sur l’épaisseur, face flush au bout du mur */}
      <mesh position={[0, boxY, 0]} castShadow>
        <boxGeometry args={[box, box, box]} />
        <meshStandardMaterial
          color="#faf8f4"
          emissive="#fff8ee"
          emissiveIntensity={0.2}
          roughness={0.4}
        />
      </mesh>

      {/* Face allée (locale −Z = vers l’extrémité libre) */}
      <mesh position={[0, boxY, -box / 2 - 0.5]}>
        <boxGeometry args={[box - 8, box - 8, 1]} />
        <meshStandardMaterial color="#eeeae2" roughness={0.5} />
      </mesh>

      <LetterPlate
        text="LOGO"
        y={boxY}
        z={-box / 2 - 1.5}
        color="#6a6358"
        charW={8}
        charH={10}
      />
    </group>
  )
}

/** Bout allée + direction vers l’intérieur du mur (vers le fond). */
function sideWallEnds(wall: Wall): {
  free: { x: number; z: number }
  inward: { x: number; z: number }
} | null {
  const side = wall.side as OpenSide | undefined
  if (side !== 'left' && side !== 'right') return null

  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const len = Math.hypot(x1 - x0, z1 - z0) || 1

  // Bout le plus avant (z min) = allée
  const freeIsStart = z0 <= z1
  const free = freeIsStart ? { x: x0, z: z0 } : { x: x1, z: z1 }
  const anchored = freeIsStart ? { x: x1, z: z1 } : { x: x0, z: z0 }
  const inward = {
    x: (anchored.x - free.x) / len,
    z: (anchored.z - free.z) / len,
  }
  return { free, inward }
}

function TricolorStrip({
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
          <boxGeometry args={[seg - 1, 5, 3]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  )
}

function LetterPlate({
  text,
  y,
  z,
  color,
  charW,
  charH,
}: {
  text: string
  y: number
  z: number
  color: string
  charW: number
  charH: number
}) {
  const gap = charW * 0.25
  const chars = text.replace(/\s+/g, ' ').split('')
  const total =
    chars.reduce((acc, ch) => acc + (ch === ' ' ? charW * 0.5 : charW), 0) +
    gap * Math.max(0, chars.filter((c) => c !== ' ').length - 1)
  let x = -total / 2

  return (
    <group position={[0, y, z]}>
      {chars.map((ch, i) => {
        if (ch === ' ') {
          x += charW * 0.5
          return null
        }
        const cx = x + charW / 2
        x += charW + gap
        return (
          <mesh key={`${ch}-${i}`} position={[cx, 0, 0]}>
            <boxGeometry args={[charW * 0.72, charH, 1.5]} />
            <meshStandardMaterial color={color} roughness={0.45} />
          </mesh>
        )
      })}
    </group>
  )
}

function FasciaSpots({ width, y }: { width: number; y: number }) {
  const count = Math.max(2, Math.floor(width / 150))
  return (
    <group position={[0, y, 0]}>
      {Array.from({ length: count }, (_, i) => {
        const x = -width / 2 + (width * (i + 1)) / (count + 1)
        return (
          <pointLight
            key={i}
            position={[x, -20, -40]}
            intensity={28}
            distance={360}
            decay={2}
            color="#fff1dc"
          />
        )
      })}
    </group>
  )
}
