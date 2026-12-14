import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Mesh, MeshStandardMaterial, Object3D, SpotLight } from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'

const WAREHOUSE_URL = '/models/warehouse.glb'

/**
 * Bounds natives (warehouse.glb) ≈ 16 × 5.02 × 46.27 (m).
 * Scène BF : 1 u = 1 cm.
 */
export const WAREHOUSE_NATIVE = {
  size: [16, 5.024, 46.27] as const,
  center: [8, 2.488, -23.095] as const,
  minY: -0.024,
} as const

/** Agrandi vs 1:1 m→cm — hall plus présent autour du stand. */
export const WAREHOUSE_CM_SCALE = 200

/**
 * Bandes LED plafond (verts emissive y>3.2), Z natives.
 */
export const WAREHOUSE_LED_STRIPS_Z = [
  -41.0, -38.5, -32.7, -30.3, -24.2, -21.8, -16.0, -13.5, -7.5, -5.0,
] as const

const LED_Y = 4.05
const LED_X0 = 3.2
const LED_X1 = 12.8

function prepareWarehouse(root: Object3D) {
  root.traverse((obj) => {
    const mesh = obj as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = false
    mesh.receiveShadow = true

    const n = mesh.name || ''
    if (/WetConcrete|Concrete/i.test(n)) {
      mesh.visible = false
      return
    }

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      if (!mat || !('roughness' in mat)) continue
      const m = mat as MeshStandardMaterial
      if (/Wet|Concrete/i.test(m.name ?? '')) {
        m.roughness = 0.96
        m.metalness = 0.04
        m.envMapIntensity = 0.08
      } else if (/Emissive/i.test(n) || /Emissive/i.test(m.name ?? '')) {
        m.emissive.set('#a8b8cc')
        m.emissiveIntensity = 0.45
        m.toneMapped = true
      } else {
        m.roughness = Math.max(m.roughness ?? 0.5, 0.55)
        m.envMapIntensity = Math.min(m.envMapIntensity ?? 0.5, 0.25)
      }
    }
  })
}

function nativeToWorld(
  nx: number,
  ny: number,
  nz: number,
  s: number,
): [number, number, number] {
  const [cx, , cz] = WAREHOUSE_NATIVE.center
  return [
    (nx - cx) * s,
    (ny - WAREHOUSE_NATIVE.minY) * s,
    (nz - cz) * s,
  ]
}

function AimedSpot({
  position,
  target,
  intensity,
  angle = 0.9,
  penumbra = 0.75,
  distance = 1200,
  color = '#b8c8dc',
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
        decay={1.7}
        color={color}
        castShadow={false}
      />
      <object3D ref={targetRef} position={target} />
    </>
  )
}

/**
 * Lumières accrochées aux LED linéaires plafond — niveaux bas (anti-surexpo).
 */
function WarehouseCeilingLights({ scale: s }: { scale: number }) {
  useLayoutEffect(() => {
    RectAreaLightUniformsLib.init()
  }, [])

  const fixtures = useMemo(() => {
    const stripLen = (LED_X1 - LED_X0) * s
    const stripW = Math.max(22, 0.45 * s)
    // Une bande sur deux pour limiter le fill sol
    return WAREHOUSE_LED_STRIPS_Z.filter((_, i) => i % 2 === 0).map((z, i) => {
      const mid = nativeToWorld(8, LED_Y - 0.06, z, s)
      const floor: [number, number, number] = [mid[0], 0, mid[2]]
      const xs = [LED_X0 + 1.4, 8, LED_X1 - 1.4]
      const points = xs.map((x) => nativeToWorld(x, LED_Y - 0.1, z, s))
      return { i, mid, floor, points, stripLen, stripW }
    })
  }, [s])

  return (
    <group>
      {fixtures.map(({ i, mid, floor, points, stripLen, stripW }) => (
        <group key={`led-${i}`}>
          <rectAreaLight
            position={mid}
            width={stripLen}
            height={stripW}
            intensity={4}
            color="#c0ccd8"
            rotation={[-Math.PI / 2, 0, 0]}
          />
          {points.map((p, j) => (
            <pointLight
              key={j}
              position={p}
              intensity={18}
              distance={900}
              decay={1.8}
              color="#a8b6c8"
            />
          ))}
          <AimedSpot position={mid} target={floor} intensity={12} distance={900} />
        </group>
      ))}
    </group>
  )
}

/**
 * Décor hall : warehouse GLB + lumières plafond très douces.
 */
export function HallShell() {
  const { scene } = useGLTF(WAREHOUSE_URL)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    prepareWarehouse(clone)
    return clone
  }, [scene])

  const s = WAREHOUSE_CM_SCALE
  const [cx, , cz] = WAREHOUSE_NATIVE.center
  const position: [number, number, number] = [
    -cx * s,
    -WAREHOUSE_NATIVE.minY * s,
    -cz * s,
  ]

  return (
    <>
      <group scale={s} position={position}>
        <primitive object={model} />
      </group>

      <WarehouseCeilingLights scale={s} />

      <pointLight
        position={[0, 720, -520]}
        intensity={45}
        distance={2000}
        decay={1.7}
        color="#8a98a8"
      />
      <pointLight
        position={[480, 640, 360]}
        intensity={30}
        distance={1600}
        decay={1.75}
        color="#7e8c9c"
      />
    </>
  )
}

useGLTF.preload(WAREHOUSE_URL)
