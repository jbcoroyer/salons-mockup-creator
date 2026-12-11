import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import {
  getShowPreset,
  vivAsia2027,
  type OpenSide,
  type Stand,
} from '@/presets'
import {
  areaFromFootprint,
  anchorForWall,
  createStudioStand,
  footprintFromAreaM2,
  placeWallOnFootprint,
  rebuildForOpenCorner,
  refitWallsToFootprint,
  restoreWallOnSide,
  type OpenCorner,
} from '@/lib/standGeometry'

export type LibraryTab = 'structure' | 'visuals' | 'elements' | 'furniture'

type EditorState = {
  activeLibraryTab: LibraryTab
  selectedPresetId: string
  areaM2: number
  openCorner: OpenCorner
  stand: Stand
  selectedWallId: string | null
  hoveredWallId: string | null
  showGrid: boolean
  showAxes: boolean
  /** Bandeau haute salon (corniche, caissons, spots). */
  showUpperStructure: boolean

  setLibraryTab: (tab: LibraryTab) => void
  setShowPreset: (id: string) => void
  setAreaM2: (m2: number) => void
  setFloorWidth: (cm: number) => void
  setFloorDepth: (cm: number) => void
  setOpenCorner: (corner: OpenCorner) => void
  selectWall: (id: string | null) => void
  setHoveredWall: (id: string | null) => void
  setSelectedWallLength: (cm: number) => void
  setSelectedWallHeight: (cm: number) => void
  setSelectedWallThickness: (cm: number) => void
  removeSelectedWall: () => void
  addWall: (side: OpenSide) => void
  clearSelection: () => void
  setCompanyName: (name: string) => void
  toggleGrid: () => void
  toggleAxes: () => void
  toggleUpperStructure: () => void
}

function buildInitialStand(): Stand {
  return createStudioStand({
    preset: vivAsia2027,
    areaM2: 16,
    openCorner: 'front-right',
    number: '0419-1',
    companyName: 'IDENA',
  })
}

export const useEditorStore = create<EditorState>()(
  immer((set) => ({
    activeLibraryTab: 'structure',
    selectedPresetId: vivAsia2027.id,
    areaM2: 16,
    openCorner: 'front-right',
    stand: buildInitialStand(),
    selectedWallId: null,
    hoveredWallId: null,
    showGrid: true,
    showAxes: false,
    showUpperStructure: true,

    setLibraryTab: (tab) =>
      set((s) => {
        s.activeLibraryTab = tab
      }),

    setShowPreset: (id) =>
      set((s) => {
        const preset = getShowPreset(id)
        if (!preset) return
        s.selectedPresetId = id
        s.stand = createStudioStand({
          preset,
          widthCm: s.stand.widthAxis,
          depthCm: s.stand.depthAxis,
          openCorner: s.openCorner,
          number: s.stand.number,
          companyName: s.stand.company.name,
        })
        s.selectedWallId = null
      }),

    setAreaM2: (m2) =>
      set((s) => {
        if (!Number.isFinite(m2) || m2 < 1) return
        s.areaM2 = Math.round(m2 * 10) / 10
        const { widthCm, depthCm } = footprintFromAreaM2(s.areaM2)
        s.stand = refitWallsToFootprint(s.stand, widthCm, depthCm, s.openCorner)
      }),

    setFloorWidth: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 50) return
        s.stand = refitWallsToFootprint(
          s.stand,
          cm,
          s.stand.depthAxis,
          s.openCorner,
        )
        s.areaM2 = areaFromFootprint(cm, s.stand.depthAxis)
      }),

    setFloorDepth: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 50) return
        s.stand = refitWallsToFootprint(
          s.stand,
          s.stand.widthAxis,
          cm,
          s.openCorner,
        )
        s.areaM2 = areaFromFootprint(s.stand.widthAxis, cm)
      }),

    setOpenCorner: (corner) =>
      set((s) => {
        s.openCorner = corner
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = rebuildForOpenCorner(s.stand, corner, preset)
        s.selectedWallId = null
      }),

    selectWall: (id) =>
      set((s) => {
        s.selectedWallId = id
      }),

    setHoveredWall: (id) =>
      set((s) => {
        s.hoveredWallId = id
      }),

    setSelectedWallLength: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 10) return
        const id = s.selectedWallId
        if (!id) return
        const idx = s.stand.walls.findIndex((w) => w.id === id)
        if (idx < 0) return
        const wall = s.stand.walls[idx]
        if (!wall?.side) return

        // En U (3 murs), le fond reste de bord à bord pour toucher les deux côtés
        if (
          s.openCorner === 'none' &&
          (wall.side === 'back' || wall.side === 'front')
        ) {
          return
        }

        const max =
          wall.side === 'back' || wall.side === 'front'
            ? s.stand.widthAxis
            : s.stand.depthAxis
        const length = Math.min(Math.max(cm, 10), max)
        s.stand.walls[idx] = placeWallOnFootprint(
          wall.side,
          { widthCm: s.stand.widthAxis, depthCm: s.stand.depthAxis },
          {
            length,
            height: wall.height,
            thickness: wall.thickness,
            material: wall.material,
          },
          anchorForWall(wall.side, s.openCorner),
        )
      }),

    setSelectedWallHeight: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 10) return
        const wall = s.stand.walls.find((w) => w.id === s.selectedWallId)
        if (!wall) return
        wall.height = cm
      }),

    setSelectedWallThickness: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 1) return
        const wall = s.stand.walls.find((w) => w.id === s.selectedWallId)
        if (!wall) return
        wall.thickness = cm
      }),

    removeSelectedWall: () =>
      set((s) => {
        const id = s.selectedWallId
        if (!id) return
        const wall = s.stand.walls.find((w) => w.id === id)
        if (!wall) return
        s.stand.walls = s.stand.walls.filter((w) => w.id !== id)
        if (wall.side && !s.stand.openSides.includes(wall.side)) {
          s.stand.openSides.push(wall.side)
        }
        s.selectedWallId = null
      }),

    addWall: (side) =>
      set((s) => {
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = restoreWallOnSide(s.stand, side, preset, s.openCorner)
        s.selectedWallId = `wall-${side}`
      }),

    clearSelection: () =>
      set((s) => {
        s.selectedWallId = null
      }),

    setCompanyName: (name) =>
      set((s) => {
        s.stand.company.name = name.trim() || 'Studio'
      }),

    toggleGrid: () =>
      set((s) => {
        s.showGrid = !s.showGrid
      }),

    toggleAxes: () =>
      set((s) => {
        s.showAxes = !s.showAxes
      }),

    toggleUpperStructure: () =>
      set((s) => {
        s.showUpperStructure = !s.showUpperStructure
      }),
  })),
)
