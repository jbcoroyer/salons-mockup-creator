import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Camera, Scene, WebGLRenderer } from 'three'
import type { Vector3 } from 'three'

type OrbitControlsBridge = {
  enabled?: boolean
  target?: Vector3
  update?: () => void
}

type Bridge = {
  camera: Camera | null
  canvas: HTMLCanvasElement | null
  gl: WebGLRenderer | null
  scene: Scene | null
  controls: OrbitControlsBridge | null
  invalidate: (() => void) | null
}

/** Accès impératif caméra/canvas pour drag & drop, export image et vidéo orbit. */
export const sceneBridge: Bridge = {
  camera: null,
  canvas: null,
  gl: null,
  scene: null,
  controls: null,
  invalidate: null,
}

export function CameraBridge() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const controls = useThree((s) => s.controls)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    sceneBridge.camera = camera
    sceneBridge.canvas = gl.domElement
    sceneBridge.gl = gl
    sceneBridge.scene = scene
    sceneBridge.controls = (controls as OrbitControlsBridge | null) ?? null
    sceneBridge.invalidate = invalidate
    return () => {
      sceneBridge.camera = null
      sceneBridge.canvas = null
      sceneBridge.gl = null
      sceneBridge.scene = null
      sceneBridge.controls = null
      sceneBridge.invalidate = null
    }
  }, [camera, gl, scene, controls, invalidate])

  return null
}
