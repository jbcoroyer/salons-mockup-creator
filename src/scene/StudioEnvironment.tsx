import { Environment, Lightformer } from '@react-three/drei'

/**
 * HDRI hall / events neutre — Poly Haven CC0, self-host 1K (perf).
 * events_hall_interior : lumière artificielle salon, pas sculpture/warehouse warm.
 * @see https://polyhaven.com/a/events_hall_interior
 */
export const STUDIO_HDRI = '/env/events_hall_interior_1k.hdr'

/** Intensité env map basse (réflexions PBR discrètes). */
export const HDRI_INTENSITY = 0.38

/** Rotation Y (rad) — oriente le hall. */
export const HDRI_ROTATION_Y = 0.4

/**
 * Environnement salon neutre : HDRI local + Lightformers blancs ~6500K.
 * Capture unique (frames=1) → réflexions PBR, pas de skybox HDR.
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
      {/* Soft boxes neutres (unités ≈ cm) — pas de #ffe / cream */}
      <Lightformer
        form="rect"
        intensity={1.6}
        color="#f5f7fa"
        position={[0, 520, 80]}
        scale={[900, 120, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.85}
        color="#eef1f5"
        position={[420, 280, 260]}
        scale={[180, 420, 1]}
        target={[0, 120, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.75}
        color="#e8eef5"
        position={[-380, 220, -160]}
        scale={[220, 360, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="ring"
        intensity={0.45}
        color="#ffffff"
        position={[0, 160, -420]}
        scale={520}
      />
      {/* Bounce sol neutre */}
      <Lightformer
        form="rect"
        intensity={0.28}
        color="#eef0f2"
        position={[0, -20, 0]}
        scale={[1200, 1200, 1]}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </Environment>
  )
}
