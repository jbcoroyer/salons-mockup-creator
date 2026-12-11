import { ShowPresetSchema, type ShowPreset } from './types'
import vivAsia2027Raw from './viv-asia-2027.json'

export * from './types'

export const vivAsia2027: ShowPreset = ShowPresetSchema.parse(vivAsia2027Raw)

export const showPresets: Record<string, ShowPreset> = {
  [vivAsia2027.id]: vivAsia2027,
}

export function getShowPreset(id: string): ShowPreset | undefined {
  return showPresets[id]
}
