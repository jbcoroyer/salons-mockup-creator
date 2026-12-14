import { useMemo } from 'react'
import type { OpenCorner } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'

/** Hauteur mannequin échelle (cm) — DA / visiteur. */
export const SCALE_HUMAN_HEIGHT_CM = 175

const MAT = {
  color: '#3a3f48',
  roughness: 0.78,
  metalness: 0.08,
} as const

/**
 * Silhouette low-poly ~175 cm pour lecture d’échelle.
 * Placée côté allée (coin ouvert), hors du stand.
 */
export function ScaleHuman() {
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)

  const pose = useMemo(
    () => aisleHumanPose(openCorner, stand.widthAxis, stand.depthAxis),
    [openCorner, stand.widthAxis, stand.depthAxis],
  )

  const H = SCALE_HUMAN_HEIGHT_CM
  const leg = H * 0.48
  const torso = H * 0.32
  const head = H * 0.12
  const hipY = leg
  const shoulderY = leg + torso
  const headY = shoulderY + head * 0.55

  return (
    <group position={pose.position} rotation={[0, pose.yaw, 0]}>
      {/* Jambes */}
      <mesh position={[-7, hipY / 2, 0]} castShadow>
        <capsuleGeometry args={[4.2, leg - 10, 4, 8]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      <mesh position={[7, hipY / 2, 0]} castShadow>
        <capsuleGeometry args={[4.2, leg - 10, 4, 8]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      {/* Bassin */}
      <mesh position={[0, hipY, 0]} castShadow>
        <boxGeometry args={[22, 10, 12]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      {/* Torse */}
      <mesh position={[0, hipY + torso / 2, 0]} castShadow>
        <boxGeometry args={[24, torso, 12]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      {/* Bras */}
      <mesh position={[-16, shoulderY - 8, 0]} castShadow>
        <capsuleGeometry args={[3.2, torso * 0.55, 4, 8]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      <mesh position={[16, shoulderY - 8, 0]} castShadow>
        <capsuleGeometry args={[3.2, torso * 0.55, 4, 8]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
      {/* Tête */}
      <mesh position={[0, headY, 0]} castShadow>
        <sphereGeometry args={[head * 0.55, 16, 12]} />
        <meshStandardMaterial {...MAT} />
      </mesh>
    </group>
  )
}

function aisleHumanPose(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
): { position: [number, number, number]; yaw: number } {
  const margin = 55
  const halfW = widthCm / 2
  const halfD = depthCm / 2
  // Devant l’ouverture allée, regardant vers le stand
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
