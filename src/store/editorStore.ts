import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { temporal } from 'zundo'
import {
  getShowPreset,
  vivAsia2027,
  type OpenSide,
  type PlacedFurniture,
  type PlacedItem,
  type PlacedLight,
  type PrintZone,
  type Stand,
} from '@/presets'
import {
  buildCahe0419EditorSeed,
  type Cahe0419EditorSeed,
} from '@/lib/caseTestCahe0419'
import { getCatalogElement } from '@/catalog/elements'
import { getCatalogFurniture } from '@/catalog/furniture'
import { getCatalogLight } from '@/catalog/lights'
import type { VisualAsset } from '@/lib/assets'
import type { CameraMode, ProjectSnapshot } from '@/lib/projectTypes'
import { normalizeCameraMode } from '@/lib/projectTypes'
import { projectRepository } from '@/lib/projectRepository'
import {
  clampItemToPrintable,
  createPlacedItem,
  hitToItemOrigin,
  resolvePlacedElement,
  SNAP_GRID_CM,
  snapItemOnWall,
} from '@/lib/placedItems'
import {
  clampFurnitureToStand,
  createPlacedFurniture,
  softCollisionWarning,
  snapFurniturePose,
} from '@/lib/furniturePlacement'
import {
  clampLightToStand,
  createPlacedLight,
  snapLightPose,
} from '@/lib/lightPlacement'
import {
  createFullWallZone,
  createRectZone,
  findZoneAt,
  localHitToFaceCm,
  transferZonesBySide,
} from '@/lib/printZones'
import {
  areaFromFootprint,
  anchorForWall,
  createStudioStand,
  footprintFromAreaM2,
  footprintFromCustomAreaM2,
  placeWallOnFootprint,
  rebuildForOpenCorner,
  refitWallsToFootprint,
  restoreWallOnSide,
  type OpenCorner,
} from '@/lib/standGeometry'

export type LibraryTab =
  | 'structure'
  | 'visuals'
  | 'elements'
  | 'furniture'
  | 'lights'
export type PersistenceStatus = 'idle' | 'saving' | 'saved' | 'error' | 'loading'

export type ZoneSelection = {
  wallId: string
  zoneId: string
} | null

type EditorState = {
  projectId: string
  projectName: string
  projectCreatedAt: number
  persistenceStatus: PersistenceStatus
  activeLibraryTab: LibraryTab
  selectedPresetId: string
  areaM2: number
  openCorner: OpenCorner
  stand: Stand
  selectedWallId: string | null
  hoveredWallId: string | null
  selectedZone: ZoneSelection
  selectedItemId: string | null
  selectedFurnitureId: string | null
  furnitureCollisionWarning: string | null
  selectedLightId: string | null
  assets: Record<string, VisualAsset>
  /** @deprecated Grille sol retirée — toujours false (compat fichiers). */
  showGrid: boolean
  /**
   * @deprecated Helper axes XYZ retiré — toujours false (compat fichiers).
   * Ne confondre pas avec les gizmos TransformControls (flèches de déplacement).
   */
  showAxes: boolean
  showUpperStructure: boolean
  showBleedOverlay: boolean
  cameraMode: CameraMode
  /** false pendant le drag d’un élément scène → OrbitControls désactivé */
  orbitControlsEnabled: boolean

  setLibraryTab: (tab: LibraryTab) => void
  setOrbitControlsEnabled: (enabled: boolean) => void
  setShowPreset: (id: string) => void
  setAreaM2: (m2: number) => void
  /** Surface libre hors presets BF (conserve le ratio L×P). */
  setCustomAreaM2: (m2: number) => void
  setBfFootprint: (widthCm: number, depthCm: number) => void
  setFloorWidth: (cm: number) => void
  setFloorDepth: (cm: number) => void
  setOpenCorner: (corner: OpenCorner) => void
  selectWall: (id: string | null) => void
  setHoveredWall: (id: string | null) => void
  setSelectedWallLength: (cm: number) => void
  setSelectedWallHeight: (cm: number) => void
  setSelectedWallThickness: (cm: number) => void
  removeSelectedWall: () => void
  /** Retire un mur (et ses zones) ; ouvre le côté côté plan. */
  removeWall: (id: string) => void
  addWall: (side: OpenSide) => void
  clearSelection: () => void
  setCompanyName: (name: string) => void
  setProjectName: (name: string) => void
  toggleUpperStructure: () => void
  toggleBleedOverlay: () => void
  toggleCameraMode: () => void
  setCameraMode: (mode: CameraMode) => void
  setPersistenceStatus: (status: PersistenceStatus) => void
  hydrateFromSnapshot: (
    snapshot: ProjectSnapshot,
    assets: Record<string, VisualAsset>,
  ) => void
  resetToNewProject: (id: string, createdAt: number) => void
  /** Charge le stand modèle CAHE 0419-1 (cas test étape 9). */
  loadCahe0419CaseTest: (id: string, createdAt: number) => void

  addAsset: (asset: VisualAsset) => void
  /** Ajoute seulement si `sourceKey` inconnu ; renvoie l’asset à utiliser. */
  ensureAsset: (asset: VisualAsset) => VisualAsset
  /** Remplace un asset (réoptimisation) en conservant l’id. */
  replaceAsset: (asset: VisualAsset) => void
  removeAsset: (id: string) => void
  findAssetBySourceKey: (sourceKey: string) => VisualAsset | undefined
  markAssetNeedsReoptimize: (id: string, value?: boolean) => void
  selectZone: (sel: ZoneSelection) => void
  addFullWallZone: (wallId: string) => void
  addRectZone: (wallId: string) => void
  removeSelectedZone: () => void
  removeZone: (wallId: string, zoneId: string) => void
  updateSelectedZone: (patch: Partial<PrintZone>) => void
  assignAssetToZone: (wallId: string, zoneId: string, assetId: string) => void
  /** Pose un visuel sur un mur (zone sous le hit, ou mur entier). */
  dropAssetOnWall: (
    wallId: string,
    assetId: string,
    localY: number,
    localZ: number,
  ) => void

  selectItem: (id: string | null) => void
  /** Pose un élément catalogue sur un mur (accroché face visible). */
  dropElementOnWall: (
    wallId: string,
    catalogId: string,
    localY: number,
    localZ: number,
  ) => void
  updateSelectedItem: (patch: Partial<PlacedItem>) => void
  moveSelectedItem: (x: number, y: number, snap?: boolean) => void
  assignAssetToSelectedItem: (assetId: string | undefined) => void
  removeSelectedItem: () => void
  duplicateSelectedItem: () => void
  toggleSelectedItemLocked: () => void
  toggleSelectedItemHidden: () => void

  selectFurniture: (id: string | null) => void
  dropFurnitureOnFloor: (catalogId: string, x: number, z: number) => void
  updateSelectedFurniture: (patch: Partial<PlacedFurniture>) => void
  /** Déplace le mobilier sélectionné sur le sol (snap + clamp). */
  moveSelectedFurniture: (x: number, z: number) => void
  rotateSelectedFurniture: (deltaDeg?: number) => void
  removeSelectedFurniture: () => void
  duplicateSelectedFurniture: () => void
  toggleSelectedFurnitureLocked: () => void
  clearFurnitureWarning: () => void

  selectLight: (id: string | null) => void
  dropLightInStand: (catalogId: string, x: number, z: number) => void
  updateSelectedLight: (patch: Partial<PlacedLight>) => void
  moveSelectedLight: (x: number, z: number) => void
  rotateSelectedLight: (deltaDeg?: number) => void
  removeSelectedLight: () => void
  duplicateSelectedLight: () => void
  toggleSelectedLightLocked: () => void
}

function buildInitialStand(): Stand {
  return createStudioStand({
    preset: vivAsia2027,
    widthCm: 600,
    depthCm: 300,
    openCorner: 'front-right',
    number: '0419-1',
    companyName: 'IDENA',
  })
}

function findWall(stand: Stand, wallId: string) {
  return stand.walls.find((w) => w.id === wallId)
}

/** Épaisseur du mur adjacent au coin fermé (partie cachée). */
function adjoiningThickness(stand: Stand, wall: NonNullable<ReturnType<typeof findWall>>): number {
  if (!wall?.side) return 0
  const others = stand.walls.filter((w) => w.id !== wall.id && w.side)
  if (others.length === 0) return 0
  // L / U : un seul joint typique — prendre l’épaisseur max des autres
  return Math.max(...others.map((w) => w.thickness), 0)
}

/** Champs suivis par l’historique undo/redo. */
export type EditorHistorySlice = Pick<
  EditorState,
  | 'stand'
  | 'assets'
  | 'areaM2'
  | 'openCorner'
  | 'selectedPresetId'
  | 'projectName'
  | 'showUpperStructure'
  | 'showBleedOverlay'
>

function clearHistory() {
  useEditorStore.temporal.getState().clear()
}

export const useEditorStore = create<EditorState>()(
  temporal(
    immer((set, get) => ({
    projectId: crypto.randomUUID(),
    projectName: 'Stand IDENA',
    projectCreatedAt: Date.now(),
    persistenceStatus: 'idle',
    activeLibraryTab: 'structure',
    selectedPresetId: vivAsia2027.id,
    areaM2: 18,
    openCorner: 'front-right',
    stand: buildInitialStand(),
    selectedWallId: null,
    hoveredWallId: null,
    selectedZone: null,
    selectedItemId: null,
    selectedFurnitureId: null,
    furnitureCollisionWarning: null,
    selectedLightId: null,
    assets: {},
    showGrid: false,
    showAxes: false,
    showUpperStructure: true,
    showBleedOverlay: false,
    cameraMode: 'aisle',
    orbitControlsEnabled: true,

    setLibraryTab: (tab) =>
      set((s) => {
        s.activeLibraryTab = tab
      }),

    setOrbitControlsEnabled: (enabled) =>
      set((s) => {
        s.orbitControlsEnabled = enabled
      }),

    setBfFootprint: (widthCm: number, depthCm: number) =>
      set((s) => {
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = refitWallsToFootprint(
          s.stand,
          widthCm,
          depthCm,
          s.openCorner,
          preset,
        )
        s.areaM2 = areaFromFootprint(widthCm, depthCm)
      }),

    setShowPreset: (id) =>
      set((s) => {
        const preset = getShowPreset(id)
        if (!preset) return
        const prevWalls = s.stand.walls
        s.selectedPresetId = id
        const next = createStudioStand({
          preset,
          widthCm: s.stand.widthAxis,
          depthCm: s.stand.depthAxis,
          openCorner: s.openCorner,
          number: s.stand.number,
          companyName: s.stand.company.name,
        })
        s.stand = {
          ...next,
          walls: transferZonesBySide(next.walls, prevWalls, preset),
        }
        s.selectedWallId = null
        s.selectedZone = null
      }),

    setAreaM2: (m2) =>
      set((s) => {
        if (!Number.isFinite(m2) || m2 < 1) return
        s.areaM2 = Math.round(m2 * 10) / 10
        const { widthCm, depthCm } = footprintFromAreaM2(s.areaM2)
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = refitWallsToFootprint(
          s.stand,
          widthCm,
          depthCm,
          s.openCorner,
          preset,
        )
      }),

    setCustomAreaM2: (m2) =>
      set((s) => {
        if (!Number.isFinite(m2) || m2 < 1) return
        s.areaM2 = Math.round(m2 * 10) / 10
        const { widthCm, depthCm } = footprintFromCustomAreaM2(s.areaM2, {
          widthCm: s.stand.widthAxis,
          depthCm: s.stand.depthAxis,
        })
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = refitWallsToFootprint(
          s.stand,
          widthCm,
          depthCm,
          s.openCorner,
          preset,
        )
      }),

    setFloorWidth: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 50) return
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = refitWallsToFootprint(
          s.stand,
          cm,
          s.stand.depthAxis,
          s.openCorner,
          preset,
        )
        s.areaM2 = areaFromFootprint(cm, s.stand.depthAxis)
      }),

    setFloorDepth: (cm) =>
      set((s) => {
        if (!Number.isFinite(cm) || cm < 50) return
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = refitWallsToFootprint(
          s.stand,
          s.stand.widthAxis,
          cm,
          s.openCorner,
          preset,
        )
        s.areaM2 = areaFromFootprint(s.stand.widthAxis, cm)
      }),

    setOpenCorner: (corner) =>
      set((s) => {
        s.openCorner = corner
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = rebuildForOpenCorner(s.stand, corner, preset)
        s.selectedWallId = null
        s.selectedZone = null
      }),

    selectWall: (id) =>
      set((s) => {
        s.selectedWallId = id
        if (id) {
          s.selectedZone = null
          s.selectedItemId = null
          s.selectedFurnitureId = null
          s.selectedLightId = null
        }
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
        const zones = wall.printZones
        s.stand.walls[idx] = {
          ...placeWallOnFootprint(
            wall.side,
            { widthCm: s.stand.widthAxis, depthCm: s.stand.depthAxis },
            {
              length,
              height: wall.height,
              thickness: wall.thickness,
              material: wall.material,
            },
            anchorForWall(wall.side, s.openCorner),
          ),
          printZones: zones,
        }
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

    removeWall: (id) =>
      set((s) => {
        const wall = s.stand.walls.find((w) => w.id === id)
        if (!wall) return
        s.stand.walls = s.stand.walls.filter((w) => w.id !== id)
        if (wall.side && !s.stand.openSides.includes(wall.side)) {
          s.stand.openSides.push(wall.side)
        }
        if (s.selectedWallId === id) s.selectedWallId = null
        if (s.selectedZone?.wallId === id) s.selectedZone = null
        s.stand.placedItems = (s.stand.placedItems ?? []).filter(
          (it) => it.attachedToWallId !== id,
        )
        if (
          s.selectedItemId &&
          !(s.stand.placedItems ?? []).some((it) => it.id === s.selectedItemId)
        ) {
          s.selectedItemId = null
        }
      }),

    removeSelectedWall: () => {
      const id = get().selectedWallId
      if (id) get().removeWall(id)
    },

    addWall: (side) =>
      set((s) => {
        const preset = getShowPreset(s.selectedPresetId)
        s.stand = restoreWallOnSide(s.stand, side, preset, s.openCorner)
        s.selectedWallId = `wall-${side}`
        s.selectedZone = null
        s.selectedItemId = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
      }),

    clearSelection: () =>
      set((s) => {
        s.selectedWallId = null
        s.selectedZone = null
        s.selectedItemId = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
        s.furnitureCollisionWarning = null
      }),

    setCompanyName: (name) =>
      set((s) => {
        s.stand.company.name = name.trim() || 'Studio'
      }),

    setProjectName: (name) =>
      set((s) => {
        s.projectName = name.trim() || 'Sans titre'
      }),

    setPersistenceStatus: (status) =>
      set((s) => {
        s.persistenceStatus = status
      }),

    hydrateFromSnapshot: (snapshot, assets) => {
      set((s) => {
        s.projectId = snapshot.id
        s.projectName = snapshot.name
        s.projectCreatedAt = snapshot.createdAt
        s.selectedPresetId = snapshot.selectedPresetId
        s.areaM2 = snapshot.areaM2
        s.openCorner = snapshot.openCorner
        s.stand = {
          ...snapshot.stand,
          placedItems: snapshot.stand.placedItems ?? [],
          furniture: snapshot.stand.furniture ?? [],
          lights: snapshot.stand.lights ?? [],
        }
        s.assets = assets
        s.showGrid = false
        s.showAxes = false
        s.showUpperStructure = snapshot.showUpperStructure
        s.showBleedOverlay = snapshot.showBleedOverlay
        s.cameraMode = normalizeCameraMode(snapshot.cameraMode)
        s.selectedWallId = null
        s.selectedZone = null
        s.selectedItemId = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
        s.furnitureCollisionWarning = null
        s.hoveredWallId = null
        s.orbitControlsEnabled = true
      })
      clearHistory()
    },

    resetToNewProject: (id, createdAt) => {
      set((s) => {
        s.projectId = id
        s.projectName = 'Stand IDENA'
        s.projectCreatedAt = createdAt
        s.selectedPresetId = vivAsia2027.id
        s.areaM2 = 18
        s.openCorner = 'front-right'
        s.stand = buildInitialStand()
        s.assets = {}
        s.selectedWallId = null
        s.selectedZone = null
        s.selectedItemId = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
        s.furnitureCollisionWarning = null
        s.hoveredWallId = null
        s.showGrid = false
        s.showAxes = false
        s.showUpperStructure = true
        s.showBleedOverlay = false
        s.cameraMode = 'aisle'
        s.orbitControlsEnabled = true
        s.activeLibraryTab = 'structure'
      })
      clearHistory()
    },

    loadCahe0419CaseTest: (id, createdAt) => {
      const seed: Cahe0419EditorSeed = buildCahe0419EditorSeed()
      set((s) => {
        s.projectId = id
        s.projectName = seed.projectName
        s.projectCreatedAt = createdAt
        s.selectedPresetId = seed.selectedPresetId
        s.areaM2 = seed.areaM2
        s.openCorner = seed.openCorner
        s.stand = seed.stand
        s.assets = {}
        s.selectedWallId = null
        s.selectedZone = null
        s.selectedItemId = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
        s.furnitureCollisionWarning = null
        s.hoveredWallId = null
        s.showGrid = false
        s.showAxes = false
        s.showUpperStructure = seed.showUpperStructure
        s.showBleedOverlay = seed.showBleedOverlay
        s.cameraMode = seed.cameraMode
        s.orbitControlsEnabled = true
        s.activeLibraryTab = 'structure'
      })
      clearHistory()
    },

    toggleUpperStructure: () =>
      set((s) => {
        s.showUpperStructure = !s.showUpperStructure
      }),

    toggleBleedOverlay: () =>
      set((s) => {
        s.showBleedOverlay = !s.showBleedOverlay
      }),

    toggleCameraMode: () =>
      set((s) => {
        const cur = normalizeCameraMode(s.cameraMode)
        s.cameraMode = cur === 'iso' ? 'aisle' : 'iso'
      }),

    setCameraMode: (mode) =>
      set((s) => {
        s.cameraMode = normalizeCameraMode(mode)
      }),

    addAsset: (asset) =>
      set((s) => {
        const dup = Object.values(s.assets).find(
          (a) => a.sourceKey === asset.sourceKey,
        )
        if (dup) return
        s.assets[asset.id] = asset
      }),

    ensureAsset: (asset) => {
      const existing = Object.values(get().assets).find(
        (a) => a.sourceKey === asset.sourceKey,
      )
      if (existing && !existing.needsReoptimize && existing.id === asset.id) {
        return existing
      }
      if (existing && !existing.needsReoptimize && asset.id !== existing.id) {
        return existing
      }
      // Réoptimisation ou nouvel id : upsert
      set((s) => {
        if (existing && existing.id !== asset.id) {
          delete s.assets[existing.id]
        }
        s.assets[asset.id] = { ...asset, needsReoptimize: false }
      })
      return asset
    },

    replaceAsset: (asset) =>
      set((s) => {
        const prev = s.assets[asset.id]
        if (prev?.displayUrl.startsWith('blob:') && prev.displayUrl !== asset.displayUrl) {
          URL.revokeObjectURL(prev.displayUrl)
        }
        s.assets[asset.id] = { ...asset, needsReoptimize: false }
      }),

    markAssetNeedsReoptimize: (id, value = true) =>
      set((s) => {
        const a = s.assets[id]
        if (a) a.needsReoptimize = value
      }),

    findAssetBySourceKey: (sourceKey) =>
      Object.values(get().assets).find((a) => a.sourceKey === sourceKey),

    removeAsset: (id) => {
      const prev = get().assets[id]
      set((s) => {
        delete s.assets[id]
        for (const wall of s.stand.walls) {
          for (const zone of wall.printZones) {
            if (zone.assetId === id) delete zone.assetId
          }
        }
        for (const item of s.stand.placedItems ?? []) {
          if (item.assetId === id) delete item.assetId
        }
      })
      void projectRepository.deleteAsset(id).catch(() => {
        /* IDB indisponible (tests / offline) */
      })
      // GC différé : laisse l’historique undo restaurer le blob URL
      if (prev?.displayUrl.startsWith('blob:')) {
        const url = prev.displayUrl
        const schedule =
          typeof globalThis.setTimeout === 'function'
            ? globalThis.setTimeout.bind(globalThis)
            : (fn: () => void, ms: number) => {
                /* no-op fallback */
                void ms
                fn()
              }
        schedule(() => {
          const stillLive = Boolean(useEditorStore.getState().assets[id])
          if (!stillLive) URL.revokeObjectURL(url)
        }, 60_000)
      }
    },

    selectZone: (sel) =>
      set((s) => {
        s.selectedZone = sel
        if (sel) {
          s.selectedWallId = sel.wallId
          s.selectedItemId = null
          s.selectedFurnitureId = null
          s.selectedLightId = null
          s.activeLibraryTab = 'visuals'
        }
      }),

    addFullWallZone: (wallId) =>
      set((s) => {
        const wall = findWall(s.stand, wallId)
        if (!wall) return
        const preset = getShowPreset(s.selectedPresetId)
        const adjoining = adjoiningThickness(s.stand, wall)
        const zone = createFullWallZone(wall, preset, {
          adjoiningThickness: adjoining,
        })
        wall.printZones.push(zone)
        s.selectedZone = { wallId, zoneId: zone.id }
        s.selectedWallId = wallId
      }),

    addRectZone: (wallId) =>
      set((s) => {
        const wall = findWall(s.stand, wallId)
        if (!wall) return
        const preset = getShowPreset(s.selectedPresetId)
        const zone = createRectZone(wall, undefined, preset)
        wall.printZones.push(zone)
        s.selectedZone = { wallId, zoneId: zone.id }
        s.selectedWallId = wallId
      }),

    removeSelectedZone: () =>
      set((s) => {
        const sel = s.selectedZone
        if (!sel) return
        const wall = findWall(s.stand, sel.wallId)
        if (!wall) return
        wall.printZones = wall.printZones.filter((z) => z.id !== sel.zoneId)
        s.selectedZone = null
      }),

    removeZone: (wallId, zoneId) =>
      set((s) => {
        const wall = findWall(s.stand, wallId)
        if (!wall) return
        wall.printZones = wall.printZones.filter((z) => z.id !== zoneId)
        if (
          s.selectedZone?.wallId === wallId &&
          s.selectedZone.zoneId === zoneId
        ) {
          s.selectedZone = null
        }
      }),

    updateSelectedZone: (patch) =>
      set((s) => {
        const sel = s.selectedZone
        if (!sel) return
        const wall = findWall(s.stand, sel.wallId)
        const zone = wall?.printZones.find((z) => z.id === sel.zoneId)
        if (!zone || !wall) return
        Object.assign(zone, patch)
        // Garde la zone dans le mur
        const len = Math.hypot(
          wall.end[0] - wall.start[0],
          wall.end[1] - wall.start[1],
        )
        zone.width = Math.min(Math.max(zone.width, 5), len)
        zone.height = Math.min(Math.max(zone.height, 5), wall.height)
        zone.x = Math.min(Math.max(zone.x, 0), Math.max(0, len - zone.width))
        zone.y = Math.min(
          Math.max(zone.y, 0),
          Math.max(0, wall.height - zone.height),
        )
        if (zone.scale != null) {
          zone.scale = Math.min(Math.max(zone.scale, 0.2), 4)
        }
      }),

    assignAssetToZone: (wallId, zoneId, assetId) =>
      set((s) => {
        const wall = findWall(s.stand, wallId)
        const zone = wall?.printZones.find((z) => z.id === zoneId)
        const asset = s.assets[assetId]
        if (!zone || !asset) return
        zone.assetId = assetId
        // PDF : contain pour voir la page entière (pas de crop cover)
        if (asset.mime === 'application/pdf') {
          zone.fit = 'contain'
        }
        s.selectedZone = { wallId, zoneId }
        s.selectedWallId = wallId
      }),

    dropAssetOnWall: (wallId, assetId, localY, localZ) => {
      const state = get()
      const wall = findWall(state.stand, wallId)
      const asset = state.assets[assetId]
      if (!wall || !asset) return
      const face = localHitToFaceCm(localY, localZ, wall)
      const hit = findZoneAt(wall, face.x, face.y)
      const isPdf = asset.mime === 'application/pdf'

      set((s) => {
        const w = findWall(s.stand, wallId)
        if (!w) return
        const preset = getShowPreset(s.selectedPresetId)

        // PDF : une seule zone mur entier + contain (page entière, pas de crop)
        if (isPdf) {
          w.printZones = []
          const zone = createFullWallZone(w, preset, {
            adjoiningThickness: adjoiningThickness(s.stand, w),
            fit: 'contain',
          })
          zone.assetId = assetId
          w.printZones.push(zone)
          s.selectedZone = { wallId, zoneId: zone.id }
          s.selectedWallId = wallId
          s.activeLibraryTab = 'visuals'
          return
        }

        if (hit) {
          const zone = w.printZones.find((z) => z.id === hit.id)
          if (zone) {
            zone.assetId = assetId
            s.selectedZone = { wallId, zoneId: zone.id }
            s.selectedWallId = wallId
            return
          }
        }
        // Pas de zone : panneau centré, ou mur entier si drop au centre
        const len = Math.hypot(w.end[0] - w.start[0], w.end[1] - w.start[1])
        const nearFull =
          w.printZones.length === 0 &&
          face.x > len * 0.15 &&
          face.x < len * 0.85 &&
          face.y > w.height * 0.15 &&
          face.y < w.height * 0.85
        const zone = nearFull
          ? createFullWallZone(w, preset, {
              adjoiningThickness: adjoiningThickness(s.stand, w),
            })
          : createRectZone(
              w,
              {
                x: face.x - 60,
                y: face.y - 75,
                width: 120,
                height: 150,
                label: 'Visuel',
              },
              preset,
            )
        zone.assetId = assetId
        w.printZones.push(zone)
        s.selectedZone = { wallId, zoneId: zone.id }
        s.selectedWallId = wallId
        s.activeLibraryTab = 'visuals'
      })
    },

    selectItem: (id) =>
      set((s) => {
        s.selectedItemId = id
        if (id) {
          // Toujours exclusif — même si l’item n’est pas encore résolu
          s.selectedZone = null
          s.selectedFurnitureId = null
          s.selectedLightId = null
          s.activeLibraryTab = 'elements'
          const item = (s.stand.placedItems ?? []).find((it) => it.id === id)
          if (item) s.selectedWallId = item.attachedToWallId
        }
      }),

    dropElementOnWall: (wallId, catalogId, localY, localZ) => {
      const catalog = getCatalogElement(catalogId)
      const state = get()
      const wall = findWall(state.stand, wallId)
      if (!catalog || !wall) return
      const preset = getShowPreset(state.selectedPresetId)
      const face = localHitToFaceCm(localY, localZ, wall)
      const origin = hitToItemOrigin(face.x, face.y, catalog)
      const others = (state.stand.placedItems ?? []).filter(
        (it) => it.attachedToWallId === wallId,
      )
      const snapped = snapItemOnWall(
        wall,
        catalog,
        origin.x,
        origin.y,
        others,
        preset,
      )
      const clamped = clampItemToPrintable(
        wall,
        catalog,
        snapped.x,
        snapped.y,
        preset,
      )
      const item = createPlacedItem(catalog, wallId, clamped.x, clamped.y)
      set((s) => {
        if (!s.stand.placedItems) s.stand.placedItems = []
        s.stand.placedItems.push(item)
        s.selectedItemId = item.id
        s.selectedWallId = wallId
        s.selectedZone = null
        s.selectedFurnitureId = null
        s.selectedLightId = null
        s.activeLibraryTab = 'elements'
      })
    },

    updateSelectedItem: (patch) =>
      set((s) => {
        const item = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!item || item.locked) return
        Object.assign(item, patch)
        // N’écrire que si la valeur change — évite nouvelles refs inutiles (offset, etc.)
        if (item.scale != null) {
          const next = Math.min(Math.max(item.scale, 0.2), 4)
          if (next !== item.scale) item.scale = next
        }
        if (item.width != null) {
          const next = Math.min(Math.max(item.width, 5), 600)
          if (next !== item.width) item.width = next
        }
        if (item.height != null) {
          const next = Math.min(Math.max(item.height, 5), 600)
          if (next !== item.height) item.height = next
        }
        if (item.depth != null) {
          const next = Math.min(Math.max(item.depth, 0), 80)
          if (next !== item.depth) item.depth = next
        }
        // Resize / move → re-clamp uniquement si position doit bouger
        const sizeTouched =
          patch.width != null || patch.height != null || patch.depth != null
        if (!sizeTouched && patch.x == null && patch.y == null) {
          // Assign visuel / fit / offset / scale : pas de re-clamp
          if (
            patch.assetId !== undefined ||
            patch.fit != null ||
            patch.offset != null ||
            patch.scale != null ||
            patch.finish != null ||
            patch.rotation != null
          ) {
            return
          }
        }
        const catalog = resolvePlacedElement(item)
        const wall = findWall(s.stand, item.attachedToWallId)
        if (catalog && wall) {
          const preset = getShowPreset(s.selectedPresetId)
          const clamped = clampItemToPrintable(
            wall,
            catalog,
            item.x,
            item.y,
            preset,
          )
          if (clamped.x !== item.x) item.x = clamped.x
          if (clamped.y !== item.y) item.y = clamped.y
        }
      }),

    moveSelectedItem: (x, y, snap = true) =>
      set((s) => {
        const item = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!item || item.locked) return
        const catalog = resolvePlacedElement(item)
        const wall = findWall(s.stand, item.attachedToWallId)
        if (!catalog || !wall) return
        const preset = getShowPreset(s.selectedPresetId)
        const others = (s.stand.placedItems ?? []).filter(
          (it) =>
            it.attachedToWallId === item.attachedToWallId && it.id !== item.id,
        )
        let nx = x
        let ny = y
        if (snap) {
          const sn = snapItemOnWall(wall, catalog, x, y, others, preset)
          nx = sn.x
          ny = sn.y
        }
        const clamped = clampItemToPrintable(wall, catalog, nx, ny, preset)
        item.x = clamped.x
        item.y = clamped.y
      }),

    assignAssetToSelectedItem: (assetId) =>
      set((s) => {
        const item = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!item || item.locked) return
        const catalog = resolvePlacedElement(item)
        if (!catalog?.acceptsVisual) return
        item.assetId = assetId
      }),

    removeSelectedItem: () =>
      set((s) => {
        const id = s.selectedItemId
        if (!id) return
        const item = (s.stand.placedItems ?? []).find((it) => it.id === id)
        if (item?.locked) return
        s.stand.placedItems = (s.stand.placedItems ?? []).filter(
          (it) => it.id !== id,
        )
        s.selectedItemId = null
      }),

    duplicateSelectedItem: () =>
      set((s) => {
        const src = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!src) return
        const catalog = resolvePlacedElement(src) ?? getCatalogElement(src.catalogId)
        const wall = findWall(s.stand, src.attachedToWallId)
        if (!catalog || !wall) return
        const preset = getShowPreset(s.selectedPresetId)
        const clone = createPlacedItem(
          catalog,
          src.attachedToWallId,
          src.x + SNAP_GRID_CM,
          src.y + SNAP_GRID_CM,
        )
        clone.width = src.width ?? catalog.width
        clone.height = src.height ?? catalog.height
        clone.depth = src.depth ?? catalog.depth
        clone.finish = src.finish ?? catalog.finish
        clone.assetId = src.assetId
        clone.fit = src.fit
        clone.offset = [...src.offset] as [number, number]
        clone.scale = src.scale
        clone.rotation = src.rotation
        const others = (s.stand.placedItems ?? []).filter(
          (it) => it.attachedToWallId === src.attachedToWallId,
        )
        const sn = snapItemOnWall(
          wall,
          catalog,
          clone.x,
          clone.y,
          others,
          preset,
        )
        const clamped = clampItemToPrintable(
          wall,
          catalog,
          sn.x,
          sn.y,
          preset,
        )
        clone.x = clamped.x
        clone.y = clamped.y
        if (!s.stand.placedItems) s.stand.placedItems = []
        s.stand.placedItems.push(clone)
        s.selectedItemId = clone.id
      }),

    toggleSelectedItemLocked: () =>
      set((s) => {
        const item = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!item) return
        item.locked = !item.locked
      }),

    toggleSelectedItemHidden: () =>
      set((s) => {
        const item = (s.stand.placedItems ?? []).find(
          (it) => it.id === s.selectedItemId,
        )
        if (!item) return
        item.hidden = !item.hidden
      }),

    selectFurniture: (id) =>
      set((s) => {
        s.selectedFurnitureId = id
        if (id) {
          s.selectedItemId = null
          s.selectedZone = null
          s.selectedWallId = null
          s.selectedLightId = null
          s.activeLibraryTab = 'furniture'
        }
      }),

    dropFurnitureOnFloor: (catalogId, x, z) => {
      const catalog = getCatalogFurniture(catalogId)
      if (!catalog) return
      const state = get()
      const snapped = snapFurniturePose(x, z, 0)
      const clamped = clampFurnitureToStand(
        snapped.x,
        snapped.z,
        state.stand.widthAxis,
        state.stand.depthAxis,
        catalog,
      )
      const others = state.stand.furniture ?? []
      const warn = softCollisionWarning(
        clamped.x,
        clamped.z,
        catalog,
        others,
        getCatalogFurniture,
      )
      const item = createPlacedFurniture(catalog, clamped.x, clamped.z, 0)
      set((s) => {
        if (!s.stand.furniture) s.stand.furniture = []
        s.stand.furniture.push(item)
        s.selectedFurnitureId = item.id
        s.selectedItemId = null
        s.selectedZone = null
        s.selectedWallId = null
        s.selectedLightId = null
        s.activeLibraryTab = 'furniture'
        s.furnitureCollisionWarning = warn
      })
    },

    updateSelectedFurniture: (patch) =>
      set((s) => {
        const item = (s.stand.furniture ?? []).find(
          (it) => it.id === s.selectedFurnitureId,
        )
        if (!item || item.locked) return
        Object.assign(item, patch)
        const catalog = getCatalogFurniture(item.catalogId)
        if (!catalog) return
        if (patch.x != null || patch.z != null || patch.rotationY != null) {
          const pose = snapFurniturePose(
            item.x,
            item.z,
            item.rotationY ?? 0,
          )
          const clamped = clampFurnitureToStand(
            pose.x,
            pose.z,
            s.stand.widthAxis,
            s.stand.depthAxis,
            catalog,
            item,
          )
          item.x = clamped.x
          item.z = clamped.z
          item.rotationY = pose.rotationY
          s.furnitureCollisionWarning = softCollisionWarning(
            item.x,
            item.z,
            catalog,
            s.stand.furniture ?? [],
            getCatalogFurniture,
            item.id,
          )
        }
      }),

    moveSelectedFurniture: (x, z) =>
      set((s) => {
        const item = (s.stand.furniture ?? []).find(
          (it) => it.id === s.selectedFurnitureId,
        )
        if (!item || item.locked) return
        const catalog = getCatalogFurniture(item.catalogId)
        if (!catalog) return
        const pose = snapFurniturePose(x, z, item.rotationY ?? 0)
        const clamped = clampFurnitureToStand(
          pose.x,
          pose.z,
          s.stand.widthAxis,
          s.stand.depthAxis,
          catalog,
          item,
        )
        item.x = clamped.x
        item.z = clamped.z
        s.furnitureCollisionWarning = softCollisionWarning(
          item.x,
          item.z,
          catalog,
          s.stand.furniture ?? [],
          getCatalogFurniture,
          item.id,
        )
      }),

    rotateSelectedFurniture: (deltaDeg = 90) =>
      set((s) => {
        const item = (s.stand.furniture ?? []).find(
          (it) => it.id === s.selectedFurnitureId,
        )
        if (!item || item.locked) return
        const catalog = getCatalogFurniture(item.catalogId)
        if (!catalog) return
        const pose = snapFurniturePose(
          item.x,
          item.z,
          (item.rotationY ?? 0) + deltaDeg,
        )
        const clamped = clampFurnitureToStand(
          pose.x,
          pose.z,
          s.stand.widthAxis,
          s.stand.depthAxis,
          catalog,
          { ...item, rotationY: pose.rotationY },
        )
        item.x = clamped.x
        item.z = clamped.z
        item.rotationY = pose.rotationY
        s.furnitureCollisionWarning = softCollisionWarning(
          item.x,
          item.z,
          catalog,
          s.stand.furniture ?? [],
          getCatalogFurniture,
          item.id,
        )
      }),

    removeSelectedFurniture: () =>
      set((s) => {
        const id = s.selectedFurnitureId
        if (!id) return
        s.stand.furniture = (s.stand.furniture ?? []).filter((it) => it.id !== id)
        s.selectedFurnitureId = null
        s.furnitureCollisionWarning = null
      }),

    duplicateSelectedFurniture: () =>
      set((s) => {
        const src = (s.stand.furniture ?? []).find(
          (it) => it.id === s.selectedFurnitureId,
        )
        if (!src) return
        const catalog = getCatalogFurniture(src.catalogId)
        if (!catalog) return
        const clone = createPlacedFurniture(
          catalog,
          src.x + 20,
          src.z + 20,
          src.rotationY ?? 0,
        )
        clone.width = src.width
        clone.depth = src.depth
        clone.height = src.height
        clone.finish = src.finish
        const clamped = clampFurnitureToStand(
          clone.x,
          clone.z,
          s.stand.widthAxis,
          s.stand.depthAxis,
          catalog,
          clone,
        )
        clone.x = clamped.x
        clone.z = clamped.z
        if (!s.stand.furniture) s.stand.furniture = []
        s.stand.furniture.push(clone)
        s.selectedFurnitureId = clone.id
        s.furnitureCollisionWarning = softCollisionWarning(
          clone.x,
          clone.z,
          catalog,
          s.stand.furniture,
          getCatalogFurniture,
          clone.id,
        )
      }),

    toggleSelectedFurnitureLocked: () =>
      set((s) => {
        const item = (s.stand.furniture ?? []).find(
          (it) => it.id === s.selectedFurnitureId,
        )
        if (!item) return
        item.locked = !item.locked
      }),

    clearFurnitureWarning: () =>
      set((s) => {
        s.furnitureCollisionWarning = null
      }),

    selectLight: (id) =>
      set((s) => {
        s.selectedLightId = id
        if (id) {
          s.selectedItemId = null
          s.selectedZone = null
          s.selectedWallId = null
          s.selectedFurnitureId = null
          s.activeLibraryTab = 'lights'
        }
      }),

    dropLightInStand: (catalogId, x, z) => {
      const catalog = getCatalogLight(catalogId)
      if (!catalog) return
      const state = get()
      // Évite l’empilement au centre (double-clic) : décale si déjà occupé
      const existing = state.stand.lights ?? []
      let placeX = x
      let placeZ = z
      const occupied = existing.some(
        (l) => Math.abs(l.x - placeX) < 8 && Math.abs(l.z - placeZ) < 8,
      )
      if (occupied) {
        const n = existing.length
        placeX = x + ((n % 4) + 1) * 40
        placeZ = z + Math.floor(n / 4) * 40
      }
      const snapped = snapLightPose(placeX, catalog.defaultY, placeZ, 0)
      const clamped = clampLightToStand(
        snapped.x,
        snapped.z,
        state.stand.widthAxis,
        state.stand.depthAxis,
        catalog,
      )
      const item = createPlacedLight(
        catalog,
        clamped.x,
        clamped.z,
        snapped.y,
        0,
      )
      set((s) => {
        if (!s.stand.lights) s.stand.lights = []
        s.stand.lights.push(item)
        s.selectedLightId = item.id
        s.selectedFurnitureId = null
        s.selectedItemId = null
        s.selectedZone = null
        s.selectedWallId = null
        s.activeLibraryTab = 'lights'
      })
    },

    updateSelectedLight: (patch) =>
      set((s) => {
        const item = (s.stand.lights ?? []).find(
          (it) => it.id === s.selectedLightId,
        )
        if (!item || item.locked) return
        Object.assign(item, patch)
        const catalog = getCatalogLight(item.catalogId)
        if (!catalog) return
        if (
          patch.x != null ||
          patch.y != null ||
          patch.z != null ||
          patch.rotationY != null
        ) {
          const pose = snapLightPose(
            item.x,
            item.y,
            item.z,
            item.rotationY ?? 0,
          )
          const clamped = clampLightToStand(
            pose.x,
            pose.z,
            s.stand.widthAxis,
            s.stand.depthAxis,
            catalog,
          )
          item.x = clamped.x
          item.y = Math.max(5, Math.min(400, pose.y))
          item.z = clamped.z
          item.rotationY = pose.rotationY
        }
        if (patch.intensity != null) {
          item.intensity = Math.min(100, Math.max(0, patch.intensity))
        }
        if (patch.kelvin != null) {
          item.kelvin = Math.min(8000, Math.max(2000, patch.kelvin))
        }
        if (patch.beamDeg != null) {
          item.beamDeg = Math.min(160, Math.max(5, patch.beamDeg))
        }
      }),

    moveSelectedLight: (x, z) =>
      set((s) => {
        const item = (s.stand.lights ?? []).find(
          (it) => it.id === s.selectedLightId,
        )
        if (!item || item.locked) return
        const catalog = getCatalogLight(item.catalogId)
        if (!catalog) return
        const pose = snapLightPose(x, item.y, z, item.rotationY ?? 0)
        const clamped = clampLightToStand(
          pose.x,
          pose.z,
          s.stand.widthAxis,
          s.stand.depthAxis,
          catalog,
        )
        item.x = clamped.x
        item.z = clamped.z
      }),

    rotateSelectedLight: (deltaDeg = 15) =>
      set((s) => {
        const item = (s.stand.lights ?? []).find(
          (it) => it.id === s.selectedLightId,
        )
        if (!item || item.locked) return
        const pose = snapLightPose(
          item.x,
          item.y,
          item.z,
          (item.rotationY ?? 0) + deltaDeg,
        )
        item.rotationY = pose.rotationY
      }),

    removeSelectedLight: () =>
      set((s) => {
        const id = s.selectedLightId
        if (!id) return
        s.stand.lights = (s.stand.lights ?? []).filter((it) => it.id !== id)
        s.selectedLightId = null
      }),

    duplicateSelectedLight: () =>
      set((s) => {
        const src = (s.stand.lights ?? []).find(
          (it) => it.id === s.selectedLightId,
        )
        if (!src) return
        const catalog = getCatalogLight(src.catalogId)
        if (!catalog) return
        const clone = createPlacedLight(
          catalog,
          src.x + 20,
          src.z + 20,
          src.y,
          src.rotationY ?? 0,
        )
        clone.intensity = src.intensity
        clone.kelvin = src.kelvin
        clone.beamDeg = src.beamDeg
        const clamped = clampLightToStand(
          clone.x,
          clone.z,
          s.stand.widthAxis,
          s.stand.depthAxis,
          catalog,
        )
        clone.x = clamped.x
        clone.z = clamped.z
        if (!s.stand.lights) s.stand.lights = []
        s.stand.lights.push(clone)
        s.selectedLightId = clone.id
      }),

    toggleSelectedLightLocked: () =>
      set((s) => {
        const item = (s.stand.lights ?? []).find(
          (it) => it.id === s.selectedLightId,
        )
        if (!item) return
        item.locked = !item.locked
      }),
  })),
    {
      limit: 80,
      partialize: (s): EditorHistorySlice => ({
        stand: s.stand,
        assets: s.assets,
        areaM2: s.areaM2,
        openCorner: s.openCorner,
        selectedPresetId: s.selectedPresetId,
        projectName: s.projectName,
        showUpperStructure: s.showUpperStructure,
        showBleedOverlay: s.showBleedOverlay,
      }),
    },
  ),
)

/** Accès debug / e2e (même instance que React) — DEV only. */
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  ;(window as unknown as { __editorStore?: typeof useEditorStore }).__editorStore =
    useEditorStore
}
