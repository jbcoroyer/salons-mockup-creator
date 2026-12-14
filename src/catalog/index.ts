/**
 * Catalogue éléments (étape 5) + mobilier sol BF (étape 6).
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

export {
  catalogFurniture,
  furnitureCatalog,
  getCatalogFurniture,
  FURNITURE_KIND_LABELS,
  FURNITURE_FINISH_COLORS,
  CatalogFurnitureSchema,
  FurnitureCatalogSchema,
  type CatalogFurniture,
  type FurnitureKind,
  type FurnitureFinish,
} from './furniture'

import { catalogFurniture as furnitureItems } from './furniture'

export type CatalogCategory = 'structure' | 'visual' | 'element' | 'furniture'

export type CatalogItem = {
  id: string
  label: string
  category: CatalogCategory
  size?: { w: number; h: number; d?: number }
}

/** Alias plat pour recherches génériques. */
export const catalog: CatalogItem[] = furnitureItems.map((f) => ({
  id: f.id,
  label: f.label,
  category: 'furniture' as const,
  size: { w: f.width, h: f.height, d: f.depth },
}))
