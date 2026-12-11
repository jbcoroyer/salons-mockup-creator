import { getShowPreset } from '@/presets'
import {
  closedCornerXZ,
  defaultCarpetColor,
  wallMaterialColor,
} from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'
import { Carpet } from './Carpet'
import { WallMesh } from './WallMesh'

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
  const mat = wallMaterialColor(preset?.wallMaterial)

  // Coins fermés en mode U (façade ouverte)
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
          <mesh
            key={`corner-${i}`}
            position={[c.x, maxH / 2, c.z]}
            castShadow
          >
            <boxGeometry args={[maxT, maxH, maxT]} />
            <meshStandardMaterial color={mat} roughness={0.82} metalness={0.02} />
          </mesh>
        ) : null,
      )}
    </group>
  )
}
