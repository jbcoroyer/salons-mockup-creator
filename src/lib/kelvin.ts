/**
 * Kelvin → RGB pour éclairage stand (lisibilité 2700 vs 6500).
 *
 * Tanner Helland brut donne ~blanc dès 5500–6500 K (#fffefa à 6500),
 * donc aucune différence visible en scène. Courbe ancrée pour un
 * bascule chaude / froide évidente sur mur / sol.
 */

type KelvinAnchor = { k: number; rgb: [number, number, number] }

/** Ancres plausibles, saturées pour le rendu stand. */
const ANCHORS: readonly KelvinAnchor[] = [
  { k: 2000, rgb: [1.0, 0.4, 0.06] },
  { k: 2700, rgb: [1.0, 0.55, 0.18] },
  { k: 3000, rgb: [1.0, 0.66, 0.32] },
  { k: 3500, rgb: [1.0, 0.78, 0.5] },
  { k: 4000, rgb: [1.0, 0.88, 0.7] },
  { k: 4500, rgb: [1.0, 0.94, 0.86] },
  { k: 5000, rgb: [0.95, 0.96, 1.0] },
  { k: 5600, rgb: [0.86, 0.92, 1.0] },
  { k: 6500, rgb: [0.68, 0.82, 1.0] },
  { k: 8000, rgb: [0.55, 0.72, 1.0] },
] as const

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function kelvinToRgb(kelvin: number): [number, number, number] {
  const k = Math.min(8000, Math.max(2000, kelvin))
  const first = ANCHORS[0]!
  if (k <= first.k) return [first.rgb[0], first.rgb[1], first.rgb[2]]

  for (let i = 1; i < ANCHORS.length; i++) {
    const hi = ANCHORS[i]!
    const lo = ANCHORS[i - 1]!
    if (k <= hi.k) {
      const t = (k - lo.k) / (hi.k - lo.k)
      return [
        lerp(lo.rgb[0], hi.rgb[0], t),
        lerp(lo.rgb[1], hi.rgb[1], t),
        lerp(lo.rgb[2], hi.rgb[2], t),
      ]
    }
  }

  const last = ANCHORS[ANCHORS.length - 1]!
  return [last.rgb[0], last.rgb[1], last.rgb[2]]
}

export function kelvinToHex(kelvin: number): string {
  const [r, g, b] = kelvinToRgb(kelvin)
  const h = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}
