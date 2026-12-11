import { Environment, Lightformer } from '@react-three/drei'

/** HDRI Poly Haven CC0 — self-host 1K (perf). */
export const STUDIO_HDRI = '/env/photo_studio_loft_hall_1k.hdr'

/**
 * Environnement studio : HDRI local + Lightformers (portal drei).
 * Capture unique (frames=1) → réflexions PBR riches, pas de skybox HDR.
 */
export function StudioEnvironment() {
  return (
    <Environment
      files={STUDIO_HDRI}
      frames={1}
      resolution={256}
      background={false}
      environmentIntensity={0.78}
    >
      {/* Soft boxes — hall / stand (unités ≈ cm) */}
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#fff8f0"
        position={[0, 520, 80]}
        scale={[900, 120, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.35}
        color="#ffe9d4"
        position={[420, 280, 260]}
        scale={[180, 420, 1]}
        target={[0, 120, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.1}
        color="#dce6f5"
        position={[-380, 220, -160]}
        scale={[220, 360, 1]}
        target={[0, 100, 0]}
      />
      <Lightformer
        form="ring"
        intensity={0.7}
        color="#ffffff"
        position={[0, 160, -420]}
        scale={520}
      />
      {/* Bounce sol clair */}
      <Lightformer
        form="rect"
        intensity={0.45}
        color="#f0ebe3"
        position={[0, -20, 0]}
        scale={[1200, 1200, 1]}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </Environment>
  )
}
