import { create } from 'zustand'

export type ImportPhase =
  | 'idle'
  | 'reading'
  | 'pdf'
  | 'resize'
  | 'dedupe'
  | 'done'

export type ImportProgressPayload = {
  phase: ImportPhase
  /** 0–100 pour le fichier courant. */
  filePercent: number
  detail?: string
}

type ImportProgressState = {
  open: boolean
  fileName: string
  fileIndex: number
  fileCount: number
  phase: ImportPhase
  detail: string
  /** 0–100 global (tous fichiers). */
  overallPercent: number
  filePercent: number
  begin: (fileCount: number) => void
  setFile: (index: number, fileName: string) => void
  update: (payload: ImportProgressPayload) => void
  finish: () => void
}

function phaseLabel(phase: ImportPhase): string {
  switch (phase) {
    case 'reading':
      return 'Lecture du fichier…'
    case 'pdf':
      return 'Rasterisation PDF (1ʳᵉ page)…'
    case 'resize':
      return 'Optimisation HD (≤ 4096 px)…'
    case 'dedupe':
      return 'Déjà en bibliothèque…'
    case 'done':
      return 'Terminé'
    default:
      return 'Préparation…'
  }
}

export const useImportProgress = create<ImportProgressState>((set, get) => ({
  open: false,
  fileName: '',
  fileIndex: 0,
  fileCount: 0,
  phase: 'idle',
  detail: '',
  overallPercent: 0,
  filePercent: 0,

  begin: (fileCount) =>
    set({
      open: true,
      fileCount: Math.max(1, fileCount),
      fileIndex: 0,
      fileName: '',
      phase: 'reading',
      detail: phaseLabel('reading'),
      overallPercent: 0,
      filePercent: 0,
    }),

  setFile: (index, fileName) =>
    set({
      fileIndex: index,
      fileName,
      filePercent: 0,
      phase: 'reading',
      detail: phaseLabel('reading'),
      overallPercent: Math.round((index / Math.max(get().fileCount, 1)) * 100),
    }),

  update: (payload) => {
    const { fileIndex, fileCount } = get()
    const base = fileIndex / Math.max(fileCount, 1)
    const slice = 1 / Math.max(fileCount, 1)
    const overall = Math.min(
      99,
      Math.round((base + (payload.filePercent / 100) * slice) * 100),
    )
    set({
      phase: payload.phase,
      filePercent: payload.filePercent,
      detail: payload.detail ?? phaseLabel(payload.phase),
      overallPercent: overall,
    })
  },

  finish: () =>
    set({
      open: false,
      phase: 'done',
      detail: '',
      overallPercent: 100,
      filePercent: 100,
      fileName: '',
      fileIndex: 0,
      fileCount: 0,
    }),
}))
