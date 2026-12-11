/**
 * Catalogue mobilier / éléments Business France.
 * Rempli à l'étape 5–6 (primitives aux cotes réelles).
 */

export type CatalogCategory = 'structure' | 'visual' | 'element' | 'furniture'

export type CatalogItem = {
  id: string
  label: string
  category: CatalogCategory
  /** Dimensions en cm (1 unit Three.js = 1 cm). */
  size?: { w: number; h: number; d?: number }
}

export const catalog: CatalogItem[] = []
