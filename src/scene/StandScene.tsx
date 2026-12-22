import { Canvas, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  SoftShadows,
} from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, SMAA } from '@react-three/postprocessing'
import { Suspense, useEffect, useMemo } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { useEditorStore } from '@/store/editorStore'
import { CameraBridge } from './CameraBridge'
import {
  aisleCameraPosition,
  cornerCameraPosition,
  EYE_HEIGHT_CM,
  faceCameraPosition,
  isoCameraPosition,
  isoOrthoZoom,
  isLockedRotatePreset,
  isOrthoPreset,
  normalizeCameraMode,
  topCameraPosition,
  topOrthoZoom,
} from './cameraPresets'
import { Ground } from './Ground'
import { StandModel } from './StandModel'
import { HallShell } from './HallShell'
import { StandFurniture } from './FurnitureMesh'
import { StandUserLights } from './PlacedLightMesh'
import { ScaleHuman } from './ScaleHuman'
import { StandLighting } from './StandLighting'
import { StudioEnvironment } from './StudioEnvironment'
import { Superstructure } from './Superstructure'

export { EYE_HEIGHT_CM, aisleCameraPosition }

/** Caméra + contrôles selon le preset actif. */
function CameraRig({
  targetY,
  aislePos,
  facePos,
  cornerPos,
  isoPos,
  topPos,
  isoZoom,
  topZoom,
}: {
  targetY: number
  aislePos: [number, number, number]
  facePos: [number, number, number]
  cornerPos: [number, number, number]
  isoPos: [number, number, number]
  topPos: [number, number, number]
  isoZoom: number
  topZoom: number
}) {
  const cameraMode = useEditorStore((s) => s.cameraMode)
  const orbitControlsEnabled = useEditorStore((s) => s.orbitControlsEnabled)
  const mode = normalizeCameraMode(cameraMode)
  const ortho = isOrthoPreset(mode)
  const lockRotate = isLockedRotatePreset(mode)
  const invalidate = useThree((s) => s.invalidate)

  const perspPos =
    mode === 'face' ? facePos : mode === 'corner' ? cornerPos : aislePos
  const orthoPos = mode === 'top' ? topPos : isoPos
  const orthoZoom = mode === 'top' ? topZoom : isoZoom

  useEffect(() => {
    invalidate()
  }, [
    cameraMode,
    aislePos,
    facePos,
    cornerPos,
    isoPos,
    topPos,
    isoZoom,
    topZoom,
    invalidate,
  ])

  return (
    <>
      {ortho ? (
        <OrthographicCamera
          key={`cam-ortho-${mode}`}
          makeDefault
          position={orthoPos}
          zoom={orthoZoom}
          near={0.5}
          far={24000}
        />
      ) : (
        <PerspectiveCamera
          key={`cam-persp-${mode}`}
          makeDefault
          position={perspPos}
          fov={mode === 'face' ? 36 : 40}
          near={0.5}
          far={12000}
        />
      )}
      <OrbitControls
        makeDefault
        enabled={orbitControlsEnabled}
        target={[0, mode === 'top' ? 0 : targetY, 0]}
        enableRotate={!lockRotate}
        maxPolarAngle={mode === 'top' ? Math.PI / 2 : Math.PI * 0.49}
        minDistance={ortho ? 1 : 80}
        maxDistance={3200}
        minZoom={0.22}
        maxZoom={4}
      />
    </>
  )
}

function SceneContents() {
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

  const aislePos = useMemo(
    () =>
      aisleCameraPosition(
        openCorner,
        stand.widthAxis,
        stand.depthAxis,
        extra,
      ),
    [openCorner, stand.widthAxis, stand.depthAxis, extra],
  )
  const facePos = useMemo(
    () =>
      faceCameraPosition(openCorner, stand.widthAxis, stand.depthAxis, extra),
    [openCorner, stand.widthAxis, stand.depthAxis, extra],
  )
  const cornerPos = useMemo(
    () =>
      cornerCameraPosition(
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
  const topPos = useMemo(
    () => topCameraPosition(stand.widthAxis, stand.depthAxis, extra),
    [stand.widthAxis, stand.depthAxis, extra],
  )
  const isoZoom = useMemo(
    () => isoOrthoZoom(stand.widthAxis, stand.depthAxis),
    [stand.widthAxis, stand.depthAxis],
  )
  const topZoom = useMemo(
    () => topOrthoZoom(stand.widthAxis, stand.depthAxis),
    [stand.widthAxis, stand.depthAxis],
  )

  return (
    <>
      {/* Hall sombre — décor visible puis fog */}
      <color attach="background" args={['#0e1218']} />
      <fog attach="fog" args={['#0e1218', 2200, 7200]} />

      <SoftShadows size={18} samples={10} focus={0.35} />

      <StudioEnvironment />

      {/* Fill hall bas : le volume vient des spots + HDRI, pas d’un bain plat */}
      <ambientLight intensity={0.055} color="#8a96a8" />
      <hemisphereLight args={['#6a7688', '#12161c', 0.16]} />
      <directionalLight
        position={[380, 920, 280]}
        intensity={0.4}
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

      <StandModel />
      {/* Suspense dédié : un GLB meuble ne doit pas blank toute la scène */}
      <Suspense fallback={null}>
        <StandFurniture />
      </Suspense>
      <StandLighting />
      <StandUserLights />
      <Superstructure />
      <ScaleHuman />
      <CameraBridge />

      <ContactShadows
        key={shadowKey}
        frames={Infinity}
        position={[0, 0.12, 0]}
        opacity={0.48}
        scale={shadowScale}
        blur={2.4}
        far={540}
        resolution={512}
        color="#0a0c10"
      />

      {/* AO contact + bloom LED discret + SMAA */}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO
          quality="medium"
          aoRadius={32}
          intensity={1.55}
          distanceFalloff={0.85}
          halfRes
        />
        <Bloom
          luminanceThreshold={0.94}
          luminanceSmoothing={0.45}
          intensity={0.08}
          mipmapBlur
        />
        <SMAA />
      </EffectComposer>

      <CameraRig
        targetY={targetY}
        aislePos={aislePos}
        facePos={facePos}
        cornerPos={cornerPos}
        isoPos={isoPos}
        topPos={topPos}
        isoZoom={isoZoom}
        topZoom={topZoom}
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
          near: 0.5,
          far: 12000,
        }}
        gl={{
          antialias: false,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 0.92,
          outputColorSpace: SRGBColorSpace,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
          localClippingEnabled: true,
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
