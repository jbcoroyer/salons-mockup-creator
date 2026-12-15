import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Camera, Scene, WebGLRenderer } from 'three'

type Bridge = {
  camera: Camera | null
  canvas: HTMLCanvasElement | null
  gl: WebGLRenderer | null
  scene: Scene | null
}

/** Accès impératif caméra/canvas pour drag & drop et export PNG. */
export const sceneBridge: Bridge = {
  camera: null,
  canvas: null,
  gl: null,
  scene: null,
}

export function CameraBridge() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    sceneBridge.camera = camera
    sceneBridge.canvas = gl.domElement
    sceneBridge.gl = gl
    sceneBridge.scene = scene
    return () => {
      sceneBridge.camera = null
      sceneBridge.canvas = null
      sceneBridge.gl = null
      sceneBridge.scene = null
    }
  }, [camera, gl, scene])

  return null
}
