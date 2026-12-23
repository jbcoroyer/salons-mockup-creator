import { useCallback, useEffect, useState } from 'react'
import { Text } from '@react-three/drei'
import { getShowPreset, type OpenSide, type Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'
import { useFurnitureSurfaceMaps } from './pbrTextures'

/**
 * Partie haute d’après guide VIV Asia 2027 § signalétique :
 * - caissons « France » H 100 cm
 * - corniche filante H 30 cm + dalle LED nom (largeur dynamique)
 * - écart 20 cm mur / structure
 * - tubes / bandes BBR verticales (proportions drapeau)
 * - logo 50×50 sur cloison de séparation
 */

const CORNICE_H = 30
const FASCIA_H = 100
const GAP_TO_WALL = 20
/** Hauteur fixe ; largeur mini (= défaut court) — grandit avec le texte. */
const NAME_PLATE = { minW: 80, h: 25, padX: 12 }
const LOGO = 50

/** Police locale bandeau / dalle / totem (offline, pas de fetch CDN). */
const FASCIA_FONT = '/fonts/fascia.ttf'
const FASCIA_FONT_FAMILY = 'FasciaStand'

let fasciaFontLoad: Promise<void> | null = null

function ensureFasciaFont(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve()
  if (!fasciaFontLoad) {
    const face = new FontFace(FASCIA_FONT_FAMILY, `url(${FASCIA_FONT})`)
    fasciaFontLoad = face
      .load()
      .then((loaded) => {
        document.fonts.add(loaded)
      })
      .catch(() => {
        /* fallback métriques navigateur si police indisponible */
      })
  }
  return fasciaFontLoad
}

/**
 * Largeur monde (cm) du libellé dalle — canvas + letterSpacing Troika.
 * Exposée pour tests / réutilisation.
 */
export function measureFasciaTextWidth(
  text: string,
  fontSize: number,
  letterSpacing = 0.04,
): number {
  if (!text || fontSize <= 0) return 0
  if (typeof document === 'undefined') {
    // Heuristique SSR / Vitest sans canvas font
    return text.length * fontSize * 0.62 + letterSpacing * fontSize * Math.max(0, text.length - 1)
  }
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return text.length * fontSize * 0.62
  }
  ctx.font = `bold ${fontSize}px "${FASCIA_FONT_FAMILY}", sans-serif`
  const base = ctx.measureText(text).width
  const tracking =
    letterSpacing * fontSize * Math.max(0, text.length - 1)
  return base + tracking
}

/** Largeur dalle LED = texte + padding, bornée [min, max]. */
export function nameLedPlateWidth(
  textWidth: number,
  maxW: number,
  minW = NAME_PLATE.minW,
  padX = NAME_PLATE.padX,
): number {
  return Math.min(maxW, Math.max(minW, textWidth + padX * 2))
}

/** Bleu / blanc / rouge officiels (approx. guide). */
const BBR = ['#0055a4', '#ffffff', '#ef4135'] as const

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
  const choose = branding === 'ChooseFrance'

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
          aisleGap={wall.side === 'back' ? gap : 0}
        />
      ))}

      {backWall ? (
        <FranceFascia
          wall={backWall}
          corniceH={corniceH}
          fasciaH={fasciaH}
          gap={gap}
          choose={choose}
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

function aisleLocalSign(side: OpenSide | undefined): number {
  if (side === 'back' || side === 'left') return 1
  return -1
}

/**
 * Texte 3D lisible depuis l’intérieur / allée ouverte.
 * faceSign +1 = panneau sur +X local (fond / gauche) : on regarde vers +X,
 * donc rotation -π/2 + scaleX -1 pour éviter le miroir horizontal.
 */
function FaceText({
  children,
  position,
  faceSign,
  fontSize,
  color,
  maxWidth,
  letterSpacing = 0,
  fontWeight = 'bold',
  onSync,
}: {
  children: string
  position: [number, number, number]
  faceSign: number
  fontSize: number
  color: string
  maxWidth?: number
  letterSpacing?: number
  fontWeight?: number | string
  onSync?: (troika: {
    textRenderInfo?: { blockBounds?: [number, number, number, number] }
  }) => void
}) {
  // Regarder vers ±X : l’axe de lecture de Troika part à l’envers → scaleX -1
  const yaw = faceSign > 0 ? -Math.PI / 2 : Math.PI / 2
  return (
    <Text
      position={position}
      rotation={[0, yaw, 0]}
      scale={[-1, 1, 1]}
      font={FASCIA_FONT}
      fontSize={fontSize}
      color={color}
      anchorX="center"
      anchorY="middle"
      maxWidth={maxWidth}
      letterSpacing={letterSpacing}
      fontWeight={fontWeight}
      whiteSpace="nowrap"
      overflowWrap="normal"
      depthOffset={-2}
      outlineWidth={0}
      onSync={onSync}
    >
      {children}
    </Text>
  )
}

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
  const maps = useFurnitureSurfaceMaps()
  if (length < 1) return null
  const aisle = aisleLocalSign(wall.side)
  const depth = wall.thickness + (aisleGap > 0 ? aisleGap + 4 : 0)
  const localX =
    aisleGap > 0 ? aisle * (wall.thickness / 2 + aisleGap / 2) : 0
  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      <mesh position={[localX, wall.height + height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[depth, height, length]} />
        <meshStandardMaterial
          map={maps.laminate.map}
          roughnessMap={maps.laminate.roughnessMap}
          normalMap={maps.laminate.normalMap}
          normalScale={maps.laminate.normalScale}
          color="#c4c0b6"
          roughness={0.52}
          metalness={0.1}
          envMapIntensity={0.42}
        />
      </mesh>
    </group>
  )
}

function FranceFascia({
  wall,
  corniceH,
  fasciaH,
  gap,
  choose,
  companyName,
}: {
  wall: Wall
  corniceH: number
  fasciaH: number
  gap: number
  choose: boolean
  companyName: string
}) {
  const { length, midX, midZ, rotationY } = wallPose(wall)
  const maps = useFurnitureSurfaceMaps()
  if (length < 1) return null

  const aisle = aisleLocalSign(wall.side)
  const fasciaDepth = 16
  const fasciaLocalX =
    aisle * (wall.thickness / 2 + gap + fasciaDepth / 2)

  const corniceTop = wall.height + corniceH
  const fasciaY = corniceTop + fasciaH / 2
  const fasciaLen = Math.max(length - 8, 100)

  const faceLocalX = fasciaLocalX + aisle * (fasciaDepth / 2 + 0.35)
  const corniceFaceX = aisle * (wall.thickness + gap + 2)

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotationY, 0]}>
      <mesh position={[fasciaLocalX, fasciaY, 0]} castShadow receiveShadow>
        <boxGeometry args={[fasciaDepth, fasciaH, fasciaLen]} />
        <meshPhysicalMaterial
          map={maps.laminate.map}
          roughnessMap={maps.laminate.roughnessMap}
          normalMap={maps.laminate.normalMap}
          normalScale={maps.laminate.normalScale}
          color="#f4f5f7"
          emissive="#e8ecf2"
          emissiveIntensity={0.04}
          roughness={0.34}
          metalness={0.06}
          envMapIntensity={0.48}
          clearcoat={0.22}
          clearcoatRoughness={0.4}
        />
      </mesh>

      <TricolorStrip
        fasciaLen={fasciaLen}
        fasciaH={fasciaH}
        y={fasciaY}
        faceX={faceLocalX}
      />

      <LetterPlate
        choose={choose}
        y={fasciaY}
        faceX={faceLocalX}
        faceSign={aisle}
        maxWidth={fasciaLen * 0.5}
      />

      <NameLedPlate
        companyName={companyName}
        corniceFaceX={corniceFaceX}
        aisle={aisle}
        wallHeight={wall.height}
        corniceH={corniceH}
        maxPlateW={Math.max(NAME_PLATE.minW, fasciaLen * 0.85)}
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

/**
 * Dalle LED « Nom sur la dalle » : largeur = mesure texte (canvas puis refine Troika).
 */
function NameLedPlate({
  companyName,
  corniceFaceX,
  aisle,
  wallHeight,
  corniceH,
  maxPlateW,
}: {
  companyName: string
  corniceFaceX: number
  aisle: number
  wallHeight: number
  corniceH: number
  maxPlateW: number
}) {
  const plateH = Math.min(NAME_PLATE.h, corniceH - 4)
  const fontSize = Math.min(14, plateH * 0.55)
  const letterSpacing = 0.04
  const label = companyName.trim().toUpperCase() || 'STUDIO'

  const [plateW, setPlateW] = useState(() =>
    nameLedPlateWidth(
      measureFasciaTextWidth(label, fontSize, letterSpacing),
      maxPlateW,
    ),
  )

  useEffect(() => {
    let cancelled = false
    void ensureFasciaFont().then(() => {
      if (cancelled) return
      const next = nameLedPlateWidth(
        measureFasciaTextWidth(label, fontSize, letterSpacing),
        maxPlateW,
      )
      setPlateW((prev) => (Math.abs(prev - next) > 0.5 ? next : prev))
    })
    return () => {
      cancelled = true
    }
  }, [label, fontSize, maxPlateW])

  const onSync = useCallback(
    (troika: {
      textRenderInfo?: { blockBounds?: [number, number, number, number] }
    }) => {
      const b = troika.textRenderInfo?.blockBounds
      if (!b) return
      const next = nameLedPlateWidth(b[2] - b[0], maxPlateW)
      setPlateW((prev) => (Math.abs(prev - next) > 0.5 ? next : prev))
    },
    [maxPlateW],
  )

  return (
    <group>
      <mesh
        key={`led-plate-${plateW.toFixed(1)}`}
        position={[
          corniceFaceX + aisle * 2.2,
          wallHeight + corniceH / 2,
          0,
        ]}
        castShadow
      >
        <boxGeometry args={[4, plateH, plateW]} />
        <meshStandardMaterial
          color="#eef2f8"
          emissive="#f0f5ff"
          emissiveIntensity={0.35}
          roughness={0.45}
          metalness={0.12}
          envMapIntensity={0.18}
          toneMapped={true}
        />
      </mesh>
      <FaceText
        position={[
          corniceFaceX + aisle * 4.8,
          wallHeight + corniceH / 2,
          0,
        ]}
        faceSign={aisle}
        fontSize={fontSize}
        color="#1a2740"
        maxWidth={maxPlateW - NAME_PLATE.padX}
        letterSpacing={letterSpacing}
        onSync={onSync}
      >
        {label}
      </FaceText>
    </group>
  )
}

/**
 * Bandes BBR verticales aux extrémités du caisson.
 * Proportions type drapeau (~2:3 hauteur:largeur), 3 bandes d’égale largeur.
 */
function TricolorStrip({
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
  // Drapeau ~ 2:3 → hauteur = 1.5 × largeur ; largeur ≈ 36 cm (3×12)
  const flagW = 36
  const flagH = Math.min(fasciaH * 0.58, flagW * 1.5)
  const stripeW = flagW / 3
  const depth = 2
  const leftZ = -fasciaLen / 2 + flagW / 2 + 14
  const rightZ = fasciaLen / 2 - flagW / 2 - 14

  // Depuis l’intérieur (regard vers +X local) : gauche écran = +Z → BWR
  return (
    <group>
      {[leftZ, rightZ].map((z0) => (
        <group key={z0} position={[faceX, y, z0]}>
          {BBR.map((color, i) => (
            <mesh
              key={color}
              position={[0, 0, flagW / 2 - stripeW * (i + 0.5)]}
            >
              <boxGeometry args={[depth, flagH, stripeW - 0.4]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={color === '#ffffff' ? 0.04 : 0.18}
                roughness={0.3}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** Marque France / Choose France + mini drapeau vertical (guide). */
function LetterPlate({
  choose,
  y,
  faceX,
  faceSign,
  maxWidth,
}: {
  choose: boolean
  y: number
  faceX: number
  faceSign: number
  maxWidth: number
}) {
  const fontSize = choose ? 15 : 24
  const plateW = Math.min(maxWidth, choose ? 240 : 150)
  const plateH = 44
  // Mini drapeau vertical à droite du mot (regard intérieur : droite = -Z)
  const flagW = 15
  const flagH = 11
  const stripeW = flagW / 3
  const textZ = flagW * 0.35

  return (
    <group position={[faceX, y, 0]}>
      <mesh>
        <boxGeometry args={[1.5, plateH, plateW]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#eef1f5"
          emissiveIntensity={0.04}
          roughness={0.36}
          metalness={0.05}
          envMapIntensity={0.4}
        />
      </mesh>

      {choose ? (
        <FaceText
          position={[1.4, 0, textZ]}
          faceSign={faceSign}
          fontSize={fontSize}
          color="#002654"
          maxWidth={plateW - flagW - 14}
          letterSpacing={0.02}
        >
          CHOOSE FRANCE
        </FaceText>
      ) : (
        <group position={[0, 0, textZ]}>
          {/* Regard intérieur (+X) : gauche=+Z → Fran puis ce */}
          <FaceText
            position={[1.4, 0, 22]}
            faceSign={faceSign}
            fontSize={fontSize}
            color="#002654"
            letterSpacing={0.02}
          >
            Fran
          </FaceText>
          <FaceText
            position={[1.4, 0, -20]}
            faceSign={faceSign}
            fontSize={fontSize}
            color="#ef4135"
            letterSpacing={0.02}
          >
            ce
          </FaceText>
        </group>
      )}

      <group position={[1.5, 0, -(plateW / 2 - flagW / 2 - 5)]}>
        {BBR.map((color, i) => (
          <mesh
            key={color}
            position={[0, 0, flagW / 2 - stripeW * (i + 0.5)]}
          >
            <boxGeometry args={[1.2, flagH, stripeW - 0.2]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={color === '#ffffff' ? 0.03 : 0.14}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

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
  const faceX = cx + aisle * (wall.thickness / 2 + 1.2)

  return (
    <group position={[faceX, cy, cz]} rotation={[0, pose.rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.5, LOGO, LOGO]} />
        <meshStandardMaterial
          color="#f2f3f5"
          emissive="#e6eaf0"
          emissiveIntensity={0.06}
          roughness={0.4}
          metalness={0.04}
          envMapIntensity={0.35}
        />
      </mesh>
      <FaceText
        position={[1.6, 0, 0]}
        faceSign={aisle}
        fontSize={10}
        color="#4a5058"
        maxWidth={LOGO - 8}
      >
        LOGO
      </FaceText>
    </group>
  )
}

/** Spots encastrés sous le bas du caisson France (pas de mesh flottant). */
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
  const count = Math.max(2, Math.floor(fasciaLen / 160))
  // y = corniceTop + fasciaH - 2 → bas du caisson
  return (
    <group position={[fasciaLocalX, y - 1.5, 0]}>
      {Array.from({ length: count }, (_, i) => {
        const z = -fasciaLen / 2 + (fasciaLen * (i + 1)) / (count + 1)
        return (
          <group key={i} position={[aisle * 2, 0, z]}>
            <mesh>
              <cylinderGeometry args={[3, 3.4, 3, 12]} />
              <meshStandardMaterial
                color="#4a5058"
                roughness={0.5}
                metalness={0.35}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.4, 0]}>
              <circleGeometry args={[2.4, 14]} />
              <meshStandardMaterial
                color="#fff8f0"
                emissive="#ffe8c8"
                emissiveIntensity={0.35}
                toneMapped={true}
              />
            </mesh>
            <pointLight
              position={[aisle * 6, -25, 0]}
              intensity={55}
              distance={260}
              decay={1.7}
              color="#fff4e8"
            />
          </group>
        )
      })}
    </group>
  )
}
