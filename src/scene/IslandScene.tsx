import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, Text } from '@react-three/drei'
import { useLayoutEffect } from 'react'
import type { OrthographicCamera as OrthoCam } from 'three'
import type {
  IslandArc,
  IslandFurniture,
  IslandSceneModel,
  IslandWall,
} from '@/lib/planBooklet/islandLayout'

const FONT = '/fonts/fascia.ttf'
const WOOD = '#6f5438'
const FLOOR = '#ffffff'
const INK = '#2f3338'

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
      <meshStandardMaterial color={WOOD} roughness={0.86} metalness={0} />
    </mesh>
  )
}

function FlatDisc({
  x,
  z,
  radius,
  fill,
  ring,
}: {
  x: number
  z: number
  radius: number
  fill: string
  ring: string
}) {
  return (
    <group position={[x, 3, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 36]} />
        <meshBasicMaterial color={fill} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
        <ringGeometry args={[Math.max(2, radius - 3.2), radius, 36]} />
        <meshBasicMaterial color={ring} />
      </mesh>
    </group>
  )
}

function RectOutline({
  width,
  depth,
  color,
}: {
  width: number
  depth: number
  color: string
}) {
  const t = 2.4
  const bars = [
    { x: 0, z: -depth / 2, w: width, d: t },
    { x: 0, z: depth / 2, w: width, d: t },
    { x: -width / 2, z: 0, w: t, d: depth },
    { x: width / 2, z: 0, w: t, d: depth },
  ]
  return (
    <>
      {bars.map((bar) => (
        <mesh
          key={`${bar.x}-${bar.z}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[bar.x, 0.35, bar.z]}
        >
          <planeGeometry args={[bar.w, bar.d]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

function FlatRect({
  item,
  fill,
  edge,
  y = 3,
}: {
  item: Pick<IslandFurniture, 'x' | 'z' | 'width' | 'depth' | 'rotation'>
  fill: string
  edge: string
  y?: number
}) {
  return (
    <group position={[item.x, y, item.z]} rotation={[0, item.rotation, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[item.width, item.depth]} />
        <meshBasicMaterial color={fill} toneMapped={false} />
      </mesh>
      <RectOutline width={item.width} depth={item.depth} color={edge} />
    </group>
  )
}

function ChairGlyph({ item }: { item: IslandFurniture }) {
  return (
    <group position={[item.x, 3.2, item.z]} rotation={[0, item.rotation, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 26]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, -16]}>
        <planeGeometry args={[30, 7]} />
        <meshBasicMaterial color={INK} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <ringGeometry args={[12, 15, 20]} />
        <meshBasicMaterial color={INK} />
      </mesh>
    </group>
  )
}

function StorageGlyph({ item }: { item: IslandFurniture }) {
  const w = Math.max(item.width, 58)
  const d = Math.max(item.depth, 72)
  return (
    <group position={[item.x, 3, item.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <RectOutline width={w} depth={d} color={INK} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.45, -d * 0.28]}>
        <planeGeometry args={[w * 0.72, d * 0.32]} />
        <meshBasicMaterial color="#9ec4e0" toneMapped={false} />
      </mesh>
    </group>
  )
}

function SquareTableGlyph({ item }: { item: IslandFurniture }) {
  const w = Math.max(item.width, 64)
  const d = Math.max(item.depth, 64)
  return (
    <group position={[item.x, 3, item.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <RectOutline width={w} depth={d} color={INK} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.45, 0]}>
        <planeGeometry args={[16, 16]} />
        <meshBasicMaterial color="#5b7c99" toneMapped={false} />
      </mesh>
    </group>
  )
}

function PlanArc({ arc }: { arc: IslandArc }) {
  const steps = 28
  let delta = arc.end - arc.start
  while (delta <= -Math.PI) delta += Math.PI * 2
  while (delta > Math.PI) delta -= Math.PI * 2
  const marks = Array.from({ length: steps }, (_, index) => {
    const t = index / (steps - 1)
    const angle = arc.start + delta * t
    return {
      x: arc.x + Math.cos(angle) * arc.radius,
      z: arc.z + Math.sin(angle) * arc.radius,
    }
  })
  return (
    <>
      {marks.map((mark, index) => (
        <mesh
          key={`arc-${index}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[mark.x, 4.2, mark.z]}
        >
          <planeGeometry args={[5.5, 5.5]} />
          <meshBasicMaterial color="#3a3a3a" toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

function FurnitureGlyph({ item }: { item: IslandFurniture }) {
  if (item.kind === 'table-round') {
    return <FlatDisc x={item.x} z={item.z} radius={40} fill="#ffffff" ring={INK} />
  }
  if (item.kind === 'table-snack') {
    return (
      <FlatDisc
        x={item.x}
        z={item.z}
        radius={Math.max(22, item.width / 2)}
        fill="#ffffff"
        ring={INK}
      />
    )
  }
  if (item.kind === 'chair') return <ChairGlyph item={item} />
  if (item.kind === 'stool') {
    return (
      <FlatDisc
        x={item.x}
        z={item.z}
        radius={16}
        fill="#ffffff"
        ring="#5f6368"
      />
    )
  }
  if (item.kind === 'bin') {
    return (
      <FlatDisc x={item.x} z={item.z} radius={12} fill="#eef1f4" ring="#80868b" />
    )
  }
  if (item.kind === 'storage') return <StorageGlyph item={item} />
  if (item.kind === 'pod') return <SquareTableGlyph item={item} />
  if (item.kind === 'counter') {
    const orange = item.depth > item.width * 1.3 || item.width > item.depth * 1.6
    return (
      <FlatRect
        item={{ ...item, rotation: 0 }}
        fill={orange ? '#e39a3c' : '#f4c27a'}
        edge="#8a5a22"
      />
    )
  }
  if (item.kind === 'screen') {
    return (
      <FlatRect
        item={{
          ...item,
          width: Math.max(item.width, 36),
          depth: Math.max(item.depth, 16),
          rotation: 0,
        }}
        fill="#3c4043"
        edge="#202124"
      />
    )
  }
  if (item.kind === 'fridge') {
    return (
      <FlatRect
        item={{
          ...item,
          width: Math.max(item.width, 42),
          depth: Math.max(item.depth, 36),
          rotation: 0,
        }}
        fill="#e8eef4"
        edge={INK}
      />
    )
  }
  return (
    <FlatRect
      item={{
        ...item,
        width: Math.max(item.width, 22),
        depth: Math.max(item.depth, 22),
        rotation: 0,
      }}
      fill="#dadce0"
      edge={INK}
    />
  )
}

function IslandBorder({
  width,
  depth,
}: {
  width: number
  depth: number
}) {
  const t = 4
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
          rotation={[-Math.PI / 2, 0, 0]}
          position={[edge.x, 1.2, edge.z]}
        >
          <planeGeometry args={[edge.w, edge.d]} />
          <meshBasicMaterial color="#5f6368" />
        </mesh>
      ))}
    </>
  )
}

function IslandModel({ model }: { model: IslandSceneModel }) {
  const cx = model.islandWidth / 2
  const cz = model.islandDepth / 2
  const height = model.wallHeight ?? 0

  return (
    <group position={[-cx, 0, -cz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, cz]} receiveShadow>
        <planeGeometry args={[model.islandWidth + 420, model.islandDepth + 220]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.2, cz]}>
        <planeGeometry args={[model.islandWidth, model.islandDepth]} />
        <meshBasicMaterial color={FLOOR} toneMapped={false} />
      </mesh>
      <IslandBorder width={model.islandWidth} depth={model.islandDepth} />
      {height > 0
        ? model.walls.map((wall, index) => (
            <WoodWall key={`wall-${index}`} wall={wall} height={height} />
          ))
        : null}
      {height > 0
        ? model.walls.map((wall, index) => (
            <mesh
              key={`wall-top-${index}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[
                wall.x + wall.width / 2,
                height + 1,
                wall.z + wall.depth / 2,
              ]}
            >
              <planeGeometry
                args={[
                  wall.width < wall.depth
                    ? Math.max(wall.width, 10)
                    : wall.width < 170
                      ? wall.width
                      : Math.max(wall.width, 16),
                  wall.depth < wall.width
                    ? wall.width < 170
                      ? Math.max(wall.depth, 5)
                      : Math.max(wall.depth, 16)
                    : Math.max(wall.depth, 10),
                ]}
              />
              <meshBasicMaterial color="#1c1c1c" toneMapped={false} />
            </mesh>
          ))
        : null}
      {(model.arcs ?? []).map((arc, index) => (
        <PlanArc key={`arc-${index}`} arc={arc} />
      ))}
      {model.furniture.map((item, index) => (
        <FurnitureGlyph key={`furn-${index}`} item={item} />
      ))}
      {model.labels.map((label) => {
        const onLeft = label.x < model.islandWidth / 2
        return (
          <Text
            key={label.name}
            position={[label.x, 8, label.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={24}
            color={label.isIdena ? '#0b57d0' : '#202124'}
            anchorX={onLeft ? 'right' : 'left'}
            anchorY="middle"
            font={FONT}
            maxWidth={190}
          >
            {label.name}
          </Text>
        )
      })}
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
    const padX = 260
    const padZ = 70
    const zoom = Math.min(
      size.width / (islandWidth + padX * 2),
      size.height / (islandDepth + padZ * 2),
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
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%', background: '#ffffff' }}
    >
      <OrthographicCamera
        makeDefault
        position={[0, 2400, 0]}
        up={[0, 0, -1]}
        near={10}
        far={8000}
      />
      <TopCamera islandWidth={model.islandWidth} islandDepth={model.islandDepth} />
      <color attach="background" args={['#ffffff']} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[400, 1800, 200]} intensity={0.55} />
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
