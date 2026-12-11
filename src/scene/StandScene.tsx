import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense } from 'react'
import { useEditorStore } from '@/store/editorStore'
import { Ground } from './Ground'
import { SceneGrid } from './Grid'

function SceneContents() {
  const showGrid = useEditorStore((s) => s.showGrid)
  const showAxes = useEditorStore((s) => s.showAxes)

  return (
    <>
      <color attach="background" args={['#0c0e12']} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[400, 600, 300]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <hemisphereLight args={['#4a5568', '#1a1f28', 0.35]} />

      <Ground />
      {showGrid ? <SceneGrid /> : null}
      {showAxes ? <axesHelper args={[150]} /> : null}

      {/* Marqueur d'origine temporaire (étape 1) */}
      <mesh position={[0, 5, 0]}>
        <boxGeometry args={[10, 10, 10]} />
        <meshStandardMaterial color="#3d7eff" />
      </mesh>

      <OrbitControls
        makeDefault
        target={[0, 80, 0]}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={50}
        maxDistance={2500}
      />
    </>
  )
}

export function StandScene() {
  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        camera={{
          // Position en cm : vue 3/4 au-dessus du sol
          position: [350, 250, 350],
          fov: 45,
          near: 1,
          far: 10000,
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
