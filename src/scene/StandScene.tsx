import { Canvas } from '@react-three/fiber'
import {
  ContactShadows,
  OrbitControls,
  SoftShadows,
} from '@react-three/drei'
import { EffectComposer, Bloom, SMAA } from '@react-three/postprocessing'
import { Suspense, useMemo } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { useEditorStore } from '@/store/editorStore'
import type { OpenCorner } from '@/lib/standGeometry'
import { CameraBridge } from './CameraBridge'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'
import { StandModel } from './StandModel'
import { StudioEnvironment } from './StudioEnvironment'
import { Superstructure } from './Superstructure'

/** Hauteur d’œil DA / visiteur (cm). */
export const EYE_HEIGHT_CM = 165

/**
 * Position caméra côté allée (face visiteur) selon le coin ouvert.
 * Regarde vers le coin fermé / murs de fond.
 */
export function aisleCameraPosition(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const reach = Math.max(widthCm, depthCm) * 0.75 + 280 + extra
  const y = EYE_HEIGHT_CM
  switch (corner) {
    case 'front-left':
      return [-reach * 0.55, y, -reach * 0.85]
    case 'back-right':
      return [reach * 0.55, y, reach * 0.85]
    case 'back-left':
      return [-reach * 0.55, y, reach * 0.85]
    case 'none':
      return [0, y, -reach]
    case 'front-right':
    default:
      return [reach * 0.55, y, -reach * 0.85]
  }
}

function SceneContents() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const stand = useEditorStore((s) => s.stand)
  const targetY = Math.min(
    EYE_HEIGHT_CM,
    Math.max(90, ...stand.walls.map((w) => w.height * 0.35), 90),
  )
  const shadowKey = `${stand.widthAxis}x${stand.depthAxis}:${stand.walls.length}`
  const shadowScale = Math.max(stand.widthAxis, stand.depthAxis) * 2.2

  return (
    <>
      {/* Fond neutre — HDRI/Lightformers = env map seulement */}
      <color attach="background" args={['#e2ddd4']} />
      <fog attach="fog" args={['#e2ddd4', 2800, 5800]} />

      {/* Soft PCSS — samples modestes pour FPS */}
      <SoftShadows size={16} samples={8} focus={0.4} />

      <StudioEnvironment />

      {/* Clé douce (ombres) — pas de purple glow */}
      <ambientLight intensity={0.12} />
      <hemisphereLight args={['#f5f0e8', '#a8a094', 0.26]} />
      <directionalLight
        position={[460, 880, 340]}
        intensity={0.92}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.00012}
        shadow-normalBias={0.7}
        shadow-camera-far={3200}
        shadow-camera-left={-1100}
        shadow-camera-right={1100}
        shadow-camera-top={1100}
        shadow-camera-bottom={-1100}
        color="#fff4e6"
      />

      <Ground />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[120]} /> : null}

      <StandModel />
      <Superstructure />
      <CameraBridge />

      <ContactShadows
        key={shadowKey}
        frames={1}
        position={[0, 0.12, 0]}
        opacity={0.42}
        scale={shadowScale}
        blur={2.6}
        far={540}
        resolution={512}
        color="#3f3933"
      />

      {/* Bloom discret (LED / caissons) + SMAA — pas de glow violet */}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          luminanceThreshold={0.88}
          luminanceSmoothing={0.4}
          intensity={0.38}
          mipmapBlur
        />
        <SMAA />
      </EffectComposer>

      <OrbitControls
        makeDefault
        target={[0, targetY, 0]}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={80}
        maxDistance={3200}
      />
    </>
  )
}

export function StandScene() {
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const extra = showUpper ? 140 : 0
  const camPos = useMemo(
    () =>
      aisleCameraPosition(
        openCorner,
        stand.widthAxis,
        stand.depthAxis,
        extra,
      ),
    [openCorner, stand.widthAxis, stand.depthAxis, extra],
  )

  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        camera={{
          position: camPos,
          fov: 40,
          near: 1,
          far: 12000,
        }}
        gl={{
          // SMAA gère l’AA — évite le double coût
          antialias: false,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: SRGBColorSpace,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
    </div>
  )
}
