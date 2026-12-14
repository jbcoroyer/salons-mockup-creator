import { useMemo } from 'react'

const HALL = {
  span: 2800,
  height: 900,
  /** Espacement poutres (cm). */
  bay: 280,
} as const

function TrussBeam({
  position,
  length,
  rotationY = 0,
}: {
  position: [number, number, number]
  length: number
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Corde supérieure / inférieure */}
      <mesh position={[0, 12, 0]} castShadow={false}>
        <boxGeometry args={[length, 6, 8]} />
        <meshStandardMaterial color="#2e343c" roughness={0.65} metalness={0.55} />
      </mesh>
      <mesh position={[0, -12, 0]} castShadow={false}>
        <boxGeometry args={[length, 6, 8]} />
        <meshStandardMaterial color="#2e343c" roughness={0.65} metalness={0.55} />
      </mesh>
      {/* Diagonales simplifiées */}
      {Array.from({ length: Math.max(2, Math.floor(length / 120)) }, (_, i) => {
        const x = -length / 2 + ((i + 0.5) / Math.max(2, Math.floor(length / 120))) * length
        return (
          <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, i % 2 === 0 ? 0.55 : -0.55]}>
            <boxGeometry args={[4, 28, 4]} />
            <meshStandardMaterial color="#3a424c" roughness={0.6} metalness={0.5} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Bandes LED plafond hall (lointaines, cool). */
function HallCeilingLeds() {
  const strips = useMemo(() => {
    const n = Math.floor(HALL.span / HALL.bay)
    const list: number[] = []
    for (let i = -n; i <= n; i++) list.push(i * HALL.bay)
    return list
  }, [])

  return (
    <group position={[0, HALL.height - 8, 0]}>
      {strips.map((z, i) => (
        <mesh key={i} position={[0, 0, z]}>
          <boxGeometry args={[HALL.span * 0.92, 2, 6]} />
          <meshStandardMaterial
            color="#e8eef8"
            emissive="#c8d4e8"
            emissiveIntensity={0.85}
            toneMapped={false}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Décor hall salon / entrepôt : trusses, plafond, murs lointains.
 * Sol = Ground (béton PBR). Unités cm.
 */
export function HallShell() {
  const half = HALL.span / 2
  const wallH = HALL.height
  const wallMat = {
    color: '#1c222a',
    roughness: 0.92,
    metalness: 0.05,
  } as const

  const trussZs = useMemo(() => {
    const n = Math.floor(HALL.span / HALL.bay)
    const zs: number[] = []
    for (let i = -n; i <= n; i++) zs.push(i * HALL.bay)
    return zs
  }, [])

  return (
    <group>
      {/* Murs périphériques (ouvre un côté pour l’allée caméra) */}
      <mesh position={[0, wallH / 2, -half]} receiveShadow>
        <boxGeometry args={[HALL.span, wallH, 20]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      <mesh position={[-half, wallH / 2, 0]} receiveShadow>
        <boxGeometry args={[20, wallH, HALL.span]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      <mesh position={[half, wallH / 2, 0]} receiveShadow>
        <boxGeometry args={[20, wallH, HALL.span]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      {/* Fond derrière caméra — plus sombre */}
      <mesh position={[0, wallH / 2, half]} receiveShadow>
        <boxGeometry args={[HALL.span, wallH, 16]} />
        <meshStandardMaterial color="#14181e" roughness={0.95} metalness={0.04} />
      </mesh>

      {/* Plafond dalle */}
      <mesh position={[0, HALL.height + 4, 0]} receiveShadow>
        <boxGeometry args={[HALL.span + 40, 12, HALL.span + 40]} />
        <meshStandardMaterial color="#1a1f26" roughness={0.88} metalness={0.08} />
      </mesh>

      {/* Trusses */}
      {trussZs.map((z, i) => (
        <TrussBeam
          key={`tz-${i}`}
          position={[0, HALL.height - 40, z]}
          length={HALL.span - 80}
        />
      ))}
      {/* Poutres longitudinales */}
      {[-half * 0.55, 0, half * 0.55].map((x, i) => (
        <TrussBeam
          key={`tx-${i}`}
          position={[x, HALL.height - 40, 0]}
          length={HALL.span - 80}
          rotationY={Math.PI / 2}
        />
      ))}

      <HallCeilingLeds />

      {/* Soft hall fill cool (loin du stand) */}
      <pointLight
        position={[0, HALL.height - 60, -half * 0.4]}
        intensity={180}
        distance={1600}
        decay={1.6}
        color="#a8b4c8"
      />
      <pointLight
        position={[half * 0.35, HALL.height - 80, half * 0.2]}
        intensity={120}
        distance={1400}
        decay={1.6}
        color="#9eacc0"
      />
    </group>
  )
}
