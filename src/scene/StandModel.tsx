import { getShowPreset, type WallMaterial } from '@/presets'
import {
  closedCornerXZ,
  defaultCarpetColor,
} from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'
import { Carpet } from './Carpet'
import { WallMesh } from './WallMesh'
import { useWallPbrMaps } from './pbrTextures'

function CornerPost({
  x,
  z,
  height,
  thickness,
  material,
}: {
  x: number
  z: number
  height: number
  thickness: number
  material: WallMaterial | undefined
}) {
  const maps = useWallPbrMaps(thickness, height, material)
  const wood = material === 'lightWood'
  return (
    <mesh position={[x, height / 2, z]} castShadow receiveShadow>
      <boxGeometry args={[thickness, height, thickness]} />
      <meshStandardMaterial
        map={maps.map}
        roughnessMap={maps.roughnessMap}
        normalMap={maps.normalMap}
        normalScale={maps.normalScale}
        color={wood ? '#bdb8ae' : '#eef0f2'}
        roughness={wood ? 0.74 : 0.62}
        metalness={0.02}
        envMapIntensity={wood ? 0.38 : 0.22}
      />
    </mesh>
  )
}

export function StandModel() {
  const stand = useEditorStore((s) => s.stand)
  const openCorner = useEditorStore((s) => s.openCorner)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const clearSelection = useEditorStore((s) => s.clearSelection)
  const preset = getShowPreset(presetId)
  const carpetColor = defaultCarpetColor(preset)

  const halfW = stand.widthAxis / 2
  const halfD = stand.depthAxis / 2
  const closed = closedCornerXZ(openCorner, halfW, halfD)
  const maxH = Math.max(0, ...stand.walls.map((w) => w.height))
  const maxT = Math.max(8, ...stand.walls.map((w) => w.thickness))
  const wallMat = (preset?.wallMaterial ??
    stand.walls[0]?.material) as WallMaterial | undefined

  const uCorners =
    openCorner === 'none'
      ? [
          { x: -halfW, z: halfD },
          { x: halfW, z: halfD },
        ]
      : closed
        ? [closed]
        : []

  return (
    <group
      onPointerMissed={() => {
        clearSelection()
      }}
    >
      <Carpet
        width={stand.widthAxis}
        depth={stand.depthAxis}
        color={carpetColor}
      />
      {stand.walls.map((wall) => (
        <WallMesh key={wall.id} wall={wall} />
      ))}
      {uCorners.map((c, i) =>
        maxH > 0 ? (
          <CornerPost
            key={`corner-${i}`}
            x={c.x}
            z={c.z}
            height={maxH}
            thickness={maxT}
            material={wallMat}
          />
        ) : null,
      )}
    </group>
  )
}
