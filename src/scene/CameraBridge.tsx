import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Camera } from 'three'

type Bridge = {
  camera: Camera | null
  canvas: HTMLCanvasElement | null
}

/** Accès impératif caméra/canvas pour le drag & drop HTML → raycast. */
export const sceneBridge: Bridge = {
  camera: null,
  canvas: null,
}

export function CameraBridge() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    sceneBridge.camera = camera
    sceneBridge.canvas = gl.domElement
    return () => {
      sceneBridge.camera = null
      sceneBridge.canvas = null
    }
  }, [camera, gl])

  return null
}
