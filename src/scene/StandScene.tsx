import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { useEditorStore } from '@/store/editorStore'
import type { OpenCorner } from '@/lib/standGeometry'
import { CameraBridge } from './CameraBridge'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'
import { StandModel } from './StandModel'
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

  return (
    <>
      <color attach="background" args={['#e8e2d8']} />
      <fog attach="fog" args={['#e8e2d8', 2200, 5000]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[520, 820, 380]}
        intensity={0.85}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={3000}
        shadow-camera-left={-1000}
        shadow-camera-right={1000}
        shadow-camera-top={1000}
        shadow-camera-bottom={-1000}
      />
      <hemisphereLight args={['#f7f2ea', '#cfc4b4', 0.55]} />

      <Ground />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[120]} /> : null}

      <StandModel />
      <Superstructure />
      <CameraBridge />

      <ContactShadows
        position={[0, 0.15, 0]}
        opacity={0.35}
        scale={Math.max(stand.widthAxis, stand.depthAxis) * 2.2}
        blur={2.4}
        far={600}
        color="#6a5e50"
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
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
    </div>
  )
}
