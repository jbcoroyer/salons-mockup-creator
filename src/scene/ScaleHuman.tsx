import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import type { Mesh } from 'three'
import type { OpenCorner } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'

const HUMAN_URL = '/models/business_man.glb'

/** Hauteur cible mannequin (cm) — DA / visiteur. */
export const SCALE_HUMAN_HEIGHT_CM = 175

/** Hauteur native mesurée du GLB (unités modèle). */
export const HUMAN_NATIVE_HEIGHT = 2.5

/**
 * business_man.glb ~175 cm, côté allée face stand.
 */
export function ScaleHuman() {
  const { scene } = useGLTF(HUMAN_URL)
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)

  const pose = useMemo(
    () => aisleHumanPose(openCorner, stand.widthAxis, stand.depthAxis),
    [openCorner, stand.widthAxis, stand.depthAxis],
  )

  const scale = SCALE_HUMAN_HEIGHT_CM / HUMAN_NATIVE_HEIGHT
  // Native : y ∈ [-1.25, 1.25] → pieds à y=-1.25
  const yLift = 1.25 * scale

  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mat of mats) {
        if (!mat || !('roughness' in mat)) continue
        const m = mat as { roughness: number; envMapIntensity?: number }
        m.roughness = Math.max(m.roughness ?? 0.6, 0.55)
        if (m.envMapIntensity != null) m.envMapIntensity = 0.45
      }
    })
    return clone
  }, [scene])

  return (
    <group
      position={[pose.position[0], yLift, pose.position[2]]}
      rotation={[0, pose.yaw, 0]}
      scale={scale}
    >
      <primitive object={model} />
    </group>
  )
}

useGLTF.preload(HUMAN_URL)

export function aisleHumanPose(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
): { position: [number, number, number]; yaw: number } {
  const margin = 55
  const halfW = widthCm / 2
  const halfD = depthCm / 2
  switch (corner) {
    case 'front-left':
      return {
        position: [-halfW - margin, 0, -halfD - margin * 0.6],
        yaw: Math.PI * 0.25,
      }
    case 'back-right':
      return {
        position: [halfW + margin, 0, halfD + margin * 0.6],
        yaw: -Math.PI * 0.75,
      }
    case 'back-left':
      return {
        position: [-halfW - margin, 0, halfD + margin * 0.6],
        yaw: Math.PI * 0.75,
      }
    case 'none':
      return {
        position: [0, 0, -halfD - margin * 1.2],
        yaw: 0,
      }
    case 'front-right':
    default:
      return {
        position: [halfW + margin * 0.35, 0, -halfD - margin],
        yaw: -Math.PI * 0.15,
      }
  }
}
