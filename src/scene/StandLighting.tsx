import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Object3D, SpotLight } from 'three'
import { aisleLocalSign, wallLength, wallRotationY } from '@/lib/printZones'
import type { Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const LED = {
  color: '#f2f6ff',
  emissive: '#e8f0ff',
  intensity: 0.85,
} as const

/** Bande LED fine accrochée au mur / corniche. */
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

/** Spot invisible (helper) — cible explicite, pas de mesh flottant. */
function AimedSpot({
  position,
  target,
  intensity,
  angle = 0.55,
  penumbra = 0.65,
  distance = 700,
  color = '#fff8f0',
  castShadow = false,
}: {
  position: [number, number, number]
  target: [number, number, number]
  intensity: number
  angle?: number
  penumbra?: number
  distance?: number
  color?: string
  castShadow?: boolean
}) {
  const lightRef = useRef<SpotLight>(null)
  const targetRef = useRef<Object3D>(null)

  useLayoutEffect(() => {
    const light = lightRef.current
    const tgt = targetRef.current
    if (!light || !tgt) return
    light.target = tgt
    tgt.updateMatrixWorld(true)
    light.updateMatrixWorld(true)
  })

  return (
    <>
      <spotLight
        ref={lightRef}
        position={position}
        intensity={intensity}
        angle={angle}
        penumbra={penumbra}
        distance={distance}
        decay={1.2}
        color={color}
        castShadow={castShadow}
        shadow-mapSize={castShadow ? [1024, 1024] : undefined}
        shadow-bias={-0.00015}
        shadow-normalBias={0.6}
      />
      <object3D ref={targetRef} position={target} />
    </>
  )
}

/** Canette encastrée sous corniche (accrochée à la structure). */
function RecessedCan({
  position,
}: {
  position: [number, number, number]
}) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[3.2, 3.6, 3.5, 12]} />
        <meshStandardMaterial
          color="#3a4048"
          roughness={0.5}
          metalness={0.4}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]}>
        <circleGeometry args={[2.6, 16]} />
        <meshStandardMaterial
          color="#fff8f0"
          emissive="#ffe8c8"
          emissiveIntensity={0.4}
          toneMapped={false}
          roughness={0.45}
        />
      </mesh>
    </group>
  )
}

/**
 * LED plinthe/corniche + spots encastrés sous corniche + wash invisibles.
 * Aucun mesh flottant dans le vide.
 */
function fixtureCount(len: number) {
  return Math.max(2, Math.min(5, Math.round(len / 150)))
}

/** Au plus 2 canettes projettent une ombre (milieu de cloison). */
export function standShadowFixtureKeys(walls: Wall[]): Set<string> {
  const keys = new Set<string>()
  for (const wall of walls) {
    if (keys.size >= 2) break
    const len = wallLength(wall)
    if (len < 1) continue
    const n = fixtureCount(len)
    keys.add(`${wall.id}:${Math.floor(n / 2)}`)
  }
  return keys
}

function WallLighting({
  wall,
  corniceH,
  shadowKeys,
}: {
  wall: Wall
  corniceH: number
  shadowKeys: Set<string>
}) {
  const len = wallLength(wall)
  const aisle = aisleLocalSign(wall.side)
  const [x0, z0] = wall.start
  const [x1, z1] = wall.end
  const midX = (x0 + x1) / 2
  const midZ = (z0 + z1) / 2
  const rotY = wallRotationY(wall)
  const faceX = aisle * (wall.thickness / 2 + 0.55)
  const stripLen = Math.max(10, len - 8)
  const corniceBottomY = wall.height + Math.max(corniceH, 8) - 1.8

  const fixtures = useMemo(() => {
    const n = fixtureCount(Math.max(len, 1))
    const list: { z: number }[] = []
    for (let i = 0; i < n; i++) {
      list.push({ z: -len / 2 + ((i + 0.5) / n) * len })
    }
    return list
  }, [len])

  if (len < 1) return null

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotY, 0]}>
      {/* Plinthe — collée au mur */}
      <LedStrip args={[1.1, 1.5, stripLen]} position={[faceX, 2.8, 0]} />

      {/* LED sous corniche */}
      {corniceH > 0 ? (
        <LedStrip
          args={[2.0, 1.2, stripLen]}
          position={[
            aisle * (wall.thickness / 2 + 1.5),
            wall.height + corniceH * 0.12,
            0,
          ]}
        />
      ) : null}

      {/* Fill invisible */}
      <pointLight
        position={[aisle * (wall.thickness / 2 + 50), wall.height * 0.48, 0]}
        intensity={38}
        distance={Math.max(180, len * 0.5)}
        decay={1.7}
        color="#fff5ea"
      />

      {fixtures.map((f, i) => {
        const canX = aisle * (wall.thickness / 2 + Math.max(corniceH > 0 ? 6 : 4, 4))
        const canY = corniceH > 0 ? corniceBottomY : wall.height - 2
        const spotPos: [number, number, number] = [canX, canY - 2, f.z]
        const tgt: [number, number, number] = [
          aisle * (wall.thickness / 2 + 1),
          wall.height * 0.4,
          f.z,
        ]
        const cast = shadowKeys.has(`${wall.id}:${i}`)
        return (
          <group key={i}>
            <RecessedCan position={[canX, canY, f.z]} />
            <AimedSpot
              position={spotPos}
              target={tgt}
              intensity={260}
              angle={0.45}
              penumbra={0.8}
              distance={400}
              color="#fff6ea"
              castShadow={cast}
            />
          </group>
        )
      })}

      {/* Wash bas invisible */}
      <AimedSpot
        position={[aisle * (wall.thickness / 2 + 70), wall.height * 0.36, 0]}
        target={[aisle * (wall.thickness / 2 + 1), wall.height * 0.22, 0]}
        intensity={110}
        angle={0.58}
        penumbra={0.85}
        distance={360}
        color="#fff6ea"
      />
    </group>
  )
}

/** Éclairage stand : LEDs + fixtures accrochées corniche, spots helpers invisibles. */
export function StandLighting() {
  const stand = useEditorStore((s) => s.stand)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const corniceH = 30
  const shadowKeys = useMemo(
    () => standShadowFixtureKeys(stand.walls),
    [stand.walls],
  )

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallLighting
          key={`lit-${wall.id}`}
          wall={wall}
          corniceH={showUpper ? corniceH : 0}
          shadowKeys={shadowKeys}
        />
      ))}
    </group>
  )
}
