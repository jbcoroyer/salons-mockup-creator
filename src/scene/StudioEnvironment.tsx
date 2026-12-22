import { Environment, Lightformer } from '@react-three/drei'

/**
 * HDRI hall — Poly Haven CC0, self-host 1K.
 * Intensité un cran plus présente pour les reflets métal / bois,
 * sans brûler le sol hall mat.
 * @see https://polyhaven.com/a/events_hall_interior
 */
export const STUDIO_HDRI = '/env/events_hall_interior_1k.hdr'

/** Env map salon — hall lisible, sol toujours mat. */
export const HDRI_INTENSITY = 0.2

export const HDRI_ROTATION_Y = 0.4

/**
 * Environnement hall : HDRI + Lightformers discrets.
 */
export function StudioEnvironment() {
  return (
    <Environment
      files={STUDIO_HDRI}
      frames={1}
      resolution={512}
      background={false}
      environmentIntensity={HDRI_INTENSITY}
      environmentRotation={[0, HDRI_ROTATION_Y, 0]}
    >
      <Lightformer
        form="rect"
        intensity={0.34}
        color="#c8d0dc"
        position={[0, 620, 40]}
        scale={[1100, 80, 1]}
        target={[0, 80, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.2}
        color="#a8b4c4"
        position={[480, 260, 200]}
        scale={[160, 400, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.16}
        color="#9eabb8"
        position={[-420, 220, -140]}
        scale={[180, 340, 1]}
        target={[0, 100, 0]}
      />
    </Environment>
  )
}
