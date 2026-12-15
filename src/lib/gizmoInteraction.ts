/**
 * Coordination gizmo ↔ sélection R3F.
 * Les flèches TransformControls sont gérées en DOM ; le raycast R3F
 * peut toucher un mur / meuble derrière la flèche.
 */

type AxisReadable = { axis: string | null; dragging?: boolean }

let gizmoBusy = false
let activeControls: AxisReadable | null = null
/** Dernier axe survolé (ms) — couvre l’ordre d’événements R3F vs TC. */
let lastAxisAt = Number.NEGATIVE_INFINITY
const AXIS_GRACE_MS = 120

export function setGizmoBusy(busy: boolean) {
  gizmoBusy = busy
}

export function isGizmoBusy() {
  return gizmoBusy
}

/** Enregistre l’instance TransformControls sélectionnée (pour lire `.axis`). */
export function registerGizmoControls(controls: AxisReadable | null) {
  activeControls = controls
}

/** À appeler quand TC signale un axe (change / hover). */
export function noteGizmoAxis(axis: string | null | undefined) {
  if (typeof axis === 'string' && axis.length > 0) {
    lastAxisAt = performance.now()
  }
}

/**
 * true si une flèche est survolée / en drag — ne pas voler la sélection
 * ni démarrer l’orbit via un mesh derrière.
 */
export function isGizmoPointerTarget() {
  if (gizmoBusy) return true
  const axis = activeControls?.axis
  if (typeof axis === 'string' && axis.length > 0) {
    lastAxisAt = performance.now()
    return true
  }
  if (performance.now() - lastAxisAt < AXIS_GRACE_MS) return true
  return false
}

export function selectUnlessGizmoBusy(select: () => void) {
  if (isGizmoPointerTarget()) return
  select()
}

/** Taille TransformControls (facteur écran, ~1 = normal — pas des cm). */
export const GIZMO_SCREEN_SIZE = 1.6

/** Reset module (tests uniquement). */
export function resetGizmoInteractionForTests() {
  gizmoBusy = false
  activeControls = null
  lastAxisAt = Number.NEGATIVE_INFINITY
}
