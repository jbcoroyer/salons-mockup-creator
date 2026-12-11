import { ShowPresetSchema, type ShowPreset } from './types'
import cahe2026Raw from './cahe-2026.json'
import vivAsia2027Raw from './viv-asia-2027.json'
import vivEurope2026Raw from './viv-europe-2026.json'
import vivMea2025Raw from './viv-mea-2025.json'

export * from './types'

export const vivEurope2026: ShowPreset = ShowPresetSchema.parse(vivEurope2026Raw)
export const vivAsia2027: ShowPreset = ShowPresetSchema.parse(vivAsia2027Raw)
export const vivMea2025: ShowPreset = ShowPresetSchema.parse(vivMea2025Raw)
export const cahe2026: ShowPreset = ShowPresetSchema.parse(cahe2026Raw)

export const showPresets: Record<string, ShowPreset> = {
  [vivEurope2026.id]: vivEurope2026,
  [vivAsia2027.id]: vivAsia2027,
  [vivMea2025.id]: vivMea2025,
  [cahe2026.id]: cahe2026,
}

export const showPresetList: ShowPreset[] = Object.values(showPresets)

export function getShowPreset(id: string): ShowPreset | undefined {
  return showPresets[id]
}
