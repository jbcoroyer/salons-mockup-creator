import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { vivAsia2027 } from '@/presets'

export type LibraryTab = 'structure' | 'visuals' | 'elements' | 'furniture'

type EditorState = {
  activeLibraryTab: LibraryTab
  selectedPresetId: string
  showGrid: boolean
  showAxes: boolean
  setLibraryTab: (tab: LibraryTab) => void
  setSelectedPresetId: (id: string) => void
  toggleGrid: () => void
  toggleAxes: () => void
}

export const useEditorStore = create<EditorState>()(
  immer((set) => ({
    activeLibraryTab: 'structure',
    selectedPresetId: vivAsia2027.id,
    showGrid: true,
    showAxes: true,
    setLibraryTab: (tab) =>
      set((state) => {
        state.activeLibraryTab = tab
      }),
    setSelectedPresetId: (id) =>
      set((state) => {
        state.selectedPresetId = id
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
