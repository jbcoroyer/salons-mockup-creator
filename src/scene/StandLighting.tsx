import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Object3D, SpotLight } from 'three'
import { aisleLocalSign, wallLength, wallRotationY } from '@/lib/printZones'
import type { Wall } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const LED = {
  color: '#f2f6ff',
  emissive: '#e8f0ff',
  intensity: 2.0,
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

/**
 * Spot avec cible explicite.
 * Intensités élevées : scène en cm + decay physique → sinon murs noirs.
 */
function AimedSpot({
  position,
  target,
  intensity,
  angle = 0.55,
  penumbra = 0.65,
  distance = 700,
  color = '#fff8f0',
}: {
  position: [number, number, number]
  target: [number, number, number]
  intensity: number
  angle?: number
  penumbra?: number
  distance?: number
  color?: string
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
        castShadow={false}
      />
      <object3D ref={targetRef} position={target} />
    </>
  )
}

/** LED + SpotLights + PointLight fill sur la face allée (murs / visuels lisibles). */
function WallLedsAndWash({
  wall,
  corniceH,
}: {
  wall: Wall
  corniceH: number
}) {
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

  const washes = useMemo(() => {
    const n = Math.max(2, Math.min(5, Math.round(len / 140)))
    const list: {
      pos: [number, number, number]
      tgt: [number, number, number]
      intensity: number
      angle: number
    }[] = []
    for (let i = 0; i < n; i++) {
      const z = -len / 2 + ((i + 0.5) / n) * len
      list.push({
        pos: [aisle * (wall.thickness / 2 + 95), wall.height * 0.78, z],
        tgt: [aisle * (wall.thickness / 2 + 1), wall.height * 0.4, z],
        intensity: 2200,
        angle: 0.48,
      })
    }
    // Wash bas (lisibilité bas de mur / cadre)
    list.push({
      pos: [aisle * (wall.thickness / 2 + 75), wall.height * 0.38, 0],
      tgt: [aisle * (wall.thickness / 2 + 1), wall.height * 0.25, 0],
      intensity: 1600,
      angle: 0.75,
    })
    return list
  }, [aisle, len, wall.height, wall.thickness])

  return (
    <group position={[midX, 0, midZ]} rotation={[0, rotY, 0]}>
      <LedStrip args={[1.2, 1.6, stripLen]} position={[faceX, 3.2, 0]} />
      {corniceH > 0 ? (
        <LedStrip
          args={[2.2, 1.4, stripLen]}
          position={[faceX + aisle * 1.2, wall.height + corniceH * 0.15, 0]}
        />
      ) : null}

      {/* Fill omnidirectionnel — garantit la lecture du bois / visuels */}
      <pointLight
        position={[aisle * (wall.thickness / 2 + 55), wall.height * 0.5, 0]}
        intensity={480}
        distance={Math.max(220, len * 0.7)}
        decay={1.5}
        color="#fff5ea"
      />

      {washes.map((w, i) => (
        <AimedSpot
          key={i}
          position={w.pos}
          target={w.tgt}
          intensity={w.intensity}
          angle={w.angle}
          penumbra={0.72}
          distance={560}
          color="#fff6ea"
        />
      ))}
    </group>
  )
}

/** Spots plafond soft + aim vers murs / stand. */
function CeilingSpots({
  width,
  depth,
  height,
  walls,
}: {
  width: number
  depth: number
  height: number
  walls: Wall[]
}) {
  const spots = useMemo(() => {
    const cols = width > 450 ? 3 : 2
    const rows = depth > 350 ? 2 : 1
    const list: {
      x: number
      z: number
      tx: number
      ty: number
      tz: number
      intensity: number
      showCan: boolean
    }[] = []
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = -width / 2 + ((i + 0.5) / cols) * width
        const z = -depth / 2 + ((j + 0.5) / rows) * depth
        list.push({
          x,
          z,
          tx: x * 0.25,
          ty: height * 0.4,
          tz: z * 0.25,
          intensity: 1800,
          showCan: true,
        })
      }
    }
    for (const wall of walls) {
      const len = wallLength(wall)
      if (len < 1) continue
      const aisle = aisleLocalSign(wall.side)
      const [x0, z0] = wall.start
      const [x1, z1] = wall.end
      const midX = (x0 + x1) / 2
      const midZ = (z0 + z1) / 2
      const rotY = wallRotationY(wall)
      const cos = Math.cos(rotY)
      const sin = Math.sin(rotY)
      const n = Math.max(1, Math.min(3, Math.round(len / 220)))
      for (let i = 0; i < n; i++) {
        const lz = -len / 2 + ((i + 0.5) / n) * len
        const lx = aisle * (wall.thickness / 2 + 50)
        const sx = midX + lx * cos + lz * sin
        const sz = midZ - lx * sin + lz * cos
        const tlx = aisle * (wall.thickness / 2 + 2)
        const tx = midX + tlx * cos + lz * sin
        const tz = midZ - tlx * sin + lz * cos
        list.push({
          x: sx,
          z: sz,
          tx,
          ty: wall.height * 0.48,
          tz,
          intensity: 2400,
          showCan: false,
        })
      }
    }
    return list
  }, [width, depth, height, walls])

  const y = height + 80

  return (
    <group>
      {spots.map((s, i) => (
        <group key={i}>
          {s.showCan ? (
            <group position={[s.x, y, s.z]}>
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
                  emissiveIntensity={1.4}
                  toneMapped={false}
                  roughness={0.4}
                />
              </mesh>
            </group>
          ) : null}
          <AimedSpot
            position={[s.x, y, s.z]}
            target={[s.tx, s.ty, s.tz]}
            intensity={s.intensity}
            angle={0.55}
            penumbra={0.7}
            distance={720}
            color="#fff6ea"
          />
        </group>
      ))}
    </group>
  )
}

/** Éclairage stand : LEDs + SpotLights ciblés faces murs / visuels. */
export function StandLighting() {
  const stand = useEditorStore((s) => s.stand)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const corniceH = 30
  const maxH = Math.max(250, ...stand.walls.map((w) => w.height))

  return (
    <group>
      {stand.walls.map((wall) => (
        <WallLedsAndWash
          key={`led-${wall.id}`}
          wall={wall}
          corniceH={showUpper ? corniceH : 0}
        />
      ))}
      <CeilingSpots
        width={stand.widthAxis}
        depth={stand.depthAxis}
        height={maxH}
        walls={stand.walls}
      />
    </group>
  )
}
