import { describe, expect, it } from 'vitest'
import { getCatalogElement } from '@/catalog/elements'
import { createPlacedItem, resolvePlacedElement } from '@/lib/placedItems'

/**
 * Garde-fou : resolvePlacedElement renvoie une nouvelle ref à chaque appel.
 * Les effets React ne doivent dépendre que de primitives (width, fit, offsetX…),
 * jamais de l’objet catalogue entier — sinon boucle setState (CPU).
 */
describe('stabilité PlacedItem / catalogue', () => {
  it('resolvePlacedElement : refs distinctes (ne pas mettre en deps useEffect)', () => {
    const cat = getCatalogElement('frame-80x120')!
    const item = createPlacedItem(cat, 'wall-1', 10, 40)
    const a = resolvePlacedElement(item)
    const b = resolvePlacedElement(item)
    expect(a).toEqual(b)
    expect(a).not.toBe(b)
  })

  it('overrides stables → mêmes primitives width/height/finish', () => {
    const cat = getCatalogElement('frame-80x120')!
    const item = createPlacedItem(cat, 'wall-1', 10, 40)
    item.width = 90
    const r = resolvePlacedElement(item)!
    expect(r.width).toBe(90)
    expect(r.height).toBe(cat.height)
    expect(r.finish).toBe(cat.finish)
  })
})
