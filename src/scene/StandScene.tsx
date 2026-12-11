import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense } from 'react'
import { useEditorStore } from '@/store/editorStore'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'
import { StandModel } from './StandModel'

function SceneContents() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)
  const stand = useEditorStore((s) => s.stand)
  const targetY = Math.max(60, ...stand.walls.map((w) => w.height * 0.35), 60)

  return (
    <>
      <color attach="background" args={['#e8e2d8']} />
      <fog attach="fog" args={['#e8e2d8', 2000, 4800]} />
      <ambientLight intensity={0.8} />
      <directionalLight
        position={[480, 760, 360]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={3000}
        shadow-camera-left={-900}
        shadow-camera-right={900}
        shadow-camera-top={900}
        shadow-camera-bottom={-900}
      />
      <hemisphereLight args={['#f7f2ea', '#d2c8ba', 0.5]} />

      <Ground />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[120]} /> : null}

      <StandModel />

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
  const camDist = Math.max(stand.widthAxis, stand.depthAxis) * 0.95 + 220

  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        camera={{
          position: [camDist, camDist * 0.62, camDist],
          fov: 42,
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
