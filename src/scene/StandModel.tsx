import { getShowPreset } from '@/presets'
import { defaultCarpetColor } from '@/lib/standGeometry'
import { useEditorStore } from '@/store/editorStore'
import { Carpet } from './Carpet'
import { WallMesh } from './WallMesh'

export function StandModel() {
  const stand = useEditorStore((s) => s.stand)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const clearSelection = useEditorStore((s) => s.clearSelection)
  const preset = getShowPreset(presetId)
  const carpetColor = defaultCarpetColor(preset)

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
    </group>
  )
}
