import type { ShowPreset } from '@/presets'

/**
 * Cotes BF non documentées (ex. CAHE) → ne pas les inventer silencieusement.
 * Afficher le bandeau « Cotes à confirmer ».
 */
export function presetNeedsCotesConfirmation(preset: ShowPreset): boolean {
  const backH = preset.backWall.height
  const sideH = preset.sideWall.height
  return backH == null || sideH == null
}

export function cotesConfirmationMessage(preset: ShowPreset): string {
  return `${preset.name} — cotes à confirmer (hauteurs / épaisseurs BF non figées).`
}
