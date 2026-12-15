import { Vector2, Vector3, type PerspectiveCamera } from 'three'
import { safeFilename } from '@/lib/projectFile'
import { EYE_HEIGHT_CM, isOrthoPreset } from '@/scene/cameraPresets'
import { sceneBridge } from '@/scene/CameraBridge'
import { useEditorStore } from '@/store/editorStore'
import type { CameraMode } from '@/lib/projectTypes'

/** Durée courte par défaut (tour d’un tour). */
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
    hint: 'Tour rapide autour du stand',
  },
  {
    id: '6s',
    label: '6 s',
    seconds: 6,
    hint: 'Court — recommandé pour une présentation',
  },
  {
    id: '8s',
    label: '8 s',
    seconds: 8,
    hint: 'Tour un peu plus lent',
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

/**
 * Position caméra pour un tour orbit autour du centre du stand.
 * `progress` 0 → 1 = un tour complet (sens horaire vu du dessus).
 */
export function orbitCameraPosition(
  progress: number,
  widthCm: number,
  depthCm: number,
  extra = 0,
): [number, number, number] {
  const t = ((progress % 1) + 1) % 1
  const elev = Math.PI * 0.18
  const radius = Math.max(widthCm, depthCm) * 1.05 + 420 + extra
  const r = radius * Math.cos(elev)
  const y = Math.max(180, radius * Math.sin(elev))
  const az = t * Math.PI * 2 - Math.PI * 0.25
  return [r * Math.sin(az), y, r * Math.cos(az)]
}

export function orbitLookTargetY(wallHeightsCm: number[]): number {
  const fromWalls =
    wallHeightsCm.length > 0
      ? Math.max(...wallHeightsCm.map((h) => h * 0.35))
      : 90
  return Math.min(EYE_HEIGHT_CM, Math.max(90, fromWalls))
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
  const targetY = orbitLookTargetY(stand.walls.map((w) => w.height))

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
        const [x, y, z] = orbitCameraPosition(
          progress,
          stand.widthAxis,
          stand.depthAxis,
          extra,
        )
        cam.position.set(x, y, z)
        cam.lookAt(0, targetY, 0)
        cam.updateMatrixWorld()
        if (ctrl?.target) {
          ctrl.target.set(0, targetY, 0)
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
