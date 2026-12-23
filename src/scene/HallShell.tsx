import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import {
  Plane,
  Vector3,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from 'three'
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
 * Coupe le toit voûté (mesh Metal unique murs+toit).
 * Sous ce Y natif : murs ; au-dessus : plafond / voûte masqués.
 * ≈ 3.0 m natifs → ~605 cm monde, sous la caméra iso typique (~675 cm)
 * pour un hall ouvert et un stand toujours lisible au dézoom.
 */
export const WAREHOUSE_ROOF_CLIP_NATIVE_Y = 3.0

/** Hauteur monde (cm) du plan de coupe plafond. */
export function warehouseRoofClipYCm(scale = WAREHOUSE_CM_SCALE): number {
  return (WAREHOUSE_ROOF_CLIP_NATIVE_Y - WAREHOUSE_NATIVE.minY) * scale
}

/**
 * Bandes LED plafond (verts emissive y>3.2), Z natives.
 */
export const WAREHOUSE_LED_STRIPS_Z = [
  -41.0, -38.5, -32.7, -30.3, -24.2, -21.8, -16.0, -13.5, -7.5, -5.0,
] as const

const LED_Y = 4.05
const LED_X0 = 3.2
const LED_X1 = 12.8

function prepareWarehouse(root: Object3D, roofClipYCm: number) {
  // Normal (0,-1,0) + constant = clipY → masque y > clipY (toit).
  const roofClip = new Plane(new Vector3(0, -1, 0), roofClipYCm)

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

    const srcMats = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material]
    const cloned = srcMats.map((mat) => {
      if (!mat || !('roughness' in mat)) return mat
      const m = (mat as MeshStandardMaterial).clone()
      // Toit + géométrie LED plafond : hors champ pour lisibilité du stand.
      m.clippingPlanes = [roofClip]
      m.clipShadows = true

      if (/Wet|Concrete/i.test(m.name ?? '')) {
        m.roughness = 0.96
        m.metalness = 0.04
        m.envMapIntensity = 0.08
      } else if (/Emissive/i.test(n) || /Emissive/i.test(m.name ?? '')) {
        m.emissive.set('#c4d2e4')
        m.emissiveIntensity = 2.6
        m.toneMapped = false
      } else {
        m.roughness = Math.max(m.roughness ?? 0.5, 0.58)
        m.envMapIntensity = Math.min(m.envMapIntensity ?? 0.5, 0.32)
      }
      return m
    })
    const first = cloned[0]
    if (!first) return
    mesh.material = Array.isArray(mesh.material) ? cloned : first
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

/**
 * Lumières LED plafond — bandes area light seulement (hall calme).
 */
function WarehouseCeilingLights({ scale: s }: { scale: number }) {
  useLayoutEffect(() => {
    RectAreaLightUniformsLib.init()
  }, [])

  const fixtures = useMemo(() => {
    const stripLen = (LED_X1 - LED_X0) * s
    const stripW = Math.max(22, 0.45 * s)
    return WAREHOUSE_LED_STRIPS_Z.map((z, i) => {
      const mid = nativeToWorld(8, LED_Y - 0.06, z, s)
      return { i, mid, stripLen, stripW }
    })
  }, [s])

  return (
    <group>
      {fixtures.map(({ i, mid, stripLen, stripW }) => (
        <rectAreaLight
          key={`led-${i}`}
          position={mid}
          width={stripLen}
          height={stripW}
          intensity={16}
          color="#d0dce8"
          rotation={[-Math.PI / 2, 0, 0]}
        />
      ))}
    </group>
  )
}

/**
 * Décor hall : warehouse GLB + fill / LED plafond équilibrés.
 * Toit voûté coupé (clipping) pour ne jamais masquer le stand en iso/dézoom.
 */
export function HallShell() {
  const { scene } = useGLTF(WAREHOUSE_URL)
  const s = WAREHOUSE_CM_SCALE
  const roofClipYCm = warehouseRoofClipYCm(s)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    prepareWarehouse(clone, roofClipYCm)
    return clone
  }, [scene, roofClipYCm])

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
        intensity={90}
        distance={2600}
        decay={1.45}
        color="#9eacc0"
      />
      <pointLight
        position={[480, 640, 360]}
        intensity={55}
        distance={2100}
        decay={1.5}
        color="#8fa0b4"
      />
    </>
  )
}

useGLTF.preload(WAREHOUSE_URL)
