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
  height: z.number().positive(),
  thickness: z.number().positive(),
  plinth: z.number().nonnegative().optional(),
  /** Longueur typique de la cloison de séparation (cm), si connue. */
  length: z.number().positive().optional(),
  setbackFromAisle: z.number().nonnegative().optional(),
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
  maxPrintHeight: z.number().positive(),
  bleedCm: z.number().nonnegative().default(5),
  /** Hauteur du pavillon (partie haute), si connue. */
  pavilionHeight: z.number().positive().optional(),
  superstructure: SuperstructureSchema.optional(),
  carpetColor: z.string().min(1),
  wallMaterial: WallMaterialSchema,
  includedKit: z.record(z.string(), z.array(KitItemSchema)).default({}),
  forbiddenItems: z.array(z.string()).default([]),
  printNaming: z.string().min(1),
})
export type ShowPreset = z.infer<typeof ShowPresetSchema>
