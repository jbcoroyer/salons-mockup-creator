import { z } from 'zod'

/** Tailles de stand courantes Business France (m²). */
export const StandSizeSchema = z.union([
  z.literal(9),
  z.literal(18),
  z.literal(27),
  z.literal(36),
  z.literal(54),
  z.literal(72),
])
export type StandSize = z.infer<typeof StandSizeSchema>

export const KitItemSchema = z.object({
  catalogId: z.string(),
  quantity: z.number().int().positive(),
  note: z.string().optional(),
})
export type KitItem = z.infer<typeof KitItemSchema>

export const WallSpecSchema = z.object({
  height: z.number().positive().optional(),
  thickness: z.number().positive().optional(),
  plinth: z.number().nonnegative().optional(),
  /** Longueur typique de la cloison de séparation (cm), si connue. */
  length: z.number().positive().optional(),
  setbackFromAisle: z.number().nonnegative().optional(),
  /** Tête de cloison (cm), si connue (ex. VIV MEA). */
  endCapLength: z.number().positive().optional(),
  frameColor: z.string().optional(),
})
export type WallSpec = z.infer<typeof WallSpecSchema>

export const SuperstructureSchema = z.object({
  cornice: z.number().nonnegative().optional(),
  gapToWall: z.number().nonnegative().optional(),
  lightboxHeight: z.number().nonnegative().optional(),
  branding: z.enum(['France', 'ChooseFrance', 'none']).optional(),
})
export type Superstructure = z.infer<typeof SuperstructureSchema>

export const WallMaterialSchema = z.enum([
  'whiteMelamine',
  'whiteMDF',
  'lightWood',
  'rigidPanel',
])
export type WallMaterial = z.infer<typeof WallMaterialSchema>

/**
 * Règles d'un salon Pavillon France (JSON dans /presets).
 * Les champs non documentés pour un salon donné restent optionnels.
 */
export const ShowPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  city: z.string().min(1),
  year: z.number().int(),
  backWall: WallSpecSchema,
  sideWall: WallSpecSchema,
  maxPrintHeight: z.number().positive().optional(),
  bleedCm: z.number().nonnegative().default(5),
  /** Hauteur du pavillon (partie haute), si connue. */
  pavilionHeight: z.number().positive().optional(),
  superstructure: SuperstructureSchema.optional(),
  carpetColor: z.string().optional(),
  wallMaterial: WallMaterialSchema.optional(),
  includedKit: z.record(z.string(), z.array(KitItemSchema)).default({}),
  forbiddenItems: z.array(z.string()).default([]),
  printNaming: z
    .string()
    .default('{COMPANY}_{STAND}_{EMPLACEMENT}_L{W}XHT{H}CM'),
})
export type ShowPreset = z.infer<typeof ShowPresetSchema>

export const OpenSideSchema = z.enum(['front', 'left', 'right', 'back'])
export type OpenSide = z.infer<typeof OpenSideSchema>

/** Typologie d’implantation du stand. */
export const StandTypeSchema = z.enum(['line', 'corner', 'peninsula', 'island'])
export type StandType = z.infer<typeof StandTypeSchema>

export const PrintZoneSchema = z.object({
  id: z.string(),
  face: z.enum(['front', 'back']),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  label: z.string(),
  /** full = suit le mur ; panel = taille fixe (cm). */
  kind: z.enum(['full', 'panel']).default('panel'),
  /** true si clampé hors printableArea au remap. */
  cropped: z.boolean().optional(),
  assetId: z.string().optional(),
  fit: z.enum(['cover', 'contain', 'stretch']).default('cover'),
  offset: z.tuple([z.number(), z.number()]).default([0, 0]),
  scale: z.number().positive().default(1),
})
export type PrintZone = z.infer<typeof PrintZoneSchema>

export const WallSchema = z.object({
  id: z.string(),
  kind: z.enum(['back', 'side', 'storage', 'totem']),
  side: OpenSideSchema.optional(),
  start: z.tuple([z.number(), z.number()]),
  end: z.tuple([z.number(), z.number()]),
  height: z.number().positive(),
  thickness: z.number().positive(),
  material: z.string(),
  printZones: z.array(PrintZoneSchema).default([]),
})
export type Wall = z.infer<typeof WallSchema>

export const PlacedItemFinishSchema = z.enum([
  'alu',
  'black',
  'white',
  'wood',
  'none',
])

/** Objet accroché (cadre, caisson, écran…) — coords locales face mur (cm). */
export const PlacedItemSchema = z.object({
  id: z.string(),
  catalogId: z.string(),
  attachedToWallId: z.string(),
  /** Coin bas-gauche le long du mur (cm). */
  x: z.number(),
  /** Hauteur depuis le sol (cm). */
  y: z.number(),
  /** Rotation dans le plan du mur (degrés). */
  rotation: z.number().default(0),
  /** Overrides dimensions catalogue (cm) — éditables dans l’inspecteur. */
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  depth: z.number().nonnegative().optional(),
  finish: PlacedItemFinishSchema.optional(),
  assetId: z.string().optional(),
  fit: z.enum(['cover', 'contain', 'stretch']).default('contain'),
  offset: z.tuple([z.number(), z.number()]).default([0, 0]),
  scale: z.number().positive().default(1),
  locked: z.boolean().default(false),
  hidden: z.boolean().default(false),
})
export type PlacedItem = z.infer<typeof PlacedItemSchema>

/** Mobilier posé au sol (étape 6) — centre empreinte (x,z), Y=0. */
export const PlacedFurnitureSchema = z.object({
  id: z.string(),
  catalogId: z.string(),
  /** Centre empreinte sol (cm). */
  x: z.number(),
  z: z.number(),
  /** Rotation Y en multiples de 90°. */
  rotationY: z.number().default(0),
  width: z.number().positive().optional(),
  depth: z.number().positive().optional(),
  height: z.number().positive().optional(),
  finish: PlacedItemFinishSchema.optional(),
  locked: z.boolean().default(false),
  hidden: z.boolean().default(false),
})
export type PlacedFurniture = z.infer<typeof PlacedFurnitureSchema>

/** Lumière placée dans le volume stand — centre (x,y,z) cm. */
export const PlacedLightSchema = z.object({
  id: z.string(),
  catalogId: z.string(),
  /** Centre (cm). */
  x: z.number(),
  /** Hauteur depuis le sol (cm). */
  y: z.number().nonnegative(),
  z: z.number(),
  /** Orientation horizontale (degrés). */
  rotationY: z.number().default(0),
  /** Intensité UI 0–100. */
  intensity: z.number().min(0).max(100).default(70),
  /** Température de couleur (Kelvin). */
  kelvin: z.number().min(2000).max(8000).default(4000),
  /** Angle de faisceau (degrés). */
  beamDeg: z.number().positive().max(160).optional(),
  locked: z.boolean().default(false),
  hidden: z.boolean().default(false),
})
export type PlacedLight = z.infer<typeof PlacedLightSchema>

export const StandSchema = z.object({
  number: z.string(),
  widthAxis: z.number().positive(),
  depthAxis: z.number().positive(),
  openSides: z.array(OpenSideSchema),
  walls: z.array(WallSchema),
  placedItems: z.array(PlacedItemSchema).default([]),
  furniture: z.array(PlacedFurnitureSchema).default([]),
  lights: z.array(PlacedLightSchema).default([]),
  company: z.object({
    name: z.string(),
    localName: z.string().optional(),
    logoAssetId: z.string().optional(),
  }),
})
export type Stand = z.infer<typeof StandSchema>
