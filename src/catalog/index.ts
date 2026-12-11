/**
 * Catalogue éléments (étape 5) + stub mobilier (étape 6).
 */
export {
  catalogElements,
  elementsCatalog,
  getCatalogElement,
  KIND_LABELS,
  FINISH_COLORS,
  CatalogElementSchema,
  ElementsCatalogSchema,
  type CatalogElement,
  type ElementKind,
  type ElementFinish,
} from './elements'

export type CatalogCategory = 'structure' | 'visual' | 'element' | 'furniture'

export type CatalogItem = {
  id: string
  label: string
  category: CatalogCategory
  size?: { w: number; h: number; d?: number }
}

/** Alias plat pour recherches génériques. */
export const catalog: CatalogItem[] = []
