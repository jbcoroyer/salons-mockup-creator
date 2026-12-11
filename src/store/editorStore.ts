import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import {
  getShowPreset,
  vivAsia2027,
  type Stand,
  type StandSize,
  type StandType,
} from '@/presets'
import {
  createStand,
  openSidesForType,
  rebuildStandWalls,
} from '@/lib/standGeometry'

export type LibraryTab = 'structure' | 'visuals' | 'elements' | 'furniture'

type EditorState = {
  activeLibraryTab: LibraryTab
  selectedPresetId: string
  standSize: StandSize
  standType: StandType
  stand: Stand
  showGrid: boolean
  showAxes: boolean
  setLibraryTab: (tab: LibraryTab) => void
  setShowPreset: (id: string) => void
  setStandSize: (size: StandSize) => void
  setStandType: (type: StandType) => void
  setWidthAxis: (cm: number) => void
  setDepthAxis: (cm: number) => void
  setBackWallHeight: (cm: number) => void
  setBackWallThickness: (cm: number) => void
  setSideWallHeight: (cm: number) => void
  setSideWallThickness: (cm: number) => void
  toggleGrid: () => void
  toggleAxes: () => void
}

function initialStand(): Stand {
  return createStand({
    preset: vivAsia2027,
    size: 18,
    type: 'corner',
    number: '0419-1',
    companyName: 'IDENA',
  })
}

export const useEditorStore = create<EditorState>()(
  immer((set) => ({
    activeLibraryTab: 'structure',
    selectedPresetId: vivAsia2027.id,
    standSize: 18,
    standType: 'corner',
    stand: initialStand(),
    showGrid: true,
    showAxes: true,

    setLibraryTab: (tab) =>
      set((state) => {
        state.activeLibraryTab = tab
      }),

    setShowPreset: (id) =>
      set((state) => {
        const preset = getShowPreset(id)
        if (!preset) return
        state.selectedPresetId = id
        state.stand = createStand({
          preset,
          size: state.standSize,
          type: state.standType,
          number: state.stand.number,
          companyName: state.stand.company.name,
          widthAxis: state.stand.widthAxis,
          depthAxis: state.stand.depthAxis,
        })
      }),

    setStandSize: (size) =>
      set((state) => {
        const preset = getShowPreset(state.selectedPresetId)
        if (!preset) return
        state.standSize = size
        state.stand = createStand({
          preset,
          size,
          type: state.standType,
          number: state.stand.number,
          companyName: state.stand.company.name,
        })
      }),

    setStandType: (type) =>
      set((state) => {
        const preset = getShowPreset(state.selectedPresetId)
        if (!preset) return
        state.standType = type
        state.stand.openSides = openSidesForType(type)
        state.stand = rebuildStandWalls(state.stand, preset)
      }),

    setWidthAxis: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 50) return
        const preset = getShowPreset(state.selectedPresetId)
        if (!preset) return
        state.stand.widthAxis = cm
        state.stand = rebuildStandWalls(state.stand, preset)
      }),

    setDepthAxis: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 50) return
        const preset = getShowPreset(state.selectedPresetId)
        if (!preset) return
        state.stand.depthAxis = cm
        state.stand = rebuildStandWalls(state.stand, preset)
      }),

    setBackWallHeight: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 10) return
        for (const wall of state.stand.walls) {
          if (wall.side === 'back' || wall.side === 'front') {
            wall.height = cm
          }
        }
      }),

    setBackWallThickness: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 1) return
        for (const wall of state.stand.walls) {
          if (wall.side === 'back' || wall.side === 'front') {
            wall.thickness = cm
          }
        }
      }),

    setSideWallHeight: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 10) return
        for (const wall of state.stand.walls) {
          if (wall.kind === 'side') {
            wall.height = cm
          }
        }
      }),

    setSideWallThickness: (cm) =>
      set((state) => {
        if (!Number.isFinite(cm) || cm < 1) return
        for (const wall of state.stand.walls) {
          if (wall.kind === 'side') {
            wall.thickness = cm
          }
        }
      }),

    toggleGrid: () =>
      set((state) => {
        state.showGrid = !state.showGrid
      }),

    toggleAxes: () =>
      set((state) => {
        state.showAxes = !state.showAxes
      }),
  })),
)
