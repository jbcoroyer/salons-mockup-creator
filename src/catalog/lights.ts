import { z } from 'zod'
import raw from './lights.json'

export const LightKindSchema = z.enum([
  'led',
  'spot',
  'recessed',
  'pendant',
  'wash',
])
export type LightKind = z.infer<typeof LightKindSchema>

export const LightMountSchema = z.enum(['free', 'ceiling', 'floor'])
export type LightMount = z.infer<typeof LightMountSchema>

export const CatalogLightSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: LightKindSchema,
  /** Emprise X (cm). */
  width: z.number().positive(),
  /** Emprise Z (cm). */
  depth: z.number().positive(),
  /** Hauteur boîtier (cm). */
  height: z.number().positive(),
  /** Hauteur sol → centre (cm) par défaut. */
  defaultY: z.number().nonnegative(),
  /** Intensité UI 0–100. */
  defaultIntensity: z.number().min(0).max(100),
  /** Température de couleur (Kelvin). */
  defaultKelvin: z.number().min(2000).max(8000),
  /** Angle de faisceau (degrés). */
  defaultBeamDeg: z.number().positive().max(160),
  mount: LightMountSchema.default('free'),
  notes: z.string().optional(),
})
export type CatalogLight = z.infer<typeof CatalogLightSchema>

export const LightsCatalogSchema = z.object({
  source: z.string(),
  items: z.array(CatalogLightSchema).min(1),
})

export const lightsCatalog = LightsCatalogSchema.parse(raw)
export const catalogLights: CatalogLight[] = lightsCatalog.items

export function getCatalogLight(id: string): CatalogLight | undefined {
  return catalogLights.find((e) => e.id === id)
}

export const LIGHT_KIND_LABELS: Record<LightKind, string> = {
  led: 'LED',
  spot: 'Spots',
  recessed: 'Canettes',
  pendant: 'Suspensions',
  wash: 'Wash / projecteurs',
}

/** Libellés courte chaleur pour l’UI. */
export function kelvinLabel(k: number): string {
  if (k <= 2900) return 'Très chaud'
  if (k <= 3500) return 'Chaud'
  if (k <= 4500) return 'Neutre'
  if (k <= 5500) return 'Froid'
  return 'Très froid'
}
