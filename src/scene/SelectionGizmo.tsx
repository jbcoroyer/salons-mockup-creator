import { TransformControls } from '@react-three/drei'
import { createPortal, useThree } from '@react-three/fiber'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MutableRefObject,
  type RefObject,
} from 'react'
import type { Object3D } from 'three'
import type { TransformControls as TransformControlsImpl } from 'three-stdlib'
import {
  GIZMO_SCREEN_SIZE,
  noteGizmoAxis,
  registerGizmoControls,
  setGizmoBusy,
} from '@/lib/gizmoInteraction'
import { useEditorStore } from '@/store/editorStore'

export type GizmoAxes = {
  showX?: boolean
  showY?: boolean
  showZ?: boolean
}

type Props = {
  /** Objet sélectionné (groupe mesh). */
  object: RefObject<Object3D | null> | MutableRefObject<Object3D | null>
  /** Afficher le gizmo (sélection + non verrouillé). */
  active: boolean
  /** world = sol ; local = face mur. */
  space?: 'world' | 'local'
  axes?: GizmoAxes
  /**
   * Facteur écran TransformControls (~1 = taille normale).
   * Ne pas passer des cm scène — ça explose le gizmo.
   */
  size?: number
  translationSnap?: number
  onDragStart?: () => void
  /** Appelé au relâchement avec l’objet déplacé. */
  onDragEnd: (object: Object3D) => void
}

type AxisHolder = { axis: string | null }

/**
 * Flèches de translation (TransformControls) — Orbit off pendant le drag.
 * Portail sur la scène racine pour éviter le double-transform des groupes mur.
 * Position store : à écrire dans onDragEnd (pas en live).
 */
export function SelectionGizmo({
  object,
  active,
  space = 'world',
  axes,
  size = GIZMO_SCREEN_SIZE,
  translationSnap = 5,
  onDragStart,
  onDragEnd,
}: Props) {
  const setOrbitControlsEnabled = useEditorStore(
    (s) => s.setOrbitControlsEnabled,
  )
  const { controls, scene, gl } = useThree()
  const dragging = useRef(false)
  const tcRef = useRef<TransformControlsImpl>(null)

  const setOrbit = (enabled: boolean) => {
    if (controls && 'enabled' in controls) {
      ;(controls as { enabled: boolean }).enabled = enabled
    }
    setOrbitControlsEnabled(enabled)
  }

  // Enregistre TC + sync axis (hover) avant les handlers R3F des murs
  useLayoutEffect(() => {
    if (!active) {
      registerGizmoControls(null)
      return
    }
    const sync = () => {
      const tc = tcRef.current as unknown as AxisHolder | null
      if (!tc) return
      registerGizmoControls(tc)
      noteGizmoAxis(tc.axis)
    }
    sync()
    const id = window.setInterval(sync, 50)
    const el = gl.domElement
    // Capture : noter l’axe avant le bubble R3F (mur derrière la flèche)
    const onPointerDownCapture = () => {
      sync()
    }
    el.addEventListener('pointerdown', onPointerDownCapture, true)
    return () => {
      window.clearInterval(id)
      el.removeEventListener('pointerdown', onPointerDownCapture, true)
      registerGizmoControls(null)
    }
  }, [active, gl])

  useEffect(
    () => () => {
      if (!dragging.current) return
      dragging.current = false
      setGizmoBusy(false)
      registerGizmoControls(null)
      if (controls && 'enabled' in controls) {
        ;(controls as { enabled: boolean }).enabled = true
      }
      setOrbitControlsEnabled(true)
    },
    [controls, setOrbitControlsEnabled],
  )

  if (!active) return null

  return createPortal(
    <TransformControls
      ref={tcRef}
      object={object as MutableRefObject<Object3D>}
      mode="translate"
      space={space}
      size={size}
      showX={axes?.showX ?? true}
      showY={axes?.showY ?? true}
      showZ={axes?.showZ ?? true}
      translationSnap={translationSnap}
      onChange={() => {
        const tc = tcRef.current as unknown as AxisHolder | null
        noteGizmoAxis(tc?.axis ?? null)
      }}
      onMouseDown={() => {
        const tc = tcRef.current as unknown as AxisHolder | null
        noteGizmoAxis(tc?.axis ?? null)
        dragging.current = true
        setGizmoBusy(true)
        setOrbit(false)
        onDragStart?.()
      }}
      onMouseUp={() => {
        if (!dragging.current) return
        dragging.current = false
        setGizmoBusy(false)
        const obj = object.current
        if (obj) onDragEnd(obj)
        setOrbit(true)
      }}
    />,
    scene,
  )
}
