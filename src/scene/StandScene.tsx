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
  const targetY = Math.max(80, ...stand.walls.map((w) => w.height * 0.4))

  return (
    <>
      <color attach="background" args={['#e8e2d8']} />
      <fog attach="fog" args={['#e8e2d8', 1800, 4500]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[500, 800, 400]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={3000}
        shadow-camera-left={-800}
        shadow-camera-right={800}
        shadow-camera-top={800}
        shadow-camera-bottom={-800}
      />
      <hemisphereLight args={['#f5f0e8', '#cfc6b8', 0.45]} />

      <Ground />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[150]} /> : null}

      <StandModel />

      <OrbitControls
        makeDefault
        target={[0, targetY, 0]}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={80}
        maxDistance={3000}
      />
    </>
  )
}

export function StandScene() {
  const stand = useEditorStore((s) => s.stand)
  const camDist = Math.max(stand.widthAxis, stand.depthAxis) * 0.9 + 200

  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        camera={{
          position: [camDist, camDist * 0.65, camDist],
          fov: 45,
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
