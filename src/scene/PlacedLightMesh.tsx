import { useCursor } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Object3D, SpotLight as ThreeSpotLight } from 'three'
import { DoubleSide } from 'three'
import { getCatalogLight, type CatalogLight } from '@/catalog/lights'
import { hitFloorAtClient } from '@/lib/dropOnFloor'
import { kelvinToHex } from '@/lib/kelvin'
import { lightRenderPower } from '@/lib/lightPlacement'
import type { PlacedLight } from '@/presets'
import { useEditorStore } from '@/store/editorStore'

const EMPTY: PlacedLight[] = []

/** Cône de faisceau visible (apex au spot → sol / mur). */
function BeamCone({
  angle,
  length,
  color,
  opacity,
}: {
  angle: number
  length: number
  color: string
  opacity: number
}) {
  const radius = Math.max(4, length * Math.tan(angle))
  return (
    <mesh
      position={[0, -length / 2, length * 0.08]}
      rotation={[Math.PI + 0.12, 0, 0]}
      renderOrder={2}
    >
      <coneGeometry args={[radius, length, 28, 1, true]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        side={DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function AimedSpot({
  position,
  targetLocal,
  power,
  angle,
  color,
  distance,
  castShadow = false,
}: {
  position: [number, number, number]
  targetLocal: [number, number, number]
  power: number
  angle: number
  color: string
  distance: number
  castShadow?: boolean
}) {
  const lightRef = useRef<ThreeSpotLight>(null)
  const targetRef = useRef<Object3D>(null)

  useLayoutEffect(() => {
    const light = lightRef.current
    const tgt = targetRef.current
    if (!light || !tgt) return
    light.target = tgt
    tgt.updateMatrixWorld(true)
    light.updateMatrixWorld(true)
  })

  return (
    <>
      <spotLight
        ref={lightRef}
        position={position}
        power={power}
        angle={angle}
        penumbra={0.28}
        distance={distance}
        decay={1.05}
        color={color}
        castShadow={castShadow}
        shadow-mapSize={castShadow ? [1024, 1024] : undefined}
        shadow-bias={-0.00018}
        shadow-normalBias={0.55}
      />
      <object3D ref={targetRef} position={targetLocal} />
    </>
  )
}

function FixtureVisual({
  cat,
  color,
  emissiveBoost,
}: {
  cat: CatalogLight
  color: string
  emissiveBoost: number
}) {
  const w = cat.width
  const d = cat.depth
  const h = cat.height

  if (cat.kind === 'led') {
    return (
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color="#e8e4dc"
          emissive={color}
          emissiveIntensity={0.7 + emissiveBoost * 2.2}
          roughness={0.4}
          metalness={0.08}
          toneMapped={false}
        />
      </mesh>
    )
  }

  if (cat.kind === 'recessed') {
    return (
      <group>
        <mesh>
          <cylinderGeometry args={[w / 2, w / 2 + 0.8, h, 16]} />
          <meshStandardMaterial
            color="#3a4048"
            roughness={0.5}
            metalness={0.35}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -h / 2 + 0.2, 0]}>
          <circleGeometry args={[w / 2 - 1.2, 20]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.65 + emissiveBoost * 1.6}
            toneMapped={false}
            roughness={0.4}
          />
        </mesh>
      </group>
    )
  }

  if (cat.kind === 'pendant') {
    return (
      <group>
        <mesh position={[0, h * 0.35, 0]}>
          <cylinderGeometry args={[0.6, 0.6, h * 0.7, 8]} />
          <meshStandardMaterial color="#5a5550" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, -h * 0.15, 0]}>
          <sphereGeometry args={[w / 2.4, 20, 16]} />
          <meshStandardMaterial
            color="#f2efe8"
            emissive={color}
            emissiveIntensity={0.55 + emissiveBoost * 1.4}
            roughness={0.55}
            toneMapped={false}
          />
        </mesh>
      </group>
    )
  }

  // spot / wash — boîtier + lentille
  return (
    <group>
      <mesh rotation={[Math.PI / 5, 0, 0]}>
        <cylinderGeometry args={[w / 3, w / 2.2, h, 14]} />
        <meshStandardMaterial
          color="#2f343a"
          roughness={0.45}
          metalness={0.4}
        />
      </mesh>
      <mesh rotation={[Math.PI / 5, 0, 0]} position={[0, -h * 0.35, h * 0.15]}>
        <circleGeometry args={[w / 2.6, 18]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.7 + emissiveBoost * 1.8}
          toneMapped={false}
          roughness={0.35}
        />
      </mesh>
    </group>
  )
}

function LightPiece({
  item,
  castShadow = false,
}: {
  item: PlacedLight
  castShadow?: boolean
}) {
  const selected = useEditorStore((s) => s.selectedLightId === item.id)
  const selectLight = useEditorStore((s) => s.selectLight)
  const moveSelectedLight = useEditorStore((s) => s.moveSelectedLight)
  const setOrbitControlsEnabled = useEditorStore(
    (s) => s.setOrbitControlsEnabled,
  )
  const { camera, gl, controls } = useThree()
  const [hover, setHover] = useState(false)
  const dragRef = useRef<{
    startX: number
    startZ: number
    origX: number
    origZ: number
  } | null>(null)

  const cat = getCatalogLight(item.catalogId)
  const color = useMemo(() => kelvinToHex(item.kelvin), [item.kelvin])
  const intensityPct = item.intensity
  const emissiveBoost = intensityPct / 100

  const setOrbit = (enabled: boolean) => {
    if (controls && 'enabled' in controls) {
      ;(controls as { enabled: boolean }).enabled = enabled
    }
    setOrbitControlsEnabled(enabled)
  }

  const endDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setOrbit(true)
  }

  useEffect(
    () => () => {
      if (!dragRef.current) return
      dragRef.current = null
      if (controls && 'enabled' in controls) {
        ;(controls as { enabled: boolean }).enabled = true
      }
      setOrbitControlsEnabled(true)
    },
    [controls, setOrbitControlsEnabled],
  )

  useCursor(hover && !item.locked)

  if (!cat || item.hidden) return null

  const rotY = ((item.rotationY ?? 0) * Math.PI) / 180
  const beamDeg = item.beamDeg ?? cat.defaultBeamDeg
  const beamRad = ((beamDeg / 2) * Math.PI) / 180
  const powerLm = lightRenderPower(cat.kind, intensityPct)
  const coneLen = Math.min(item.y * 0.95, cat.kind === 'wash' ? 280 : 220)
  const coneOpacity = Math.min(
    0.42,
    0.1 + (intensityPct / 100) * 0.28 + (selected ? 0.08 : 0),
  )

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectLight(item.id)
    if (item.locked) return

    const hit = hitFloorAtClient(
      e.nativeEvent.clientX,
      e.nativeEvent.clientY,
      gl.domElement,
      camera,
    )
    if (!hit) return

    dragRef.current = {
      startX: hit.x,
      startZ: hit.z,
      origX: item.x,
      origZ: item.z,
    }
    setOrbit(false)

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return
      const next = hitFloorAtClient(
        ev.clientX,
        ev.clientY,
        gl.domElement,
        camera,
      )
      if (!next) return
      moveSelectedLight(
        dragRef.current.origX + (next.x - dragRef.current.startX),
        dragRef.current.origZ + (next.z - dragRef.current.startZ),
      )
    }

    const finishDrag = () => {
      endDrag()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
  }

  const usesSpot =
    cat.kind === 'spot' || cat.kind === 'wash' || cat.kind === 'recessed'

  /** Aimé : wash plus vers le mur, spots / canettes vers le sol. */
  const targetLocal: [number, number, number] =
    cat.kind === 'wash'
      ? [0, -Math.min(item.y * 0.85, 200), 90]
      : [0, -Math.min(item.y * 0.9, 210), 28]

  const spotDistance =
    cat.kind === 'wash'
      ? Math.max(520, item.y * 2.4)
      : Math.max(420, item.y * 2.1)

  return (
    <group
      position={[item.x, item.y, item.z]}
      rotation={[0, rotY, 0]}
      onPointerDown={onPointerDown}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHover(true)
      }}
      onPointerOut={() => setHover(false)}
    >
      <FixtureVisual
        cat={cat}
        color={color}
        emissiveBoost={emissiveBoost}
      />

      {/* Hitbox généreuse */}
      <mesh userData={{ lightHitTarget: true }}>
        <boxGeometry
          args={[
            Math.max(cat.width, 16),
            Math.max(cat.height, 16),
            Math.max(cat.depth, 16),
          ]}
        />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {usesSpot ? (
        <>
          <AimedSpot
            position={[0, 0, 0]}
            targetLocal={targetLocal}
            power={powerLm}
            angle={beamRad}
            color={color}
            distance={spotDistance}
            castShadow={castShadow}
          />
          {selected && intensityPct > 0 ? (
            <BeamCone
              angle={beamRad}
              length={coneLen}
              color={color}
              opacity={coneOpacity}
            />
          ) : null}
        </>
      ) : (
        <pointLight
          power={powerLm * (cat.kind === 'led' ? 0.9 : 0.85)}
          distance={
            cat.kind === 'led' ? Math.max(380, cat.width * 2.8) : 580
          }
          decay={1.05}
          color={color}
          castShadow={false}
        />
      )}

      {selected ? (
        <mesh position={[0, -item.y + 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[14, 17, 28]} />
          <meshBasicMaterial color="#d97706" transparent opacity={0.9} />
        </mesh>
      ) : null}

      {/* Gizmo axes X / Z (sélection) */}
      {selected && !item.locked ? (
        <group position={[0, -8, 0]}>
          <mesh position={[22, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[3, 10, 8]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
          <mesh position={[0, 0, 22]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[3, 10, 8]} />
            <meshBasicMaterial color="#2563eb" />
          </mesh>
        </group>
      ) : null}
    </group>
  )
}

/** Lumières placées par l’utilisateur (onglet Lumières). */
export function StandUserLights() {
  const lights = useEditorStore((s) => s.stand.lights ?? EMPTY)
  const selectedLightId = useEditorStore((s) => s.selectedLightId)
  const shadowIds = (() => {
    const spots = lights.filter((it) => {
      const cat = getCatalogLight(it.catalogId)
      return (
        cat &&
        (cat.kind === 'spot' || cat.kind === 'wash' || cat.kind === 'recessed')
      )
    })
    const ids: string[] = []
    if (selectedLightId && spots.some((s) => s.id === selectedLightId)) {
      ids.push(selectedLightId)
    }
    for (const s of spots) {
      if (ids.length >= 2) break
      if (!ids.includes(s.id)) ids.push(s.id)
    }
    return new Set(ids)
  })()

  return (
    <group>
      {lights.map((it) => (
        <LightPiece
          key={it.id}
          item={it}
          castShadow={shadowIds.has(it.id)}
        />
      ))}
    </group>
  )
}
