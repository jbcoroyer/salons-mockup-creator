/**
 * Meshes procéduraux sobres alignés sur le catalogue Business France
 * (Guide aménagement VIV Asia 2027 — images non contractuelles).
 * Blanc stratifié + chrome + verre. Emprise = cotes catalog (cm).
 */
import { createContext, useContext } from 'react'
import type { CatalogFurniture, FurnitureFinish } from '@/catalog/furniture'
import { FURNITURE_FINISH_COLORS } from '@/catalog/furniture'
import type { FurnitureMaps } from './furniturePbr'
import {
  furnitureSurfaceFromPbr,
  useFurnitureSurfaceMaps,
} from './pbrTextures'

const FurnitureMapsContext = createContext<FurnitureMaps | null>(null)

const WHITE = '#f4f2ed'
const CHROME = '#c5cad0'
const WOOD = '#c4a574'
const GLASS = '#d8e8f2'
const FRAME = '#e8e6e1'

type Mat = {
  color: string
  roughness: number
  metalness: number
  envMapIntensity?: number
  transparent?: boolean
  opacity?: number
  depthWrite?: boolean
}

function mats(finish: FurnitureFinish, body = WHITE) {
  const tint =
    finish === 'white'
      ? WHITE
      : finish === 'black'
        ? '#1a1a1a'
        : finish === 'wood'
          ? WOOD
          : finish === 'alu'
            ? CHROME
            : body
  return {
    body: {
      color: tint,
      roughness: 0.58,
      metalness: 0.04,
      envMapIntensity: 0.22,
    } satisfies Mat,
    chrome: {
      color: CHROME,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 0.55,
    } satisfies Mat,
    wood: {
      color: WOOD,
      roughness: 0.7,
      metalness: 0.02,
      envMapIntensity: 0.15,
    } satisfies Mat,
    glass: {
      color: GLASS,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      envMapIntensity: 0.4,
    } satisfies Mat,
    frame: {
      color: FRAME,
      roughness: 0.5,
      metalness: 0.08,
      envMapIntensity: 0.2,
    } satisfies Mat,
  }
}

function Mat({ m }: { m: Mat }) {
  const maps = useContext(FurnitureMapsContext)
  const surface = furnitureSurfaceFromPbr(
    m.metalness,
    m.roughness,
    Boolean(m.transparent),
  )
  if (surface === 'glass') {
    return (
      <meshPhysicalMaterial
        {...m}
        clearcoat={0.7}
        clearcoatRoughness={0.14}
        envMapIntensity={0.55}
      />
    )
  }
  const pbr = maps ? maps[surface === 'metal' ? 'metal' : surface] : null
  if (surface === 'metal') {
    return (
      <meshPhysicalMaterial
        {...m}
        map={pbr?.map}
        roughnessMap={pbr?.roughnessMap}
        normalMap={pbr?.normalMap}
        normalScale={pbr?.normalScale}
        clearcoat={0.35}
        clearcoatRoughness={0.22}
        envMapIntensity={0.62}
      />
    )
  }
  return (
    <meshStandardMaterial
      {...m}
      map={pbr?.map}
      roughnessMap={pbr?.roughnessMap}
      normalMap={pbr?.normalMap}
      normalScale={pbr?.normalScale}
      envMapIntensity={surface === 'fabric' ? 0.16 : 0.28}
    />
  )
}

/** Table ronde / mange-debout : plateau blanc + pied colonne chrome + base disque. */
function PedestalTable({
  width,
  height,
  finish,
}: {
  width: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const r = width / 2
  const topT = Math.max(2.2, Math.min(3.2, height * 0.035))
  const baseR = r * 0.42
  const baseT = 2.2
  const poleR = Math.max(2.2, r * 0.07)
  const poleH = Math.max(height - topT - baseT, 10)

  return (
    <group>
      <mesh position={[0, baseT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[baseR, baseR * 1.05, baseT, 32]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, baseT + poleH / 2, 0]} castShadow>
        <cylinderGeometry args={[poleR, poleR * 1.05, poleH, 20]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, height - topT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, topT, 40]} />
        <Mat m={m.body} />
      </mesh>
    </group>
  )
}

/** Tables carrée / rectangulaire : plateau blanc + 4 pieds fins chrome. */
function FourLegTable({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const topT = 3
  const leg = 2.2
  const inset = 5
  const legH = height - topT
  const xs = [-(width / 2 - inset), width / 2 - inset]
  const zs = [-(depth / 2 - inset), depth / 2 - inset]

  return (
    <group>
      <mesh position={[0, height - topT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, topT, depth]} />
        <Mat m={m.body} />
      </mesh>
      {xs.flatMap((x) =>
        zs.map((z) => (
          <mesh
            key={`${x}:${z}`}
            position={[x, legH / 2, z]}
            castShadow
          >
            <boxGeometry args={[leg, legH, leg]} />
            <Mat m={m.chrome} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** Table basse Ø55 : plateau + croisillon chrome (look guide). */
function LowRoundTable({
  width,
  height,
  finish,
}: {
  width: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const r = width / 2
  const topT = 1.6
  const rimH = height - topT
  const bar = 1.4

  return (
    <group>
      <mesh position={[0, height - topT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, topT, 36]} />
        <Mat m={{ ...m.glass, opacity: 0.45, color: '#eef2f5' }} />
      </mesh>
      <mesh position={[0, height - topT / 2, 0]}>
        <torusGeometry args={[r - 0.8, 0.55, 8, 40]} />
        <Mat m={m.chrome} />
      </mesh>
      {/* Croix basse */}
      <mesh position={[0, 1.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[width * 0.78, bar, bar]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[0, -Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[width * 0.78, bar, bar]} />
        <Mat m={m.chrome} />
      </mesh>
      {/* Pieds */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        const lr = r * 0.62
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * lr, rimH / 2, Math.sin(a) * lr]}
            castShadow
          >
            <cylinderGeometry args={[0.7, 0.7, rimH, 10]} />
            <Mat m={m.chrome} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Chaise blanche moulée + pieds chrome écartés. */
function WhiteChair({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const seatH = height * 0.52
  const seatT = 3
  const backH = height - seatH
  const leg = 1.6
  const inset = 4

  return (
    <group>
      <mesh position={[0, seatH, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.92, seatT, depth * 0.72]} />
        <Mat m={m.body} />
      </mesh>
      <mesh
        position={[0, seatH + backH / 2 - 1, -depth * 0.28]}
        castShadow
      >
        <boxGeometry args={[width * 0.92, backH, 3]} />
        <Mat m={m.body} />
      </mesh>
      {(
        [
          [-(width / 2 - inset), depth / 2 - inset - 4],
          [width / 2 - inset, depth / 2 - inset - 4],
          [-(width / 2 - inset), -(depth / 2 - inset)],
          [width / 2 - inset, -(depth / 2 - inset)],
        ] as const
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, seatH / 2, z]} castShadow>
          <cylinderGeometry args={[leg, leg * 0.9, seatH, 8]} />
          <Mat m={m.chrome} />
        </mesh>
      ))}
    </group>
  )
}

/** Tabouret haut : assise + petit dossier, colonne chrome, repose-pieds. */
function HighStool({
  width,
  height,
  finish,
}: {
  width: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const seatR = width * 0.42
  const seatT = 5
  const backH = 12
  const baseR = width * 0.38
  const poleR = 2.4
  const footY = height * 0.28

  return (
    <group>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[baseR, baseR * 1.05, 2.2, 28]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, height / 2 - 2, 0]} castShadow>
        <cylinderGeometry args={[poleR, poleR, height - seatT - 4, 16]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, footY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[width * 0.28, 0.9, 8, 24]} />
        <Mat m={m.chrome} />
      </mesh>
      <mesh position={[0, height - seatT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[seatR, seatR * 1.02, seatT, 24]} />
        <Mat m={m.body} />
      </mesh>
      <mesh
        position={[0, height - seatT / 2 + backH / 2 - 1, -seatR * 0.55]}
        castShadow
      >
        <boxGeometry args={[seatR * 1.5, backH, 3]} />
        <Mat m={m.body} />
      </mesh>
    </group>
  )
}

/** Fauteuil club blanc : coque tubulaire, pieds bois (guide L79×P71×42/76). */
function WhiteArmchair({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  /** ht assise 42 / ht dossier 76 (guide). */
  const seatTop = 42
  const seatT = 10
  const seatCenter = seatTop - seatT / 2
  const armW = 9
  const backH = height - seatTop + seatT * 0.4
  const leg = 3.2
  const legH = Math.max(seatTop - seatT - 1, 14)

  return (
    <group>
      <mesh position={[0, seatCenter, 2]} castShadow receiveShadow>
        <boxGeometry args={[width - armW * 1.4, seatT, depth * 0.7]} />
        <Mat m={m.body} />
      </mesh>
      <mesh
        position={[0, seatTop + backH / 2 - 4, -depth * 0.28]}
        castShadow
      >
        <boxGeometry args={[width - 6, backH, 14]} />
        <Mat m={m.body} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh
          key={s}
          position={[(width / 2 - armW / 2 - 2) * s, seatTop + 6, 0]}
          castShadow
        >
          <boxGeometry args={[armW, 14, depth * 0.62]} />
          <Mat m={m.body} />
        </mesh>
      ))}
      {(
        [
          [-(width / 2 - 12), depth / 2 - 14],
          [width / 2 - 12, depth / 2 - 14],
          [-(width / 2 - 12), -(depth / 2 - 14)],
          [width / 2 - 12, -(depth / 2 - 14)],
        ] as const
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, legH / 2, z]} castShadow>
          <cylinderGeometry args={[leg * 0.5, leg * 0.65, legH, 10]} />
          <Mat m={m.wood} />
        </mesh>
      ))}
    </group>
  )
}

/** Comptoir vitrine LED : base opaque + vitrine haute (cadre + verre) + logo 50×50. */
function CounterVitrine({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const baseH = height * 0.58
  const glassH = height - baseH
  const t = 2.2
  const logo = 50
  const gy = baseH + glassH / 2

  return (
    <group>
      <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, baseH, depth]} />
        <Mat m={m.body} />
      </mesh>
      <mesh position={[0, baseH * 0.55, depth / 2 + 0.4]} castShadow>
        <boxGeometry args={[logo, logo, 0.8]} />
        <Mat m={{ ...m.frame, color: '#ebe8e2' }} />
      </mesh>
      {/* Montants / traverses (pas de volume opaque) */}
      {(
        [
          [-(width / 2 - t / 2), 0],
          [width / 2 - t / 2, 0],
        ] as const
      ).map(([x], i) => (
        <mesh key={`p${i}`} position={[x, gy, 0]} castShadow>
          <boxGeometry args={[t, glassH, depth]} />
          <Mat m={m.frame} />
        </mesh>
      ))}
      <mesh position={[0, baseH + t / 2, 0]}>
        <boxGeometry args={[width, t, depth]} />
        <Mat m={m.frame} />
      </mesh>
      <mesh position={[0, height - t / 2, 0]}>
        <boxGeometry args={[width, t, depth]} />
        <Mat m={m.frame} />
      </mesh>
      {/* Panneaux verre façade / arrière */}
      <mesh position={[0, gy, depth / 2 - 0.4]}>
        <boxGeometry args={[width - t * 2, glassH - t * 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      <mesh position={[0, gy, -(depth / 2 - 0.4)]}>
        <boxGeometry args={[width - t * 2, glassH - t * 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`g${s}`}
          position={[(width / 2 - t - 0.3) * s, gy, 0]}
        >
          <boxGeometry args={[0.5, glassH - t * 2 - 1, depth - t * 2 - 1]} />
          <Mat m={{ ...m.glass, opacity: 0.2 }} />
        </mesh>
      ))}
      <mesh position={[0, baseH + glassH * 0.45, 0]}>
        <boxGeometry args={[width - 8, 0.7, depth - 8]} />
        <Mat m={{ ...m.glass, opacity: 0.35 }} />
      </mesh>
      <mesh position={[0, height - 1.2, 0]}>
        <boxGeometry args={[width - 6, 0.5, depth - 6]} />
        <meshStandardMaterial
          color="#fff8e8"
          emissive="#ffe9b0"
          emissiveIntensity={0.45}
          roughness={0.4}
        />
      </mesh>
    </group>
  )
}

/** Comptoir entièrement vitré. */
function CounterFullGlass({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const plinth = 8
  const glassH = height - plinth
  const t = 2
  const gy = plinth + glassH / 2

  return (
    <group>
      <mesh position={[0, plinth / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, plinth, depth]} />
        <Mat m={m.body} />
      </mesh>
      {(
        [
          [-(width / 2 - t / 2), 0],
          [width / 2 - t / 2, 0],
        ] as const
      ).map(([x], i) => (
        <mesh key={`p${i}`} position={[x, gy, 0]} castShadow>
          <boxGeometry args={[t, glassH, depth]} />
          <Mat m={m.frame} />
        </mesh>
      ))}
      <mesh position={[0, plinth + t / 2, 0]}>
        <boxGeometry args={[width, t, depth]} />
        <Mat m={m.frame} />
      </mesh>
      <mesh position={[0, height - t / 2, 0]}>
        <boxGeometry args={[width, t, depth]} />
        <Mat m={m.frame} />
      </mesh>
      <mesh position={[0, gy, depth / 2 - 0.4]}>
        <boxGeometry args={[width - t * 2, glassH - t * 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      <mesh position={[0, gy, -(depth / 2 - 0.4)]}>
        <boxGeometry args={[width - t * 2, glassH - t * 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`s${s}`}
          position={[(width / 2 - t - 0.3) * s, gy, 0]}
        >
          <boxGeometry args={[0.5, glassH - t * 2, depth - t * 2]} />
          <Mat m={{ ...m.glass, opacity: 0.2 }} />
        </mesh>
      ))}
      {[0.35, 0.65].map((frac) => (
        <mesh key={frac} position={[0, plinth + glassH * frac, 0]}>
          <boxGeometry args={[width - 5, 0.7, depth - 5]} />
          <Mat m={{ ...m.glass, opacity: 0.35 }} />
        </mesh>
      ))}
      <mesh position={[0, height - 1, 0]}>
        <boxGeometry args={[width - 3, 0.5, depth - 3]} />
        <meshStandardMaterial
          color="#fff8e8"
          emissive="#ffe9b0"
          emissiveIntensity={0.4}
          roughness={0.4}
        />
      </mesh>
    </group>
  )
}

/** Meuble rangement blanc portes coulissantes + filet chrome. */
function StorageCabinet({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <Mat m={m.body} />
      </mesh>
      {/* Filet chrome haut */}
      <mesh position={[0, height - 1, depth / 2 + 0.3]}>
        <boxGeometry args={[width, 1.5, 0.6]} />
        <Mat m={m.chrome} />
      </mesh>
      {/* Joint portes */}
      <mesh position={[0, height / 2, depth / 2 + 0.2]}>
        <boxGeometry args={[0.6, height - 8, 0.4]} />
        <Mat m={m.chrome} />
      </mesh>
      {/* Serrure */}
      <mesh position={[8, height * 0.55, depth / 2 + 0.5]}>
        <boxGeometry args={[2.5, 4, 0.5]} />
        <Mat m={m.chrome} />
      </mesh>
    </group>
  )
}

/** Porte-documents zig-zag alu (ht guide 150). */
function BrochureRack({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish === 'white' ? 'alu' : finish)
  const tiers = 5
  const step = height / (tiers + 0.5)

  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[1.8, height, 1.8]} />
        <Mat m={m.chrome} />
      </mesh>
      {Array.from({ length: tiers }, (_, i) => {
        const y = step * (i + 0.7)
        const z = ((i % 2) * 2 - 1) * (depth * 0.22)
        return (
          <group key={i} position={[0, y, z]}>
            <mesh castShadow rotation={[0.35, 0, 0]}>
              <boxGeometry args={[width * 0.85, 0.8, depth * 0.55]} />
              <Mat m={m.chrome} />
            </mesh>
            <mesh position={[0, 4, 2]} rotation={[0.35, 0, 0]}>
              <boxGeometry args={[width * 0.78, 8, 0.4]} />
              <Mat m={m.chrome} />
            </mesh>
          </group>
        )
      })}
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[width * 0.28, width * 0.32, 2, 16]} />
        <Mat m={m.chrome} />
      </mesh>
    </group>
  )
}

/** Corbeille blanche conique (forfait). */
function WasteBin({
  width,
  height,
  finish,
}: {
  width: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish === 'black' ? 'white' : finish)
  const rTop = width / 2
  const rBot = rTop * 0.78
  return (
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[rTop, rBot, height, 24]} />
      <Mat m={m.body} />
    </mesh>
  )
}

/** Colonne vitrine 50×50×200. */
function GlassColumn({
  width,
  depth,
  height,
  finish,
  withBase,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  withBase: boolean
}) {
  const m = mats(finish)
  const baseH = withBase ? height * 0.28 : 6
  const glassH = height - baseH
  const t = 2
  const gy = baseH + glassH / 2
  return (
    <group>
      <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, baseH, depth]} />
        <Mat m={m.body} />
      </mesh>
      {(
        [
          [-(width / 2 - t / 2), -(depth / 2 - t / 2)],
          [width / 2 - t / 2, -(depth / 2 - t / 2)],
          [-(width / 2 - t / 2), depth / 2 - t / 2],
          [width / 2 - t / 2, depth / 2 - t / 2],
        ] as const
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, gy, z]} castShadow>
          <boxGeometry args={[t, glassH, t]} />
          <Mat m={m.frame} />
        </mesh>
      ))}
      <mesh position={[0, height - t / 2, 0]}>
        <boxGeometry args={[width, t, depth]} />
        <Mat m={m.frame} />
      </mesh>
      <mesh position={[0, gy, depth / 2 - 0.4]}>
        <boxGeometry args={[width - t * 2, glassH - 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      <mesh position={[0, gy, -(depth / 2 - 0.4)]}>
        <boxGeometry args={[width - t * 2, glassH - 2, 0.5]} />
        <Mat m={{ ...m.glass, opacity: 0.22 }} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh
          key={s}
          position={[(width / 2 - 0.4) * s, gy, 0]}
        >
          <boxGeometry args={[0.5, glassH - 2, depth - t * 2]} />
          <Mat m={{ ...m.glass, opacity: 0.2 }} />
        </mesh>
      ))}
      {[0.33, 0.66].map((frac) => (
        <mesh key={frac} position={[0, baseH + glassH * frac, 0]}>
          <boxGeometry args={[width - 4, 0.7, depth - 4]} />
          <Mat m={{ ...m.glass, opacity: 0.35 }} />
        </mesh>
      ))}
    </group>
  )
}

/** Podium blanc cube. */
function WhitePodium({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  return (
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <Mat m={m.body} />
    </mesh>
  )
}

/** Banque d'accueil sobre (hors guide, fallback propre). */
function ReceptionDesk({
  width,
  depth,
  height,
  finish,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const m = mats(finish)
  const topT = 4
  return (
    <group>
      <mesh position={[0, (height - topT) / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height - topT, depth * 0.85]} />
        <Mat m={m.body} />
      </mesh>
      <mesh position={[0, height - topT / 2, depth * 0.05]} castShadow>
        <boxGeometry args={[width + 2, topT, depth]} />
        <Mat m={m.body} />
      </mesh>
    </group>
  )
}

function FallbackBox({
  width,
  depth,
  height,
  finish,
  round,
}: {
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
  round?: boolean
}) {
  const color = FURNITURE_FINISH_COLORS[finish]
  const m = mats(finish, color)
  if (round) {
    return (
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[width / 2, width / 2, height, 24]} />
        <Mat m={m.body} />
      </mesh>
    )
  }
  return (
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <Mat m={m.body} />
    </mesh>
  )
}

export function BfFurnitureMesh({
  cat,
  width,
  depth,
  height,
  finish,
}: {
  cat: CatalogFurniture
  width: number
  depth: number
  height: number
  finish: FurnitureFinish
}) {
  const id = cat.id
  const kind = cat.kind
  const maps = useFurnitureSurfaceMaps()

  let mesh = (
    <FallbackBox
      width={width}
      depth={depth}
      height={height}
      finish={finish}
      round={cat.shape === 'round'}
    />
  )
  if (id === 'counter-vitrine-led') {
    mesh = (
      <CounterVitrine
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'counter-full-glass-led') {
    mesh = (
      <CounterFullGlass
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'reception-desk') {
    mesh = (
      <ReceptionDesk
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'table-round-80' || id === 'table-high-60') {
    mesh = <PedestalTable width={width} height={height} finish={finish} />
  } else if (id === 'table-square-80' || id === 'table-rect-120') {
    mesh = (
      <FourLegTable
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'table-low-55') {
    mesh = <LowRoundTable width={width} height={height} finish={finish} />
  } else if (id === 'chair-white' || kind === 'chair') {
    mesh = (
      <WhiteChair
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'stool-high' || id === 'stool-bar' || kind === 'stool') {
    mesh = <HighStool width={width} height={height} finish={finish} />
  } else if (id === 'armchair-white' || kind === 'armchair') {
    mesh = (
      <WhiteArmchair
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id.startsWith('podium-')) {
    mesh = (
      <WhitePodium
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'storage-100' || kind === 'storage') {
    mesh = (
      <StorageCabinet
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'brochure-rack-150') {
    mesh = (
      <BrochureRack
        width={width}
        depth={depth}
        height={height}
        finish={finish}
      />
    )
  } else if (id === 'waste-bin' || kind === 'bin') {
    mesh = <WasteBin width={width} height={height} finish={finish} />
  } else if (id === 'column-glass-storage') {
    mesh = (
      <GlassColumn
        width={width}
        depth={depth}
        height={height}
        finish={finish}
        withBase
      />
    )
  } else if (id === 'column-glass-full') {
    mesh = (
      <GlassColumn
        width={width}
        depth={depth}
        height={height}
        finish={finish}
        withBase={false}
      />
    )
  }

  return (
    <FurnitureMapsContext.Provider value={maps}>{mesh}</FurnitureMapsContext.Provider>
  )
}

const BF_IDS = new Set([
  'counter-vitrine-led',
  'counter-full-glass-led',
  'table-round-80',
  'table-square-80',
  'table-rect-120',
  'table-high-60',
  'table-low-55',
  'chair-white',
  'stool-high',
  'armchair-white',
  'storage-100',
  'brochure-rack-150',
  'waste-bin',
  'column-glass-storage',
  'column-glass-full',
  'podium-50',
  'podium-75',
  'podium-100',
  'reception-desk',
])

/** Item du catalogue Business France (cotes guide / forfait). */
export function isBfCatalogItem(cat: CatalogFurniture): boolean {
  if (
    cat.cotesSource === 'guide-bf' ||
    cat.cotesSource === 'guide-bf-partial'
  ) {
    return true
  }
  if (cat.kit) return true
  return BF_IDS.has(cat.id)
}

/**
 * Mesh procédural runtime — uniquement si pas de GLB catalogue.
 * Les items BF avec `model` chargent le GLB (fallback Suspense = mesh BF).
 */
export function usesBfProceduralMesh(cat: CatalogFurniture): boolean {
  if (cat.model) return false
  return isBfCatalogItem(cat)
}
