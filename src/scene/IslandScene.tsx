import { Canvas } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import { useMemo } from 'react'
import type { IslandSceneModel, PlacedBooth } from '@/lib/planBooklet/islandLayout'

const FONT = '/fonts/fascia.ttf'

function BoothVolume({
  booth,
  islandDepth,
  wallHeight,
  wallThickness,
}: {
  booth: PlacedBooth
  islandDepth: number
  wallHeight: number | null
  wallThickness: number | null
}) {
  const x = booth.x + booth.width / 2
  const z = islandDepth - (booth.z + booth.depth / 2)
  const floor = booth.isIdena ? '#d2e3fc' : '#e8eaed'
  const wall = booth.isIdena ? '#c4a574' : '#d7c4a3'
  const t = wallThickness ?? 0
  const h = wallHeight ?? 0
  const open = new Set(booth.openSides)

  return (
    <group position={[x, 0, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]} receiveShadow>
        <planeGeometry args={[booth.width, booth.depth]} />
        <meshStandardMaterial color={floor} roughness={0.92} metalness={0} />
      </mesh>
      {h > 0 && t > 0 ? (
        <>
          {!open.has('gauche') ? (
            <mesh position={[-booth.width / 2 + t / 2, h / 2, 0]} castShadow>
              <boxGeometry args={[t, h, booth.depth]} />
              <meshStandardMaterial color={wall} roughness={0.78} metalness={0} />
            </mesh>
          ) : null}
          {!open.has('droite') ? (
            <mesh position={[booth.width / 2 - t / 2, h / 2, 0]} castShadow>
              <boxGeometry args={[t, h, booth.depth]} />
              <meshStandardMaterial color={wall} roughness={0.78} metalness={0} />
            </mesh>
          ) : null}
          {!open.has('haut') ? (
            <mesh position={[0, h / 2, -booth.depth / 2 + t / 2]} castShadow>
              <boxGeometry args={[booth.width, h, t]} />
              <meshStandardMaterial color={wall} roughness={0.78} metalness={0} />
            </mesh>
          ) : null}
          {!open.has('bas') ? (
            <mesh position={[0, h / 2, booth.depth / 2 - t / 2]} castShadow>
              <boxGeometry args={[booth.width, h, t]} />
              <meshStandardMaterial color={wall} roughness={0.78} metalness={0} />
            </mesh>
          ) : null}
        </>
      ) : null}
      <Text
        position={[0, (h || 8) + 28, 0]}
        fontSize={Math.min(36, Math.max(20, booth.width / 10))}
        color={booth.isIdena ? '#0b57d0' : '#3c4043'}
        anchorX="center"
        anchorY="middle"
        font={FONT}
        maxWidth={Math.max(booth.width * 1.4, 180)}
        outlineWidth={1.2}
        outlineColor="#f8f9fa"
      >
        {booth.name}
      </Text>
    </group>
  )
}

function IslandModel({ model }: { model: IslandSceneModel }) {
  const cx = model.islandWidth / 2
  const cz = model.islandDepth / 2
  return (
    <group position={[-cx, 0, -cz]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, 0, cz]}
        receiveShadow
      >
        <planeGeometry args={[model.islandWidth + 160, model.islandDepth + 160]} />
        <meshStandardMaterial color="#d5d8de" roughness={0.96} metalness={0} />
      </mesh>
      {/* Emprise d’îlot lue : le vide du milieu n’invente pas les stands sans cotes. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.15, cz]} receiveShadow>
        <planeGeometry args={[model.islandWidth, model.islandDepth]} />
        <meshStandardMaterial color="#eceef1" roughness={0.94} metalness={0} />
      </mesh>
      {model.booths.map((booth) => (
        <BoothVolume
          key={booth.id}
          booth={booth}
          islandDepth={model.islandDepth}
          wallHeight={model.wallHeight}
          wallThickness={model.wallThickness}
        />
      ))}
    </group>
  )
}

/** Vue 3D de l’îlot seulement — pas le hall. Unité : 1 = 1 cm. */
export function IslandScene({ model }: { model: IslandSceneModel }) {
  const span = Math.max(model.islandWidth, model.islandDepth, 400)
  const cam = useMemo(
    () => [span * 0.85, span * 0.72, span * 0.95] as [number, number, number],
    [span],
  )

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: cam, fov: 38, near: 10, far: span * 12 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%', background: '#f8f9fa' }}
    >
      <color attach="background" args={['#f8f9fa']} />
      <ambientLight intensity={0.72} />
      <directionalLight
        castShadow
        position={[span * 0.4, span * 0.9, span * 0.3]}
        intensity={1.15}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <IslandModel model={model} />
      <OrbitControls
        makeDefault
        enableDamping
        target={[0, 80, 0]}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={span * 0.35}
        maxDistance={span * 3.2}
      />
    </Canvas>
  )
}
