import { Environment, Lightformer } from '@react-three/drei'

/**
 * HDRI hall dim — Poly Haven CC0, self-host 1K.
 * Intensité basse : le stand s’éclaire surtout via LEDs / spots locaux.
 * @see https://polyhaven.com/a/events_hall_interior
 */
export const STUDIO_HDRI = '/env/events_hall_interior_1k.hdr'

/** Env map modéré — hall lisible sans brûler le sol. */
export const HDRI_INTENSITY = 0.12

export const HDRI_ROTATION_Y = 0.4

/**
 * Environnement hall sombre : HDRI faible + Lightformers discrets.
 */
export function StudioEnvironment() {
  return (
    <Environment
      files={STUDIO_HDRI}
      frames={1}
      resolution={256}
      background={false}
      environmentIntensity={HDRI_INTENSITY}
      environmentRotation={[0, HDRI_ROTATION_Y, 0]}
    >
      <Lightformer
        form="rect"
        intensity={0.28}
        color="#c8d0dc"
        position={[0, 620, 40]}
        scale={[1100, 80, 1]}
        target={[0, 80, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.18}
        color="#a8b4c4"
        position={[480, 260, 200]}
        scale={[160, 400, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.15}
        color="#9eabb8"
        position={[-420, 220, -140]}
        scale={[180, 340, 1]}
        target={[0, 100, 0]}
      />
    </Environment>
  )
}
