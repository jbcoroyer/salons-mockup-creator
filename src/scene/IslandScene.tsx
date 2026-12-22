import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Text } from '@react-three/drei'
import { useLayoutEffect } from 'react'
import type { PerspectiveCamera as PerspCam } from 'three'
import type {
  IslandArc,
  IslandFurniture,
  IslandLabel,
  IslandSceneModel,
  IslandWall,
} from '@/lib/planBooklet/islandLayout'

const FONT = '/fonts/fascia.ttf'
const WOOD = '#6a4e34'
const FLOOR = '#f4f5f6'
const SEAT = '#d9dde2'

function WoodMaterial() {
  return <meshStandardMaterial color={WOOD} roughness={0.86} metalness={0} />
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
      position={[
        wall.x + wall.width / 2,
        height / 2,
        wall.z + wall.depth / 2,
      ]}
      castShadow={false}
      receiveShadow
    >
      <boxGeometry args={[wall.width, height, wall.depth]} />
      <WoodMaterial />
    </mesh>
  )
}

function WallCap({ wall, height }: { wall: IslandWall; height: number }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[
        wall.x + wall.width / 2,
        height + 0.6,
        wall.z + wall.depth / 2,
      ]}
    >
      <planeGeometry args={[wall.width, wall.depth]} />
      <meshBasicMaterial color="#d2b48c" toneMapped={false} />
    </mesh>
  )
}

function ArcWall({ arc, height }: { arc: IslandArc; height: number }) {
  const steps = 16
  let delta = arc.end - arc.start
  while (delta <= -Math.PI) delta += Math.PI * 2
  while (delta > Math.PI) delta -= Math.PI * 2
  const segments = Array.from({ length: steps }, (_, index) => {
    const t0 = index / steps
    const t1 = (index + 1) / steps
    const a0 = arc.start + delta * t0
    const a1 = arc.start + delta * t1
    const x0 = arc.x + Math.cos(a0) * arc.radius
    const z0 = arc.z + Math.sin(a0) * arc.radius
    const x1 = arc.x + Math.cos(a1) * arc.radius
    const z1 = arc.z + Math.sin(a1) * arc.radius
    const length = Math.hypot(x1 - x0, z1 - z0)
    return {
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      length,
      rotation: Math.atan2(x1 - x0, z1 - z0),
    }
  })
  return (
    <>
      {segments.map((segment, index) => (
        <mesh
          key={`arc-wall-${index}`}
          position={[segment.x, height / 2, segment.z]}
          rotation={[0, segment.rotation, 0]}
          receiveShadow
        >
          <boxGeometry args={[8, height, segment.length + 1]} />
          <WoodMaterial />
        </mesh>
      ))}
    </>
  )
}

function RoundTable({ item, radius }: { item: IslandFurniture; radius: number }) {
  return (
    <group position={[item.x, 0, item.z]}>
      <mesh position={[0, 74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 3.5, 28]} />
        <meshStandardMaterial color="#eef1f4" roughness={0.62} metalness={0} />
      </mesh>
      <mesh position={[0, 75.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 3, radius, 28]} />
        <meshStandardMaterial color="#3f444a" roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[0, 36, 0]} castShadow>
        <cylinderGeometry args={[6, 8, 72, 12]} />
        <meshStandardMaterial color="#5c636a" roughness={0.6} metalness={0} />
      </mesh>
    </group>
  )
}

function SquareTable({ item }: { item: IslandFurniture }) {
  const w = Math.max(item.width, 64)
  const d = Math.max(item.depth, 64)
  return (
    <group position={[item.x, 0, item.z]}>
      <mesh position={[0, 74, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 4, d]} />
        <meshStandardMaterial color="#f7f7f8" roughness={0.7} metalness={0} />
      </mesh>
      <mesh position={[0, 76.4, 0]}>
        <boxGeometry args={[16, 1.2, 16]} />
        <meshStandardMaterial color="#5b7c99" roughness={0.8} metalness={0} />
      </mesh>
      {(
        [
          [-w / 2 + 6, -d / 2 + 6],
          [w / 2 - 6, -d / 2 + 6],
          [-w / 2 + 6, d / 2 - 6],
          [w / 2 - 6, d / 2 - 6],
        ] as const
      ).map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 36, z]} castShadow>
          <boxGeometry args={[6, 72, 6]} />
          <meshStandardMaterial color="#5c636a" roughness={0.6} metalness={0} />
        </mesh>
      ))}
    </group>
  )
}

function Chair({ item }: { item: IslandFurniture }) {
  return (
    <group position={[item.x, 0, item.z]} rotation={[0, item.rotation, 0]}>
      <mesh position={[0, 44, 0]} castShadow receiveShadow>
        <boxGeometry args={[46, 5, 44]} />
        <meshStandardMaterial color="#6d737a" roughness={0.75} metalness={0} />
      </mesh>
      <mesh position={[0, 68, -18]} castShadow>
        <boxGeometry args={[46, 46, 5]} />
        <meshStandardMaterial color="#4e545b" roughness={0.75} metalness={0} />
      </mesh>
      {(
        [
          [-16, -14],
          [16, -14],
          [-16, 14],
          [16, 14],
        ] as const
      ).map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 21, z]} castShadow>
          <boxGeometry args={[6, 42, 6]} />
          <meshStandardMaterial color="#3f454c" roughness={0.7} metalness={0} />
        </mesh>
      ))}
    </group>
  )
}

function Stool({ item }: { item: IslandFurniture }) {
  return (
    <group position={[item.x, 0, item.z]}>
      <mesh position={[0, 68, 0]} castShadow>
        <cylinderGeometry args={[16, 16, 5, 18]} />
        <meshStandardMaterial color={SEAT} roughness={0.75} metalness={0} />
      </mesh>
      <mesh position={[0, 34, 0]} castShadow>
        <cylinderGeometry args={[4.5, 5.5, 66, 10]} />
        <meshStandardMaterial color="#3f454c" roughness={0.7} metalness={0} />
      </mesh>
    </group>
  )
}

function Counter({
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
      castShadow
      receiveShadow
    >
      <boxGeometry args={[item.width, height, item.depth]} />
      <meshStandardMaterial color={color} roughness={0.72} metalness={0} />
    </mesh>
  )
}

function FurnitureMesh({ item }: { item: IslandFurniture }) {
  if (item.kind === 'table-round') return <RoundTable item={item} radius={40} />
  if (item.kind === 'table-snack') {
    return <RoundTable item={item} radius={Math.max(22, item.width / 2)} />
  }
  if (item.kind === 'chair') return <Chair item={item} />
  if (item.kind === 'stool') return <Stool item={item} />
  if (item.kind === 'pod') return <SquareTable item={item} />
  if (item.kind === 'storage') {
    return <Counter item={{ ...item, width: Math.max(item.width, 58), depth: Math.max(item.depth, 72) }} color="#efe7dc" height={92} />
  }
  if (item.kind === 'counter') {
    const panel = item.depth > item.width * 1.3
    const mark = item.width > item.depth * 1.6
    if (panel) {
      return (
        <Counter
          item={{ ...item, width: Math.min(item.width, 12) }}
          color="#e39a3c"
          height={210}
        />
      )
    }
    return (
      <Counter
        item={item}
        color={mark ? '#e39a3c' : '#c4a574'}
        height={mark ? 8 : 108}
      />
    )
  }
  if (item.kind === 'fridge') {
    return (
      <Counter
        item={{
          ...item,
          width: Math.max(item.width, 42),
          depth: Math.max(item.depth, 36),
        }}
        color="#e8eef4"
        height={150}
      />
    )
  }
  if (item.kind === 'screen') {
    return (
      <Counter
        item={{
          ...item,
          width: Math.max(item.width, 36),
          depth: Math.max(item.depth, 8),
        }}
        color="#3c4043"
        height={70}
      />
    )
  }
  return <Counter item={item} color="#dadce0" height={40} />
}

function IslandBorder({
  width,
  depth,
}: {
  width: number
  depth: number
}) {
  const t = 3
  const edges = [
    { x: width / 2, z: 0, w: width, d: t },
    { x: width / 2, z: depth, w: width, d: t },
    { x: 0, z: depth / 2, w: t, d: depth },
    { x: width, z: depth / 2, w: t, d: depth },
  ]
  return (
    <>
      {edges.map((edge) => (
        <mesh
          key={`${edge.x}-${edge.z}`}
          position={[edge.x, 1.2, edge.z]}
          receiveShadow
        >
          <boxGeometry args={[edge.w, 2.4, edge.d]} />
          <meshStandardMaterial color="#8b9096" roughness={0.9} metalness={0} />
        </mesh>
      ))}
    </>
  )
}

type SignMount = {
  x: number
  y: number
  z: number
  width: number
  rotationY: number
}

function aisleRails(walls: IslandWall[]): IslandWall[] {
  return walls
    .filter((wall) => wall.depth > wall.width * 4 && wall.depth > 400)
    .sort((a, b) => a.x - b.x)
}

function standPartitions(
  walls: IslandWall[],
  left: boolean,
  rails: IslandWall[],
): IslandWall[] {
  const rail = left ? rails[0] : rails[1]
  if (!rail) return []
  return walls
    .filter((wall) => {
      if (wall.width <= wall.depth * 3) return false
      if (left) return Math.abs(wall.x + wall.width - rail.x) < 6
      return Math.abs(wall.x - (rail.x + rail.width)) < 6
    })
    .sort((a, b) => a.z - b.z)
}

function signWidth(name: string): number {
  return Math.min(168, Math.max(92, name.length * 11))
}

function frontPartition(
  label: IslandLabel,
  partitions: IslandWall[],
): IslandWall | null {
  return partitions.find((wall) => wall.z >= label.z - 40) ?? null
}

function wallMount(
  wall: IslandWall,
  left: boolean,
  y: number,
  width: number,
): SignMount {
  const fitted =
    wall.width >= width + 12 ? Math.min(width, wall.width - 12) : width
  const outer = left
    ? wall.x + fitted / 2 + 8
    : wall.x + wall.width - fitted / 2 - 8
  const minX = wall.x + fitted / 2 + 4
  const maxX = wall.x + wall.width - fitted / 2 - 4
  const x =
    fitted <= wall.width - 8
      ? Math.min(maxX, Math.max(minX, outer))
      : left
        ? wall.x + wall.width - fitted / 2 - 4
        : wall.x + fitted / 2 + 4
  return {
    x,
    y,
    z: wall.z + wall.depth + 1.8,
    width: fitted,
    rotationY: 0,
  }
}

/** Enseigne verticale sur le mur du stand, face caméra, au-dessus du mobilier. */
function signMount(
  label: IslandLabel,
  labels: IslandLabel[],
  walls: IslandWall[],
  islandWidth: number,
): SignMount {
  const left = label.x < islandWidth / 2
  const rails = aisleRails(walls)
  const partitions = standPartitions(walls, left, rails)
  const width = signWidth(label.name)
  const ahead = frontPartition(label, partitions)
  const behind = [...partitions]
    .reverse()
    .find((wall) => wall.z < label.z - 40)
  const wall = ahead ?? behind ?? null
  if (!wall) {
    return { x: label.x, y: 206, z: label.z, width, rotationY: 0 }
  }
  const mates = labels.filter((other) => {
    if (other.x < islandWidth / 2 !== left) return false
    const otherAhead = frontPartition(other, partitions)
    const otherBehind = [...partitions]
      .reverse()
      .find((item) => item.z < other.z - 40)
    const otherWall = otherAhead ?? otherBehind ?? null
    return (
      otherWall != null && otherWall.x === wall.x && otherWall.z === wall.z
    )
  })
  const ordered = [...mates].sort((a, b) => a.z - b.z)
  const index = Math.max(
    0,
    ordered.findIndex((item) => item.name === label.name),
  )
  const backStand = ahead == null
  const y =
    ordered.length > 1
      ? index === 0
        ? 216
        : 172
      : backStand
        ? 188
        : 200
  // MG2MIX : la cloison de Business France masque le bas du mur.
  const raised = wall.z < 520 && left ? 228 : y
  return wallMount(wall, left, raised, width)
}

function StandSign({
  label,
  labels,
  walls,
  islandWidth,
}: {
  label: IslandLabel
  labels: IslandLabel[]
  walls: IslandWall[]
  islandWidth: number
}) {
  const mount = signMount(label, labels, walls, islandWidth)
  return (
    <group
      position={[mount.x, mount.y, mount.z]}
      rotation={[0, mount.rotationY, 0]}
    >
      <mesh>
        <boxGeometry args={[mount.width, 26, 2.2]} />
        <meshStandardMaterial color="#f7f4ef" roughness={0.7} metalness={0} />
      </mesh>
      <Text
        position={[0, 0, 1.4]}
        fontSize={label.name.length > 14 ? 11 : 13}
        color={label.isIdena ? '#0b57d0' : '#202124'}
        anchorX="center"
        anchorY="middle"
        font={FONT}
        maxWidth={mount.width - 10}
      >
        {label.name}
      </Text>
    </group>
  )
}

function IslandModel({ model }: { model: IslandSceneModel }) {
  const cx = model.islandWidth / 2
  const cz = model.islandDepth / 2
  const height = model.wallHeight ?? 250

  return (
    <group position={[-cx, 0, -cz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, cz]} receiveShadow>
        <planeGeometry args={[model.islandWidth + 520, model.islandDepth + 280]} />
        <meshStandardMaterial color="#ffffff" roughness={0.96} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.3, cz]} receiveShadow>
        <planeGeometry args={[model.islandWidth, model.islandDepth]} />
        <meshStandardMaterial color={FLOOR} roughness={0.94} metalness={0} />
      </mesh>
      <IslandBorder width={model.islandWidth} depth={model.islandDepth} />
      {model.walls.map((wall, index) => (
        <WoodWall key={`wall-${index}`} wall={wall} height={height} />
      ))}
      {model.walls.map((wall, index) => (
        <WallCap key={`wall-cap-${index}`} wall={wall} height={height} />
      ))}
      {(model.arcs ?? []).map((arc, index) => (
        <ArcWall key={`arc-${index}`} arc={arc} height={height} />
      ))}
      {model.furniture.map((item, index) => (
        <FurnitureMesh key={`furn-${index}`} item={item} />
      ))}
      {model.labels.map((label) => (
        <StandSign
          key={label.name}
          label={label}
          labels={model.labels}
          walls={model.walls}
          islandWidth={model.islandWidth}
        />
      ))}
    </group>
  )
}

function PerspectiveRig({
  islandWidth,
  islandDepth,
}: {
  islandWidth: number
  islandDepth: number
}) {
  const camera = useThree((state) => state.camera)

  useLayoutEffect(() => {
    const cam = camera as PerspCam
    cam.fov = 32
    cam.position.set(-islandWidth * 0.575, 1620, islandDepth * 1.305)
    cam.near = 20
    cam.far = 30000
    cam.lookAt(0, 80, 0)
    cam.updateProjectionMatrix()
  }, [camera, islandDepth, islandWidth])

  return null
}

/** Vue 3D en perspective de l’îlot seulement — pas le hall. Unité : 1 = 1 cm. */
export function IslandScene({ model }: { model: IslandSceneModel }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%', background: '#ffffff' }}
    >
      <PerspectiveCamera
        makeDefault
        position={[180, 2700, 1750]}
        fov={32}
        near={20}
        far={16000}
      />
      <PerspectiveRig islandWidth={model.islandWidth} islandDepth={model.islandDepth} />
      <color attach="background" args={['#ffffff']} />
      <hemisphereLight args={['#ffffff', '#d5d8dc', 0.85]} />
      <ambientLight intensity={0.45} />
      <directionalLight
        castShadow
        position={[600, 1800, 900]}
        intensity={1.05}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={100}
        shadow-camera-far={5000}
        shadow-camera-left={-1400}
        shadow-camera-right={1400}
        shadow-camera-top={1600}
        shadow-camera-bottom={-1600}
      />
      <IslandModel model={model} />
      <OrbitControls
        makeDefault
        enableDamping
        enableRotate
        target={[0, 80, 0]}
        minDistance={900}
        maxDistance={40000}
        maxPolarAngle={Math.PI / 2.05}
      />
    </Canvas>
  )
}
