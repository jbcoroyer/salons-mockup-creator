import { getShowPreset, type OpenSide, type Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

/**
 * Partie haute d’après guide VIV Asia 2027 § signalétique :
 * - caissons « France » H 100 cm
 * - corniche filante H 30 cm + dalle LED nom 120×25
 * - écart 20 cm entre corniche / caissons et cloison de fond
 * - tubes LED BBR (bandes verticales) évoquant le drapeau
 * - logo 50×50 rétroéclairé sur cloison de séparation (face du mur)
 */

const CORNICE_H = 30
const FASCIA_H = 100
const GAP_TO_WALL = 20
const NAME_PLATE = { w: 120, h: 25 }
const LOGO = 50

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
  const gap = preset.superstructure?.gapToWall ?? GAP_TO_WALL
  const label = branding === 'ChooseFrance' ? 'CHOOSE FRANCE' : 'FRANCE'

  const backWall = stand.walls.find((w) => w.side === 'back')
  const sideWalls = stand.walls.filter(
    (w) => w.side === 'left' || w.side === 'right',
  )

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallCornice
          key={`c-${wall.id}`}
          wall={wall}
          height={corniceH}
          /* Sur le fond : corniche décalée de `gap` (guide § écart 20 cm) */
          aisleGap={wall.side === 'back' ? gap : 0}
        />
      ))}

      {backWall ? (
        <FranceFascia
          wall={backWall}
          corniceH={corniceH}
          fasciaH={fasciaH}
          gap={gap}
          label={label}
          companyName={stand.company.name}
        />
      ) : null}

      {sideWalls.map((wall) => (
        <SeparationLogo key={`logo-${wall.id}`} wall={wall} />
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

/**
 * Sens local +X (épaisseur) vers l’intérieur du stand.
 * Convention WallMesh : rotY = atan2(dx,dz) → local +X = (cos,0,-sin).
 * Fond / gauche → +1 ; façade / droite → -1.
 */
function aisleLocalSign(side: OpenSide | undefined): number {
  if (side === 'back' || side === 'left') return 1
  return -1
}

/** Même convention que WallMesh : local X = épaisseur, local Z = longueur. */
function WallCornice({
  wall,
  height,
  aisleGap = 0,
}: {
  wall: Wall
  height: number
  aisleGap?: number
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null
  const aisle = aisleLocalSign(wall.side)
  const depth = wall.thickness + (aisleGap > 0 ? aisleGap + 4 : 0)
  const localX =
    aisleGap > 0 ? aisle * (wall.thickness / 2 + aisleGap / 2) : 0
  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      <mesh position={[localX, wall.height + height / 2, 0]} castShadow>
        <boxGeometry args={[depth, height, length]} />
        <meshStandardMaterial color="#d7c4a6" roughness={0.7} metalness={0.02} />
      </mesh>
    </group>
  )
}

/**
 * Caisson France : au-dessus de la corniche, décalé de `gap` vers l’allée
 * (écart institutionnel du guide), face branding visible depuis l’intérieur.
 */
function FranceFascia({
  wall,
  corniceH,
  fasciaH,
  gap,
  label,
  companyName,
}: {
  wall: Wall
  corniceH: number
  fasciaH: number
  gap: number
  label: string
  companyName: string
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  if (length < 1) return null

  const aisle = aisleLocalSign(wall.side)
  const fasciaDepth = 16
  // Décalage vers l’allée : face intérieure du mur + gap + demi-profondeur caisson
  const fasciaLocalX =
    aisle * (wall.thickness / 2 + gap + fasciaDepth / 2)

  const corniceTop = wall.height + corniceH
  const fasciaY = corniceTop + fasciaH / 2
  const fasciaLen = Math.max(length - 8, 100)

  // Face branding = juste devant le caisson (bandes collées, visibles, pas flottantes)
  const faceLocalX = fasciaLocalX + aisle * (fasciaDepth / 2 + 0.35)
  // Face allée de la corniche décalée (même formule que WallCornice)
  const corniceFaceX = aisle * (wall.thickness + gap + 2)

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      {/* Caisson blanc 100 cm */}
      <mesh position={[fasciaLocalX, fasciaY, 0]} castShadow>
        <boxGeometry args={[fasciaDepth, fasciaH, fasciaLen]} />
        <meshStandardMaterial
          color="#f8f6f2"
          emissive="#fff8ee"
          emissiveIntensity={0.22}
          roughness={0.42}
        />
      </mesh>

      {/* Bandes BBR verticales aux extrémités — intégrées à la face */}
      <VerticalFlagBands
        fasciaLen={fasciaLen}
        fasciaH={fasciaH}
        y={fasciaY}
        faceX={faceLocalX}
      />

      {/* Marque France centrée, d’un seul tenant */}
      <BrandFace
        label={label}
        y={fasciaY}
        faceX={faceLocalX}
        maxWidth={fasciaLen * 0.42}
      />

      {/* Dalle LED nom 120×25 sur la face allée de la corniche décalée */}
      <mesh
        position={[corniceFaceX + aisle * 2.2, wall.height + corniceH / 2, 0]}
        castShadow
      >
        <boxGeometry
          args={[
            4,
            Math.min(NAME_PLATE.h, corniceH - 4),
            Math.min(NAME_PLATE.w, fasciaLen * 0.5),
          ]}
        />
        <meshStandardMaterial
          color="#e8eef8"
          emissive="#cfd9ec"
          emissiveIntensity={0.55}
          roughness={0.28}
        />
      </mesh>
      <NameText
        text={companyName.toUpperCase()}
        y={wall.height + corniceH / 2}
        faceX={corniceFaceX + aisle * 4.8}
        color="#1a2740"
        charW={7}
        charH={10}
      />

      <FasciaLights
        y={corniceTop + fasciaH - 2}
        fasciaLocalX={fasciaLocalX}
        fasciaLen={fasciaLen}
        aisle={aisle}
      />
    </group>
  )
}

/** Lames BBR verticales intégrées à la face du caisson (pas de barre détachée). */
function VerticalFlagBands({
  fasciaLen,
  fasciaH,
  y,
  faceX,
}: {
  fasciaLen: number
  fasciaH: number
  y: number
  faceX: number
}) {
  const bandW = 7
  const bandH = fasciaH * 0.78
  const colors = ['#0055a4', '#f7f7f7', '#ef4135'] as const
  const groupW = colors.length * bandW
  const leftZ = -fasciaLen / 2 + groupW / 2 + 12
  const rightZ = fasciaLen / 2 - groupW / 2 - 12

  // Vu depuis l’allée (regard vers +Z sur le fond), local +Z = gauche visuelle.
  // On pose donc B→W→R en descendant le local Z pour lire bleu-blanc-rouge de gauche à droite.
  return (
    <group>
      {[leftZ, rightZ].map((z0) => (
        <group key={z0} position={[faceX, y, z0]}>
          {colors.map((color, i) => (
            <mesh
              key={color}
              position={[0, 0, groupW / 2 - bandW * (i + 0.5)]}
            >
              <boxGeometry args={[2.2, bandH, bandW - 0.5]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.65}
                roughness={0.28}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** Plaque de marque d’un seul tenant, centrée sur le caisson. */
function BrandFace({
  label,
  y,
  faceX,
  maxWidth,
}: {
  label: string
  y: number
  faceX: number
  maxWidth: number
}) {
  const plateW = Math.min(maxWidth, Math.max(label.length * 14, 90))
  const plateH = 42
  return (
    <group position={[faceX, y, 0]}>
      <mesh>
        <boxGeometry args={[1.5, plateH, plateW]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8f0"
          emissiveIntensity={0.15}
          roughness={0.35}
        />
      </mesh>
      <NameText
        text={label}
        y={2}
        faceX={1.4}
        color="#002654"
        charW={12}
        charH={18}
      />
      {/* Mini drapeau horizontal (réf. logo France™ du guide) */}
      <MiniFlag y={plateH * 0.22} z={plateW / 2 - 16} faceX={1.5} />
    </group>
  )
}

function MiniFlag({
  y,
  z,
  faceX,
}: {
  y: number
  z: number
  faceX: number
}) {
  const colors = ['#0055a4', '#ffffff', '#ef4135'] as const
  const h = 3.5
  return (
    <group position={[faceX, y, z]}>
      {colors.map((color, i) => (
        <mesh key={color} position={[0, h / 2 - i * h - h / 2, 0]}>
          <boxGeometry args={[1.2, h, 14]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

function NameText({
  text,
  y,
  faceX,
  color,
  charW,
  charH,
}: {
  text: string
  y: number
  faceX: number
  color: string
  charW: number
  charH: number
}) {
  const gap = charW * 0.28
  const chars = text.split('')
  const total =
    chars.reduce((a, ch) => a + (ch === ' ' ? charW * 0.45 : charW), 0) +
    gap * Math.max(0, chars.filter((c) => c !== ' ').length - 1)
  let z = -total / 2

  return (
    <group position={[faceX, y, 0]}>
      {chars.map((ch, i) => {
        if (ch === ' ') {
          z += charW * 0.45
          return null
        }
        const cz = z + charW / 2
        z += charW + gap
        return (
          <mesh key={`${ch}-${i}`} position={[0, 0, cz]}>
            <boxGeometry args={[1.2, charH, charW * 0.72]} />
            <meshStandardMaterial color={color} roughness={0.4} />
          </mesh>
        )
      })}
    </group>
  )
}

/**
 * Logo 50×50 sur la FACE de la cloison de séparation (guide),
 * près de l’extrémité allée, en haut — aligné au plan du mur.
 */
function SeparationLogo({ wall }: { wall: Wall }) {
  const pose = wallPose(wall)
  if (pose.length < 1) return null
  const side = wall.side as OpenSide | undefined
  if (side !== 'left' && side !== 'right') return null

  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const len = pose.length || 1
  const freeIsStart = z0 <= z1
  const free = freeIsStart ? { x: x0, z: z0 } : { x: x1, z: z1 }
  const anchored = freeIsStart ? { x: x1, z: z1 } : { x: x0, z: z0 }
  const ux = (anchored.x - free.x) / len
  const uz = (anchored.z - free.z) / len

  const cx = free.x + ux * (LOGO / 2 + 4)
  const cz = free.z + uz * (LOGO / 2 + 4)
  const cy = wall.height - LOGO / 2 - 8

  const aisle = aisleLocalSign(side)
  // Position monde : décalage sur la face intérieure le long de l’axe X du mur
  // Pour left/right, le mur est le long de Z → rotY≈0 → local X = world X
  const faceX = cx + aisle * (wall.thickness / 2 + 1.2)

  return (
    <group position={[faceX, cy, cz]} rotation={[0, pose.rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.5, LOGO, LOGO]} />
        <meshStandardMaterial
          color="#faf8f4"
          emissive="#fff6ea"
          emissiveIntensity={0.4}
          roughness={0.35}
        />
      </mesh>
      <NameText
        text="LOGO"
        y={0}
        faceX={1.6}
        color="#5c564c"
        charW={8}
        charH={10}
      />
    </group>
  )
}

function FasciaLights({
  y,
  fasciaLocalX,
  fasciaLen,
  aisle,
}: {
  y: number
  fasciaLocalX: number
  fasciaLen: number
  aisle: number
}) {
  const count = Math.max(2, Math.floor(fasciaLen / 140))
  return (
    <group position={[fasciaLocalX, y, 0]}>
      {Array.from({ length: count }, (_, i) => {
        const z = -fasciaLen / 2 + (fasciaLen * (i + 1)) / (count + 1)
        return (
          <group key={i} position={[0, 0, z]}>
            <mesh>
              <boxGeometry args={[8, 4, 10]} />
              <meshStandardMaterial
                color="#c8bfb2"
                roughness={0.5}
                metalness={0.2}
              />
            </mesh>
            <pointLight
              position={[aisle * 35, -45, 0]}
              intensity={36}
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
