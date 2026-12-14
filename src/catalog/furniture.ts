import { z } from 'zod'
import raw from './furniture.json'

export const FurnitureKindSchema = z.enum([
  'counter',
  'table',
  'table_high',
  'table_low',
  'chair',
  'stool',
  'armchair',
  'sofa',
  'bench',
  'storage',
  'shelf',
  'display',
  'bin',
  'plant',
  'prop',
  'lamp',
])
export type FurnitureKind = z.infer<typeof FurnitureKindSchema>

export const FurnitureFinishSchema = z.enum([
  'alu',
  'black',
  'white',
  'wood',
  'none',
])
export type FurnitureFinish = z.infer<typeof FurnitureFinishSchema>

export const FurnitureCotesSourceSchema = z.enum([
  'guide-bf',
  'guide-bf-partial',
  'standard-salon',
])

export const CatalogFurnitureSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: FurnitureKindSchema,
  /** Emprise sol X (cm). */
  width: z.number().positive(),
  /** Emprise sol Z (cm). */
  depth: z.number().positive(),
  /** Hauteur Y (cm). */
  height: z.number().positive(),
  finish: FurnitureFinishSchema,
  mount: z.literal('floor'),
  /** Inclus dans la dotation forfaitaire BF. */
  kit: z.boolean().default(false),
  shape: z.enum(['box', 'round']).default('box'),
  /** Fichier GLB sous /models/furniture/ (kebab-case). */
  model: z.string().min(1).optional(),
  notes: z.string().optional(),
  cotesSource: FurnitureCotesSourceSchema,
})
export type CatalogFurniture = z.infer<typeof CatalogFurnitureSchema>

export const FurnitureCatalogSchema = z.object({
  source: z.string(),
  items: z.array(CatalogFurnitureSchema).min(1),
})

export const furnitureCatalog = FurnitureCatalogSchema.parse(raw)
export const catalogFurniture: CatalogFurniture[] = furnitureCatalog.items

export function getCatalogFurniture(
  id: string,
): CatalogFurniture | undefined {
  return catalogFurniture.find((e) => e.id === id)
}

/** URL publique du GLB catalog, ou null si proxy géométrique. */
export function furnitureModelUrl(
  item: CatalogFurniture,
): string | null {
  if (!item.model) return null
  return `/models/furniture/${item.model}`
}

export const FURNITURE_KIND_LABELS: Record<FurnitureKind, string> = {
  counter: 'Comptoirs',
  table: 'Tables',
  table_high: 'Tables hautes',
  table_low: 'Tables basses',
  chair: 'Chaises',
  stool: 'Tabourets',
  armchair: 'Fauteuils',
  sofa: 'Canapés',
  bench: 'Bancs',
  storage: 'Rangement',
  shelf: 'Étagères',
  display: 'Présentoirs',
  bin: 'Accessoires',
  plant: 'Plantes',
  prop: 'Props / logistique',
  lamp: 'Éclairage',
}

export const FURNITURE_FINISH_COLORS: Record<FurnitureFinish, string> = {
  alu: '#b0b6bd',
  black: '#1a1a1a',
  white: '#f4f2ed',
  wood: '#c4a574',
  none: '#e8e2d8',
}
