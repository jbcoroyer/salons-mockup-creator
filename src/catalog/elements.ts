import { z } from 'zod'
import raw from './elements.json'

export const ElementKindSchema = z.enum([
  'frame',
  'pvc',
  'lightbox',
  'logo',
  'screen',
  'shelf',
  'totem',
  'forbidden',
])
export type ElementKind = z.infer<typeof ElementKindSchema>

export const ElementFinishSchema = z.enum([
  'alu',
  'black',
  'white',
  'wood',
  'none',
])
export type ElementFinish = z.infer<typeof ElementFinishSchema>

export const CatalogElementSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: ElementKindSchema,
  width: z.number().positive(),
  height: z.number().positive(),
  depth: z.number().nonnegative(),
  finish: ElementFinishSchema,
  mount: z.literal('wall'),
  acceptsVisual: z.boolean().default(true),
  acceptsVideo: z.boolean().optional(),
  emissive: z.boolean().optional(),
  /** Tag matching `ShowPreset.forbiddenItems`. */
  forbiddenTag: z.string().optional(),
  weightKg: z.number().nonnegative().default(1),
  defaultFit: z.enum(['cover', 'contain', 'stretch']).default('contain'),
})
export type CatalogElement = z.infer<typeof CatalogElementSchema>

export const ElementsCatalogSchema = z.object({
  items: z.array(CatalogElementSchema).min(1),
})

export const elementsCatalog = ElementsCatalogSchema.parse(raw)
export const catalogElements: CatalogElement[] = elementsCatalog.items

export function getCatalogElement(
  id: string,
): CatalogElement | undefined {
  return catalogElements.find((e) => e.id === id)
}

export const KIND_LABELS: Record<ElementKind, string> = {
  frame: 'Cadres',
  pvc: 'Adhésifs',
  lightbox: 'Caissons',
  logo: 'Logos',
  screen: 'Écrans',
  shelf: 'Étagères',
  totem: 'Totems',
  forbidden: 'Hors règlement',
}

export const FINISH_COLORS: Record<ElementFinish, string> = {
  alu: '#b0b6bd',
  black: '#1a1a1a',
  white: '#f4f2ed',
  wood: '#c4a574',
  none: '#e8e2d8',
}
