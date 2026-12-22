import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, Text } from '@react-three/drei'
import { useLayoutEffect } from 'react'
import type { OrthographicCamera as OrthoCam } from 'three'
import { getCatalogFurniture } from '@/catalog/furniture'
import type {
  IslandFurniture,
  IslandSceneModel,
  IslandWall,
} from '@/lib/planBooklet/islandLayout'
import { BfFurnitureMesh } from './BfFurnitureMeshes'

const FONT = '/fonts/fascia.ttf'
const WOOD = '#c4a574'
const FLOOR = '#c8ccd2'

const CATALOG_BY_KIND: Partial<Record<IslandFurniture['kind'], string>> = {
  'table-round': 'table-round-80',
  'table-snack': 'table-high-60',
  chair: 'chair-white',
  stool: 'stool-high',
  bin: 'waste-bin',
  storage: 'storage-100',
  pod: 'podium-50',
  counter: 'counter-vitrine-led',
}

function WoodWall({
  wall,
  height,
}: {
  wall: IslandWall
  height: number
}) {
  return (
    <mesh
      position={[wall.x + wall.width / 2, height / 2, wall.z + wall.depth / 2]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[wall.width, height, wall.depth]} />
      <meshStandardMaterial color={WOOD} roughness={0.82} metalness={0} />
    </mesh>
  )
}

function SimpleBlock({
  item,
  color,
  height,
}: {
  item: IslandFurniture
  color: string
  height: number
}) {
  return (
    <mesh
      position={[item.x, height / 2, item.z]}
      rotation={[0, item.rotation, 0]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[item.width, height, item.depth]} />
      <meshStandardMaterial color={color} roughness={0.7} metalness={0.04} />
    </mesh>
  )
}

function FurnitureItem({ item }: { item: IslandFurniture }) {
  if (item.kind === 'fridge') {
    return <SimpleBlock item={item} color="#eef1f4" height={160} />
  }
  if (item.kind === 'storage' || item.kind === 'pod') {
    return (
      <SimpleBlock
        item={item}
        color={item.kind === 'storage' ? '#d5e4f2' : '#f3f0ea'}
        height={item.kind === 'storage' ? 75 : 100}
      />
    )
  }
  if (item.kind === 'screen') {
    return <SimpleBlock item={item} color="#3c4043" height={110} />
  }
  if (item.kind === 'db') {
    return <SimpleBlock item={item} color="#dadce0" height={90} />
  }

  const catalogId = CATALOG_BY_KIND[item.kind]
  const cat = catalogId ? getCatalogFurniture(catalogId) : undefined
  if (!cat) return null
  const width = item.kind === 'table-round' ? 80 : item.width
  const depth = item.kind === 'table-round' ? 80 : item.depth
  return (
    <group position={[item.x, 0, item.z]} rotation={[0, item.rotation, 0]}>
      <BfFurnitureMesh
        cat={cat}
        width={width}
        depth={depth}
        height={cat.height}
        finish={cat.finish}
      />
    </group>
  )
}

function IslandModel({ model }: { model: IslandSceneModel }) {
  const cx = model.islandWidth / 2
  const cz = model.islandDepth / 2
  const height = model.wallHeight ?? 0

  return (
    <group position={[-cx, 0, -cz]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, 0, cz]}
        receiveShadow
      >
        <planeGeometry args={[model.islandWidth + 180, model.islandDepth + 180]} />
        <meshStandardMaterial color="#b7bcc4" roughness={0.97} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.2, cz]} receiveShadow>
        <planeGeometry args={[model.islandWidth, model.islandDepth]} />
        <meshStandardMaterial color={FLOOR} roughness={0.94} metalness={0} />
      </mesh>
      {height > 0
        ? model.walls.map((wall, index) => (
            <WoodWall key={`wall-${index}`} wall={wall} height={height} />
          ))
        : null}
      {model.furniture.map((item, index) => (
        <FurnitureItem key={`furn-${index}`} item={item} />
      ))}
      {model.labels.map((label) => (
        <Text
          key={label.name}
          position={[label.x, (height || 8) + 18, label.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={22}
          color={label.isIdena ? '#0b57d0' : '#3c4043'}
          anchorX="center"
          anchorY="middle"
          font={FONT}
          maxWidth={220}
          outlineWidth={1.1}
          outlineColor="#f8f9fa"
        >
          {label.name}
        </Text>
      ))}
    </group>
  )
}

function TopCamera({
  islandWidth,
  islandDepth,
}: {
  islandWidth: number
  islandDepth: number
}) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)

  useLayoutEffect(() => {
    const cam = camera as OrthoCam
    const pad = 90
    const zoom = Math.min(
      size.width / (islandWidth + pad * 2),
      size.height / (islandDepth + pad * 2),
    )
    cam.zoom = zoom
    cam.position.set(0, 2400, 0)
    cam.up.set(0, 0, -1)
    cam.lookAt(0, 0, 0)
    cam.near = 10
    cam.far = 8000
    cam.updateProjectionMatrix()
  }, [camera, islandDepth, islandWidth, size.height, size.width])

  return null
}

/** Vue 3D de l’îlot seulement — pas le hall. Unité : 1 = 1 cm. */
export function IslandScene({ model }: { model: IslandSceneModel }) {
  const span = Math.max(model.islandWidth, model.islandDepth, 400)

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%', background: '#f8f9fa' }}
    >
      <OrthographicCamera
        makeDefault
        position={[0, 2400, 0]}
        up={[0, 0, -1]}
        near={10}
        far={8000}
      />
      <TopCamera islandWidth={model.islandWidth} islandDepth={model.islandDepth} />
      <color attach="background" args={['#f8f9fa']} />
      <ambientLight intensity={0.82} />
      <directionalLight
        castShadow
        position={[span * 0.2, span * 1.2, span * 0.1]}
        intensity={0.95}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <IslandModel model={model} />
      <OrbitControls
        makeDefault
        enableDamping
        enableRotate
        target={[0, 0, 0]}
        minZoom={0.15}
        maxZoom={8}
      />
    </Canvas>
  )
}
