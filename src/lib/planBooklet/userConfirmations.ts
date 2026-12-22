import type { PlanAnalysis } from '@/lib/planBooklet/types'

/**
 * Confirmations données pour le carnet VIV Asia 2027 uniquement.
 * Ne s’applique pas aux autres PDF, même si une cote se ressemble.
 */
export function isVivAsia2027Carnet(analysis: PlanAnalysis): boolean {
  if (analysis.salon.value !== 'VIV Asia') return false
  if (analysis.year.value !== '2027') return false
  const island = analysis.sheet?.islandOrStand.value ?? analysis.island?.code
  if (island !== '5-1332') return false
  const dims = analysis.sheet?.dimensions.value ?? ''
  return /400\s*[×x]\s*400/.test(dims)
}
