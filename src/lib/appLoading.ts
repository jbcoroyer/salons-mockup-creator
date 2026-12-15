import { create } from 'zustand'

/**
 * Indicateur global de chargement (Material You clay).
 * Empile plusieurs sources (hydrate, projet, scène/GLB) pour éviter
 * les freezes silencieux.
 */
export type LoadingKind =
  | 'hydrate'
  | 'project-open'
  | 'project-import'
  | 'project-create'
  | 'scene'
  | 'glb'

export type LoadingEntry = {
  id: string
  kind: LoadingKind
  /** Message FR affiché sous la barre. */
  label: string
  /** 0–100 ; absent = indéterminé. */
  percent?: number
}

type AppLoadingState = {
  entries: Record<string, LoadingEntry>
  begin: (
    id: string,
    kind: LoadingKind,
    label: string,
    percent?: number,
  ) => void
  update: (
    id: string,
    patch: Partial<Pick<LoadingEntry, 'label' | 'percent' | 'kind'>>,
  ) => void
  end: (id: string) => void
  clear: () => void
}

/** Priorité d’affichage du libellé principal. */
const KIND_PRIORITY: Record<LoadingKind, number> = {
  'project-import': 100,
  'project-open': 90,
  'project-create': 80,
  hydrate: 70,
  /** Placement meuble / GLB catalogue — au-dessus de la scène globale. */
  glb: 55,
  scene: 40,
}

export const useAppLoading = create<AppLoadingState>((set) => ({
  entries: {},

  begin: (id, kind, label, percent) =>
    set((s) => ({
      entries: {
        ...s.entries,
        [id]: {
          id,
          kind,
          label,
          ...(percent !== undefined ? { percent } : {}),
        },
      },
    })),

  update: (id, patch) =>
    set((s) => {
      const cur = s.entries[id]
      if (!cur) return s
      return { entries: { ...s.entries, [id]: { ...cur, ...patch } } }
    }),

  end: (id) =>
    set((s) => {
      if (!(id in s.entries)) return s
      const { [id]: _, ...rest } = s.entries
      return { entries: rest }
    }),

  clear: () => set({ entries: {} }),
}))

export function selectLoadingActive(s: AppLoadingState): boolean {
  return Object.keys(s.entries).length > 0
}

export function selectLoadingPrimary(
  s: AppLoadingState,
): LoadingEntry | null {
  const list = Object.values(s.entries)
  if (list.length === 0) return null
  return list.reduce((best, cur) =>
    KIND_PRIORITY[cur.kind] > KIND_PRIORITY[best.kind] ? cur : best,
  )
}

/**
 * Pourcentage affiché : moyenne des entrées qui en ont un,
 * sinon indéterminé (undefined).
 */
export function selectLoadingPercent(
  s: AppLoadingState,
): number | undefined {
  const withPct = Object.values(s.entries).filter(
    (e) => typeof e.percent === 'number',
  )
  if (withPct.length === 0) return undefined
  const sum = withPct.reduce((a, e) => a + (e.percent ?? 0), 0)
  return Math.min(100, Math.max(0, Math.round(sum / withPct.length)))
}

export const LOADING_IDS = {
  hydrate: 'hydrate',
  projectOpen: 'project-open',
  projectImport: 'project-import',
  projectCreate: 'project-create',
  scene: 'scene',
  glb: 'glb',
} as const
