import { Environment, Lightformer } from '@react-three/drei'

/**
 * HDRI salon / hall d’expo — Poly Haven CC0, self-host 1K (perf).
 * @see https://polyhaven.com/a/sculpture_exhibition
 */
export const STUDIO_HDRI = '/env/sculpture_exhibition_1k.hdr'

/** Intensité env map (réflexions PBR). */
export const HDRI_INTENSITY = 0.72

/** Rotation Y (rad) — oriente les sources soft du hall. */
export const HDRI_ROTATION_Y = 0.55

/**
 * Environnement salon : HDRI local + Lightformers (portal drei).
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
      {/* Soft boxes — hall / stand (unités ≈ cm) */}
      <Lightformer
        form="rect"
        intensity={2.1}
        color="#fff8f0"
        position={[0, 520, 80]}
        scale={[900, 120, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.2}
        color="#ffe9d4"
        position={[420, 280, 260]}
        scale={[180, 420, 1]}
        target={[0, 120, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.0}
        color="#dce6f5"
        position={[-380, 220, -160]}
        scale={[220, 360, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="ring"
        intensity={0.65}
        color="#ffffff"
        position={[0, 160, -420]}
        scale={520}
      />
      {/* Bounce sol clair */}
      <Lightformer
        form="rect"
        intensity={0.4}
        color="#f0ebe3"
        position={[0, -20, 0]}
        scale={[1200, 1200, 1]}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </Environment>
  )
}
