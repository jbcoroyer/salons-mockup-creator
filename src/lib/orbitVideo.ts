import { Vector2, Vector3, type PerspectiveCamera } from 'three'
import { safeFilename } from '@/lib/projectFile'
import type { OpenCorner } from '@/lib/standGeometry'
import { wallsForOpenCorner } from '@/lib/standGeometry'
import type { OpenSide } from '@/presets'
import { EYE_HEIGHT_CM, isOrthoPreset } from '@/scene/cameraPresets'
import { sceneBridge } from '@/scene/CameraBridge'
import { useEditorStore } from '@/store/editorStore'
import type { CameraMode } from '@/lib/projectTypes'

/** Durée courte par défaut (présentation murs). */
export const ORBIT_VIDEO_DEFAULT_DURATION_SEC = 6

/** FPS cible pour MediaRecorder / captureStream. */
export const ORBIT_VIDEO_DEFAULT_FPS = 30

/** Grand côté max export vidéo (fichier léger, net pour un stand). */
export const ORBIT_VIDEO_MAX_LONG_EDGE = 1920

export type OrbitDurationId = '4s' | '6s' | '8s'

export type OrbitDurationPreset = {
  id: OrbitDurationId
  label: string
  seconds: number
  hint: string
}

export const ORBIT_DURATION_PRESETS: readonly OrbitDurationPreset[] = [
  {
    id: '4s',
    label: '4 s',
    seconds: 4,
    hint: 'Présentation rapide des murs',
  },
  {
    id: '6s',
    label: '6 s',
    seconds: 6,
    hint: 'Rythme showreel — recommandé',
  },
  {
    id: '8s',
    label: '8 s',
    seconds: 8,
    hint: 'Plus lent, chaque mur bien lisible',
  },
] as const

export type OrbitVideoOptions = {
  durationSec?: number
  fps?: number
  /** Grand côté cible ; null = taille canevas. */
  longEdge?: number | null
  filename?: string
  onProgress?: (progress: number) => void
  signal?: AbortSignal
}

export type OrbitVideoResult = {
  blob: Blob
  mime: string
  extension: 'webm' | 'mp4'
  durationSec: number
  width: number
  height: number
}

type OrbitControlsLike = {
  enabled?: boolean
  target?: { set: (x: number, y: number, z: number) => void; copy: (v: Vector3) => void }
  update?: () => void
}

function waitFrames(ms = 120): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, ms)
      })
    })
  })
}

export function clampOrbitDurationSec(value: number): number {
  if (!Number.isFinite(value)) return ORBIT_VIDEO_DEFAULT_DURATION_SEC
  return Math.max(3, Math.min(12, Math.round(value)))
}

export function clampOrbitFps(value: number): number {
  if (!Number.isFinite(value)) return ORBIT_VIDEO_DEFAULT_FPS
  return Math.max(15, Math.min(60, Math.round(value)))
}

/** Pose interpolable : azimut depuis +Z, élévation, rayon relatif, biais look-at. */
export type PresentationKeyframe = {
  /** Position sur la timeline 0→1 (doit être croissante). */
  t: number
  /** Azimut caméra (rad) : 0 = +Z (dos), π = −Z (allée). */
  az: number
  /** Élévation (rad), ~0.12–0.38 pour un rendu produit. */
  elev: number
  /** Multiplicateur de distance (1 = rayon de base). */
  radiusScale: number
  /** Biais look-at horizontal (cm), vers le mur mis en valeur. */
  lookX: number
  lookZ: number
}

export type PresentationSample = {
  position: [number, number, number]
  lookAt: [number, number, number]
}

export type PresentationPathContext = {
  widthCm: number
  depthCm: number
  openCorner: OpenCorner
  extra?: number
  wallHeightsCm?: number[]
}

/** Ease cubic in-out (accélération / freinage showreel). */
export function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

/** Smoothstep hermite — transitions douces entre keyframes. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/**
 * Azimut « face utile » pour regarder l’intérieur d’un mur depuis l’allée.
 * Reste côté ouverture — pas derrière le panneau.
 */
export function wallFeatureAzimuth(side: OpenSide): number {
  switch (side) {
    case 'back':
      return Math.PI
    case 'front':
      return 0
    case 'left':
      return Math.PI * 1.28
    case 'right':
      return Math.PI * 0.72
    default:
      return Math.PI
  }
}

/** Arc utile (allée / ouverture) pour un OpenCorner — évite le dos mort. */
export function presentationArcForCorner(corner: OpenCorner): {
  startAz: number
  endAz: number
  settleAz: number
} {
  switch (corner) {
    case 'front-left':
      // Ouverture avant-gauche : reste dans le quadrant −X/−Z
      return {
        startAz: Math.PI * 1.42,
        endAz: Math.PI * 0.92,
        settleAz: Math.PI * 1.18,
      }
    case 'back-right':
      return {
        startAz: Math.PI * 0.08,
        endAz: Math.PI * 0.58,
        settleAz: Math.PI * 0.32,
      }
    case 'back-left':
      return {
        startAz: -Math.PI * 0.08,
        endAz: -Math.PI * 0.58,
        settleAz: -Math.PI * 0.32,
      }
    case 'none':
      // U ouvert façade : balayage gauche → fond → droite, sans tourner derrière
      return {
        startAz: Math.PI * 1.38,
        endAz: Math.PI * 0.62,
        settleAz: Math.PI * 0.88,
      }
    case 'front-right':
    default:
      // L classique : ouverture avant-droite, murs fond + gauche
      return {
        startAz: Math.PI * 1.22,
        endAz: Math.PI * 0.58,
        settleAz: Math.PI * 0.78,
      }
  }
}

function lookBiasForSide(
  side: OpenSide,
  halfW: number,
  halfD: number,
): { lookX: number; lookZ: number } {
  const bx = halfW * 0.28
  const bz = halfD * 0.28
  switch (side) {
    case 'back':
      return { lookX: 0, lookZ: bz }
    case 'front':
      return { lookX: 0, lookZ: -bz }
    case 'left':
      return { lookX: -bx, lookZ: 0 }
    case 'right':
      return { lookX: bx, lookZ: 0 }
    default:
      return { lookX: 0, lookZ: 0 }
  }
}

/**
 * Keyframes présentation : plan large → chaque mur utile (avec tenue) → volume 3/4.
 * Ordre des murs : sens du balayage allée (gauche→fond→droite quand pertinent).
 */
export function buildPresentationKeyframes(
  corner: OpenCorner,
  widthCm: number,
  depthCm: number,
): PresentationKeyframe[] {
  const halfW = widthCm / 2
  const halfD = depthCm / 2
  const walls = wallsForOpenCorner(corner)
  const arc = presentationArcForCorner(corner)

  const ordered = orderWallsForSweep(walls, arc.startAz, arc.endAz)
  const n = ordered.length
  // Timeline : intro 14 % · murs ~68 % · outro 18 %
  const introEnd = 0.14
  const wallsStart = 0.16
  const wallsEnd = 0.82
  const outroStart = 0.84

  const keys: PresentationKeyframe[] = [
    {
      t: 0,
      az: arc.startAz,
      elev: 0.3,
      radiusScale: 1.12,
      lookX: 0,
      lookZ: 0,
    },
    {
      t: introEnd,
      az: lerp(arc.startAz, wallFeatureAzimuth(ordered[0]!), 0.35),
      elev: 0.22,
      radiusScale: 1.02,
      lookX: 0,
      lookZ: 0,
    },
  ]

  ordered.forEach((side, i) => {
    const span = (wallsEnd - wallsStart) / Math.max(1, n)
    const holdStart = wallsStart + i * span
    const holdMid = holdStart + span * 0.38
    const holdEnd = holdStart + span * 0.72
    const az = wallFeatureAzimuth(side)
    // Légère attraction vers l’arc utile si le mur « face » sortirait trop
    const azClamped = clampAzimuthTowardArc(az, arc.startAz, arc.endAz)
    const bias = lookBiasForSide(side, halfW, halfD)
    keys.push(
      {
        t: holdStart,
        az: azClamped,
        elev: 0.155,
        radiusScale: 0.92,
        lookX: bias.lookX * 0.6,
        lookZ: bias.lookZ * 0.6,
      },
      {
        t: holdMid,
        az: azClamped,
        elev: 0.145,
        radiusScale: 0.88,
        lookX: bias.lookX,
        lookZ: bias.lookZ,
      },
      {
        t: holdEnd,
        az: azClamped,
        elev: 0.15,
        radiusScale: 0.9,
        lookX: bias.lookX * 0.75,
        lookZ: bias.lookZ * 0.75,
      },
    )
  })

  keys.push(
    {
      t: outroStart,
      az: lerp(
        wallFeatureAzimuth(ordered[n - 1]!),
        arc.settleAz,
        0.55,
      ),
      elev: 0.24,
      radiusScale: 1.05,
      lookX: 0,
      lookZ: 0,
    },
    {
      t: 1,
      az: arc.settleAz,
      elev: 0.34,
      radiusScale: 1.18,
      lookX: 0,
      lookZ: 0,
    },
  )

  return keys.sort((a, b) => a.t - b.t)
}

/** Trie les murs selon la proximité azimutale le long du balayage. */
export function orderWallsForSweep(
  walls: OpenSide[],
  startAz: number,
  endAz: number,
): OpenSide[] {
  const mid = lerp(startAz, endAz, 0.5)
  return [...walls].sort((a, b) => {
    const da = Math.abs(shortestAngleDelta(wallFeatureAzimuth(a), mid))
    const db = Math.abs(shortestAngleDelta(wallFeatureAzimuth(b), mid))
    // Plus proche du début du balayage d’abord
    const sa = Math.abs(shortestAngleDelta(wallFeatureAzimuth(a), startAz))
    const sb = Math.abs(shortestAngleDelta(wallFeatureAzimuth(b), startAz))
    if (Math.abs(sa - sb) > 0.05) return sa - sb
    return da - db
  })
}

function shortestAngleDelta(from: number, to: number): number {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return d
}

function clampAzimuthTowardArc(
  az: number,
  startAz: number,
  endAz: number,
): number {
  // Projette légèrement vers le milieu de l’arc si hors zone utile
  const mid = lerp(startAz, endAz, 0.5)
  const halfSpan =
    Math.abs(shortestAngleDelta(startAz, endAz)) / 2 + 0.35
  const delta = shortestAngleDelta(mid, az)
  if (Math.abs(delta) <= halfSpan) return az
  return mid + Math.sign(delta) * halfSpan
}

function sampleKeyframes(
  keys: PresentationKeyframe[],
  progress: number,
): PresentationKeyframe {
  const t = Math.min(1, Math.max(0, progress))
  if (keys.length === 0) {
    return {
      t: 0,
      az: Math.PI,
      elev: 0.2,
      radiusScale: 1,
      lookX: 0,
      lookZ: 0,
    }
  }
  if (t <= keys[0]!.t) return { ...keys[0]! }
  const last = keys[keys.length - 1]!
  if (t >= last.t) return { ...last }

  let i = 0
  while (i < keys.length - 1 && keys[i + 1]!.t < t) i += 1
  const a = keys[i]!
  const b = keys[i + 1]!
  const local = smoothstep(a.t, b.t, t)
  const eased = easeInOutCubic(local)
  // Interpolation d’angle par plus court chemin
  const az = a.az + shortestAngleDelta(a.az, b.az) * eased
  return {
    t,
    az,
    elev: lerp(a.elev, b.elev, eased),
    radiusScale: lerp(a.radiusScale, b.radiusScale, eased),
    lookX: lerp(a.lookX, b.lookX, eased),
    lookZ: lerp(a.lookZ, b.lookZ, eased),
  }
}

export function orbitLookTargetY(wallHeightsCm: number[]): number {
  const fromWalls =
    wallHeightsCm.length > 0
      ? Math.max(...wallHeightsCm.map((h) => h * 0.35))
      : 90
  return Math.min(EYE_HEIGHT_CM, Math.max(90, fromWalls))
}

/**
 * Échantillon présentation motion-design (murs utiles, easing, pas de 360° brut).
 * `progress` 0 → 1 = début plan large → passages murs → volume final.
 */
export function presentationCameraSample(
  progress: number,
  ctx: PresentationPathContext,
): PresentationSample {
  const extra = ctx.extra ?? 0
  const keys = buildPresentationKeyframes(
    ctx.openCorner,
    ctx.widthCm,
    ctx.depthCm,
  )
  // Progress linéaire sur la timeline : les tenues murs restent proportionnelles
  // (l’easing vit entre keyframes via smoothstep + easeInOutCubic).
  const pose = sampleKeyframes(keys, Math.min(1, Math.max(0, progress)))
  const baseRadius =
    Math.max(ctx.widthCm, ctx.depthCm) * 0.95 + 380 + extra
  const radius = baseRadius * pose.radiusScale
  const r = radius * Math.cos(pose.elev)
  const y = Math.max(165, radius * Math.sin(pose.elev))
  const targetY = orbitLookTargetY(ctx.wallHeightsCm ?? [])
  return {
    position: [r * Math.sin(pose.az), y, r * Math.cos(pose.az)],
    lookAt: [pose.lookX, targetY, pose.lookZ],
  }
}

/**
 * @deprecated Conservé pour compat tests / appels legacy — délègue à la présentation
 * « façade ouverte » (pas un tour 360°).
 */
export function orbitCameraPosition(
  progress: number,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  return presentationCameraSample(progress, {
    widthCm,
    depthCm,
    openCorner: 'none',
    extra,
  }).position
}

/** MIME MediaRecorder supporté (WebM VP9/VP8 en priorité). */
export function pickRecorderMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ]
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime
    } catch {
      // ignore
    }
  }
  return 'video/webm'
}

export function extensionForRecorderMime(mime: string): 'webm' | 'mp4' {
  return mime.toLowerCase().includes('mp4') ? 'mp4' : 'webm'
}

export function resolveOrbitVideoSize(
  canvasWidth: number,
  canvasHeight: number,
  longEdge: number | null = 1280,
): { width: number; height: number } {
  const srcW = Math.max(1, Math.round(canvasWidth))
  const srcH = Math.max(1, Math.round(canvasHeight))
  if (longEdge == null) {
    return { width: srcW, height: srcH }
  }
  const edge = Math.max(
    640,
    Math.min(ORBIT_VIDEO_MAX_LONG_EDGE, Math.round(longEdge)),
  )
  const aspect = srcW / srcH
  if (aspect >= 1) {
    return {
      width: edge,
      height: Math.max(1, Math.round(edge / aspect)),
    }
  }
  return {
    width: Math.max(1, Math.round(edge * aspect)),
    height: edge,
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000)
}

export function canRecordOrbitVideo(): boolean {
  return Boolean(
    sceneBridge.canvas &&
      sceneBridge.gl &&
      sceneBridge.scene &&
      sceneBridge.camera &&
      pickRecorderMimeType(),
  )
}

/**
 * Enregistre un tour caméra autour du stand et renvoie un Blob vidéo.
 * Désactive temporairement OrbitControls ; restaure la vue ensuite.
 */
export async function recordOrbitVideo(
  options: OrbitVideoOptions = {},
): Promise<OrbitVideoResult | null> {
  const { canvas, gl, scene, camera, controls, invalidate } = sceneBridge
  if (!canvas || !gl || !scene || !camera) return null

  const mime = pickRecorderMimeType()
  if (!mime) return null

  const durationSec = clampOrbitDurationSec(
    options.durationSec ?? ORBIT_VIDEO_DEFAULT_DURATION_SEC,
  )
  const fps = clampOrbitFps(options.fps ?? ORBIT_VIDEO_DEFAULT_FPS)
  const longEdge =
    options.longEdge === undefined ? 1280 : options.longEdge

  const store = useEditorStore.getState()
  const prevMode: CameraMode = store.cameraMode
  const prevOrbitEnabled = store.orbitControlsEnabled
  const stand = store.stand
  const extra = store.showUpperStructure ? 140 : 0
  const wallHeightsCm = stand.walls.map((w) => w.height)
  const targetY = orbitLookTargetY(wallHeightsCm)
  const pathCtx: PresentationPathContext = {
    widthCm: stand.widthAxis,
    depthCm: stand.depthAxis,
    openCorner: store.openCorner,
    extra,
    wallHeightsCm,
  }

  const cssW = canvas.clientWidth || canvas.width || 1280
  const cssH = canvas.clientHeight || canvas.height || 720
  const target = resolveOrbitVideoSize(cssW, cssH, longEdge)

  const prevPos = camera.position.clone()
  const prevQuat = camera.quaternion.clone()
  const prevTarget = new Vector3(0, targetY, 0)
  const ctrl = controls as OrbitControlsLike | null
  if (ctrl?.target) {
    prevTarget.set(
      (ctrl.target as Vector3).x,
      (ctrl.target as Vector3).y,
      (ctrl.target as Vector3).z,
    )
  }

  const prevSize = new Vector2()
  gl.getSize(prevSize)
  const prevPR = gl.getPixelRatio()
  const resized =
    target.width !== Math.round(prevSize.x) ||
    target.height !== Math.round(prevSize.y)

  try {
    if (isOrthoPreset(prevMode)) {
      store.setCameraMode('aisle')
      await waitFrames(200)
    } else {
      await waitFrames(60)
    }

    store.setOrbitControlsEnabled(false)
    if (ctrl && 'enabled' in ctrl) ctrl.enabled = false

    if (resized) {
      gl.setPixelRatio(1)
      gl.setSize(target.width, target.height, false)
      const persp =
        'isPerspectiveCamera' in camera &&
        (camera as PerspectiveCamera).isPerspectiveCamera
          ? (camera as PerspectiveCamera)
          : null
      if (persp) {
        persp.aspect = target.width / target.height
        persp.updateProjectionMatrix()
      }
    }

    const liveCamera = sceneBridge.camera
    if (!liveCamera) return null

    const stream = canvas.captureStream(fps)
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 6_000_000,
    })
    const chunks: Blob[] = []
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data)
    }

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const baseMime = mime.split(';')[0] || 'video/webm'
        resolve(new Blob(chunks, { type: baseMime }))
      }
      recorder.onerror = () => {
        reject(new Error('Échec de l’enregistrement vidéo'))
      }
    })

    recorder.start(100)
    const startedAt = performance.now()

    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        try {
          if (recorder.state !== 'inactive') recorder.stop()
        } catch {
          // ignore
        }
        reject(new DOMException('Aborted', 'AbortError'))
      }
      if (options.signal?.aborted) {
        onAbort()
        return
      }
      options.signal?.addEventListener('abort', onAbort, { once: true })

      const tick = () => {
        if (options.signal?.aborted) return
        const elapsed = (performance.now() - startedAt) / 1000
        const progress = Math.min(1, elapsed / durationSec)
        const cam = sceneBridge.camera
        if (!cam) {
          reject(new Error('Caméra indisponible'))
          return
        }
        const sample = presentationCameraSample(progress, pathCtx)
        const [x, y, z] = sample.position
        const [lx, ly, lz] = sample.lookAt
        cam.position.set(x, y, z)
        cam.lookAt(lx, ly, lz)
        cam.updateMatrixWorld()
        if (ctrl?.target) {
          ctrl.target.set(lx, ly, lz)
        }
        invalidate?.()
        options.onProgress?.(progress)

        if (progress >= 1) {
          options.signal?.removeEventListener('abort', onAbort)
          window.setTimeout(() => {
            try {
              if (recorder.state !== 'inactive') recorder.stop()
            } catch {
              // ignore
            }
            resolve()
          }, 100)
          return
        }
        window.requestAnimationFrame(tick)
      }
      window.requestAnimationFrame(tick)
    })

    const blob = await stopped
    stream.getTracks().forEach((t) => t.stop())

    const extension = extensionForRecorderMime(mime)
    return {
      blob,
      mime: blob.type || mime.split(';')[0] || 'video/webm',
      extension,
      durationSec,
      width: target.width,
      height: target.height,
    }
  } finally {
    try {
      gl.setPixelRatio(prevPR)
      gl.setSize(prevSize.x, prevSize.y, false)
      const cam = sceneBridge.camera
      const persp =
        cam &&
        'isPerspectiveCamera' in cam &&
        (cam as PerspectiveCamera).isPerspectiveCamera
          ? (cam as PerspectiveCamera)
          : null
      if (persp) {
        persp.aspect = prevSize.x / Math.max(1, prevSize.y)
        persp.updateProjectionMatrix()
      }
      if (cam) {
        cam.position.copy(prevPos)
        cam.quaternion.copy(prevQuat)
        cam.updateMatrixWorld()
      }
      if (ctrl?.target) {
        ctrl.target.copy(prevTarget)
        ctrl.update?.()
      }
      invalidate?.()
    } catch (err) {
      console.warn('[orbitVideo] restore failed', err)
    }
    useEditorStore.getState().setOrbitControlsEnabled(prevOrbitEnabled)
    if (ctrl && 'enabled' in ctrl) ctrl.enabled = prevOrbitEnabled
    if (isOrthoPreset(prevMode)) {
      useEditorStore.getState().setCameraMode(prevMode)
    }
  }
}

/** Enregistre puis télécharge le fichier. */
export async function exportOrbitVideo(
  options: OrbitVideoOptions = {},
): Promise<boolean> {
  const result = await recordOrbitVideo(options)
  if (!result || result.blob.size === 0) return false
  const base = safeFilename(options.filename ?? 'stand-orbit')
  downloadBlob(result.blob, `${base}-orbit.${result.extension}`)
  return true
}
