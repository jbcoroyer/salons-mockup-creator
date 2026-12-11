import { useEditorStore } from '@/store/editorStore'
import { getShowPreset } from '@/presets'
import { defaultCarpetColor } from '@/lib/standGeometry'
import { Carpet } from './Carpet'
import { WallMesh } from './WallMesh'

export function StandModel() {
  const stand = useEditorStore((s) => s.stand)
  const presetId = useEditorStore((s) => s.selectedPresetId)
  const preset = getShowPreset(presetId)
  const carpetColor = preset ? defaultCarpetColor(preset) : '#c8c2b6'

  return (
    <group>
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
