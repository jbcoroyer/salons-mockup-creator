import { Canvas, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  SoftShadows,
} from '@react-three/drei'
import { EffectComposer, Bloom, SMAA } from '@react-three/postprocessing'
import { Suspense, useEffect, useMemo } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { useEditorStore } from '@/store/editorStore'
import type { OpenCorner } from '@/lib/standGeometry'
import { CameraBridge } from './CameraBridge'
import { isoCameraPosition, isoOrthoZoom } from './cameraPresets'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'
import { StandModel } from './StandModel'
import { HallShell } from './HallShell'
import { StandFurniture } from './FurnitureMesh'
import { ScaleHuman } from './ScaleHuman'
import { StandLighting } from './StandLighting'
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

/** Caméra + contrôles : orbit perspective ↔ iso orthographique. */
function CameraRig({
  targetY,
  orbitPos,
  isoPos,
  isoZoom,
}: {
  targetY: number
  orbitPos: [number, number, number]
  isoPos: [number, number, number]
  isoZoom: number
}) {
  const cameraMode = useEditorStore((s) => s.cameraMode)
  const orbitControlsEnabled = useEditorStore((s) => s.orbitControlsEnabled)
  const isIso = cameraMode === 'iso'
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    invalidate()
  }, [cameraMode, isoPos, orbitPos, isoZoom, invalidate])

  return (
    <>
      {isIso ? (
        <OrthographicCamera
          key="cam-iso"
          makeDefault
          position={isoPos}
          zoom={isoZoom}
          near={1}
          far={20000}
        />
      ) : (
        <PerspectiveCamera
          key="cam-orbit"
          makeDefault
          position={orbitPos}
          fov={40}
          near={1}
          far={12000}
        />
      )}
      <OrbitControls
        makeDefault
        enabled={orbitControlsEnabled}
        target={[0, targetY, 0]}
        enableRotate={!isIso}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={isIso ? 1 : 80}
        maxDistance={3200}
        minZoom={0.18}
        maxZoom={4}
      />
    </>
  )
}

function SceneContents() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)
  const showUpper = useEditorStore((s) => s.showUpperStructure)
  const extra = showUpper ? 140 : 0
  const targetY = Math.min(
    EYE_HEIGHT_CM,
    Math.max(90, ...stand.walls.map((w) => w.height * 0.35), 90),
  )
  const shadowKey = `${stand.widthAxis}x${stand.depthAxis}:${stand.walls.length}`
  const shadowScale = Math.max(stand.widthAxis, stand.depthAxis) * 2.2

  const orbitPos = useMemo(
    () =>
      aisleCameraPosition(
        openCorner,
        stand.widthAxis,
        stand.depthAxis,
        extra,
      ),
    [openCorner, stand.widthAxis, stand.depthAxis, extra],
  )
  const isoPos = useMemo(
    () =>
      isoCameraPosition(openCorner, stand.widthAxis, stand.depthAxis, extra),
    [openCorner, stand.widthAxis, stand.depthAxis, extra],
  )
  const isoZoom = useMemo(
    () => isoOrthoZoom(stand.widthAxis, stand.depthAxis),
    [stand.widthAxis, stand.depthAxis],
  )

  return (
    <>
      {/* Hall sombre — décor visible puis fog */}
      <color attach="background" args={['#0e1218']} />
      <fog attach="fog" args={['#0e1218', 2200, 7200]} />

      <SoftShadows size={18} samples={10} focus={0.35} />

      <StudioEnvironment />

      {/* Fill cool hall + clé soft — niveaux bas (anti-surexpo) */}
      <ambientLight intensity={0.1} color="#8a96a8" />
      <hemisphereLight args={['#6a7688', '#12161c', 0.26]} />
      <directionalLight
        position={[380, 920, 280]}
        intensity={0.34}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.00012}
        shadow-normalBias={0.7}
        shadow-camera-far={3200}
        shadow-camera-left={-1100}
        shadow-camera-right={1100}
        shadow-camera-top={1100}
        shadow-camera-bottom={-1100}
        color="#fff6ea"
      />

      <Ground />
      <HallShell />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[120]} /> : null}

      <StandModel />
      <StandFurniture />
      <StandLighting />
      <Superstructure />
      <ScaleHuman />
      <CameraBridge />

      <ContactShadows
        key={shadowKey}
        frames={1}
        position={[0, 0.12, 0]}
        opacity={0.55}
        scale={shadowScale}
        blur={2.2}
        far={540}
        resolution={512}
        color="#0a0c10"
      />

      {/* Bloom sélectif LED / logos + SMAA */}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          luminanceThreshold={0.94}
          luminanceSmoothing={0.45}
          intensity={0.1}
          mipmapBlur
        />
        <SMAA />
      </EffectComposer>

      <CameraRig
        targetY={targetY}
        orbitPos={orbitPos}
        isoPos={isoPos}
        isoZoom={isoZoom}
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
          antialias: false,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 0.82,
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
