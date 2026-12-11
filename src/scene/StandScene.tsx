import { Canvas } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  OrbitControls,
} from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { useEditorStore } from '@/store/editorStore'
import type { OpenCorner } from '@/lib/standGeometry'
import { CameraBridge } from './CameraBridge'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'
import { StandModel } from './StandModel'
import { Superstructure } from './Superstructure'

/** Hauteur d’œil DA / visiteur (cm). */
export const EYE_HEIGHT_CM = 165

const HDRI = '/env/photo_studio_loft_hall_1k.hdr'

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
      // Façade ouverte : face allée avant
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
      {/* Fond neutre soft-studio — HDRI sert à l’éclairage / réflexions, pas de skybox HDR brute */}
      <color attach="background" args={['#e4dfd6']} />
      <fog attach="fog" args={['#e4dfd6', 2600, 5600]} />

      <Environment
        files={HDRI}
        environmentIntensity={0.72}
        background={false}
      />

      {/* Remplissage doux + clé directionnelle (ombres réelles) */}
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#f3efe8', '#b9b0a4', 0.35]} />
      <directionalLight
        position={[480, 920, 360]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.8}
        shadow-camera-far={3200}
        shadow-camera-left={-1100}
        shadow-camera-right={1100}
        shadow-camera-top={1100}
        shadow-camera-bottom={-1100}
        color="#fff6ea"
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
        far={520}
        resolution={512}
        color="#4a433c"
      />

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
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
          outputColorSpace: SRGBColorSpace,
        }}
        dpr={[1, 1.75]}
      >
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
    </div>
  )
}
