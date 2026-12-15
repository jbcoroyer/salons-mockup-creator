/**
 * Exporte le catalogue mobilier Business France en GLB (1u = 1 cm).
 * Géométries procédurales — blanc stratifié / chrome / verre — cotes guide VIV Asia 2027.
 * Licence : original IDENA / projet (pas de assets tiers).
 *
 * Usage: node scripts/export-bf-furniture-glb.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

/** Polyfill Node : GLTFExporter binary lit le Blob via FileReader. */
if (typeof globalThis.FileReader === 'undefined') {
  class FileReaderPolyfill {
    result = null
    onload = null
    onloadend = null
    onerror = null
    readAsArrayBuffer(blob) {
      Promise.resolve(blob.arrayBuffer())
        .then((buf) => {
          this.result = buf
          this.onload?.({ target: this })
          this.onloadend?.({ target: this })
        })
        .catch((err) => {
          this.onerror?.(err)
        })
    }
  }
  globalThis.FileReader = FileReaderPolyfill
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.resolve(__dirname, '../public/models/furniture')

const WHITE = 0xf4f2ed
const CHROME = 0xc5cad0
const WOOD = 0xc4a574
const GLASS = 0xd8e8f2
const FRAME = 0xe8e6e1

function matBody(color = WHITE) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.58,
    metalness: 0.04,
    envMapIntensity: 0.22,
  })
}
function matChrome() {
  return new THREE.MeshStandardMaterial({
    color: CHROME,
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 0.55,
  })
}
function matWood() {
  return new THREE.MeshStandardMaterial({
    color: WOOD,
    roughness: 0.7,
    metalness: 0.02,
    envMapIntensity: 0.15,
  })
}
function matGlass(opacity = 0.28) {
  return new THREE.MeshStandardMaterial({
    color: GLASS,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity,
    depthWrite: false,
    envMapIntensity: 0.4,
  })
}
function matFrame() {
  return new THREE.MeshStandardMaterial({
    color: FRAME,
    roughness: 0.5,
    metalness: 0.08,
    envMapIntensity: 0.2,
  })
}
function matLed() {
  return new THREE.MeshStandardMaterial({
    color: 0xfff8e8,
    emissive: 0xffe9b0,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  })
}

function add(parent, geo, material, pos, rot) {
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (pos) mesh.position.set(pos[0], pos[1], pos[2])
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2])
  parent.add(mesh)
  return mesh
}

function pedestalTable(w, h) {
  const g = new THREE.Group()
  const r = w / 2
  const topT = Math.max(2.2, Math.min(3.2, h * 0.035))
  const baseR = r * 0.42
  const baseT = 2.2
  const poleR = Math.max(2.2, r * 0.07)
  const poleH = Math.max(h - topT - baseT, 10)
  const chrome = matChrome()
  const body = matBody()
  add(g, new THREE.CylinderGeometry(baseR, baseR * 1.05, baseT, 48), chrome, [
    0,
    baseT / 2,
    0,
  ])
  add(
    g,
    new THREE.CylinderGeometry(poleR, poleR * 1.05, poleH, 24),
    chrome,
    [0, baseT + poleH / 2, 0],
  )
  // Collier sous plateau
  add(
    g,
    new THREE.CylinderGeometry(poleR * 1.8, poleR * 1.4, 1.6, 24),
    chrome,
    [0, h - topT - 0.8, 0],
  )
  add(g, new THREE.CylinderGeometry(r, r, topT, 64), body, [
    0,
    h - topT / 2,
    0,
  ])
  // Chanfrein plateau
  add(
    g,
    new THREE.TorusGeometry(r - 0.6, 0.55, 8, 48),
    body,
    [0, h - topT / 2, 0],
    [Math.PI / 2, 0, 0],
  )
  return g
}

function fourLegTable(w, d, h) {
  const g = new THREE.Group()
  const topT = 3
  const leg = 2.2
  const inset = 5
  const legH = h - topT
  const body = matBody()
  const chrome = matChrome()
  add(g, new THREE.BoxGeometry(w, topT, d), body, [0, h - topT / 2, 0])
  // Bord arrondi léger (torus sur longs côtés via boxes fines)
  for (const x of [-(w / 2 - inset), w / 2 - inset]) {
    for (const z of [-(d / 2 - inset), d / 2 - inset]) {
      add(g, new THREE.CylinderGeometry(leg * 0.55, leg * 0.5, legH, 12), chrome, [
        x,
        legH / 2,
        z,
      ])
    }
  }
  return g
}

function lowRoundTable(w, h) {
  const g = new THREE.Group()
  const r = w / 2
  const topT = 1.6
  const rimH = h - topT
  const bar = 1.4
  const chrome = matChrome()
  const glass = matGlass(0.45)
  glass.color.setHex(0xeef2f5)
  add(g, new THREE.CylinderGeometry(r, r, topT, 48), glass, [
    0,
    h - topT / 2,
    0,
  ])
  add(
    g,
    new THREE.TorusGeometry(r - 0.8, 0.55, 8, 48),
    chrome,
    [0, h - topT / 2, 0],
    [Math.PI / 2, 0, 0],
  )
  add(
    g,
    new THREE.BoxGeometry(w * 0.78, bar, bar),
    chrome,
    [0, 1.2, 0],
    [0, Math.PI / 4, 0],
  )
  add(
    g,
    new THREE.BoxGeometry(w * 0.78, bar, bar),
    chrome,
    [0, 1.2, 0],
    [0, -Math.PI / 4, 0],
  )
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4
    const lr = r * 0.62
    add(
      g,
      new THREE.CylinderGeometry(0.7, 0.7, rimH, 10),
      chrome,
      [Math.cos(a) * lr, rimH / 2, Math.sin(a) * lr],
    )
  }
  return g
}

/** Chaise coque moulée (pas un cube) : assise + dossier courbes, pieds tube chrome. */
function whiteChair(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  const chrome = matChrome()
  const seatH = h * 0.52
  const seatT = 2.8
  const backH = h - seatH
  const legR = 1.05
  const inset = 4

  // Assise bombée (cylindre aplati + plateau)
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.9, seatT, d * 0.68),
    body,
  )
  seat.position.set(0, seatH, d * 0.02)
  seat.castShadow = true
  seat.receiveShadow = true
  g.add(seat)
  // Coussin léger
  add(
    g,
    new THREE.BoxGeometry(w * 0.82, 1.4, d * 0.55),
    body,
    [0, seatH + seatT / 2 + 0.5, d * 0.04],
  )

  // Dossier courbe : 5 lattes + montant
  const backZ = -d * 0.28
  add(
    g,
    new THREE.BoxGeometry(w * 0.88, backH * 0.92, 2.2),
    body,
    [0, seatH + backH / 2 - 1, backZ],
  )
  // Courbure haut dossier
  add(
    g,
    new THREE.CylinderGeometry(w * 0.44, w * 0.44, 2.2, 24, 1, false, 0, Math.PI),
    body,
    [0, seatH + backH - 2, backZ],
    [Math.PI / 2, 0, 0],
  )

  const legs = [
    [-(w / 2 - inset), d / 2 - inset - 4],
    [w / 2 - inset, d / 2 - inset - 4],
    [-(w / 2 - inset), -(d / 2 - inset)],
    [w / 2 - inset, -(d / 2 - inset)],
  ]
  for (const [x, z] of legs) {
    add(g, new THREE.CylinderGeometry(legR, legR * 0.9, seatH, 10), chrome, [
      x,
      seatH / 2,
      z,
    ])
  }
  // Traverses
  add(
    g,
    new THREE.CylinderGeometry(0.7, 0.7, w - inset * 2, 8),
    chrome,
    [0, seatH * 0.35, -(d / 2 - inset)],
    [0, 0, Math.PI / 2],
  )
  return g
}

function highStool(w, h) {
  const g = new THREE.Group()
  const body = matBody()
  const chrome = matChrome()
  const seatR = w * 0.42
  const seatT = 5
  const backH = 12
  const baseR = w * 0.38
  const poleR = 2.4
  const footY = h * 0.28
  add(g, new THREE.CylinderGeometry(baseR, baseR * 1.05, 2.2, 32), chrome, [
    0,
    1.1,
    0,
  ])
  add(
    g,
    new THREE.CylinderGeometry(poleR, poleR, h - seatT - 4, 16),
    chrome,
    [0, h / 2 - 2, 0],
  )
  add(
    g,
    new THREE.TorusGeometry(w * 0.28, 0.9, 8, 28),
    chrome,
    [0, footY, 0],
    [Math.PI / 2, 0, 0],
  )
  add(g, new THREE.CylinderGeometry(seatR, seatR * 1.02, seatT, 32), body, [
    0,
    h - seatT / 2,
    0,
  ])
  // Petit dossier moulé
  add(
    g,
    new THREE.BoxGeometry(seatR * 1.45, backH, 2.6),
    body,
    [0, h - seatT / 2 + backH / 2 - 1, -seatR * 0.55],
  )
  add(
    g,
    new THREE.CylinderGeometry(seatR * 0.72, seatR * 0.72, 2.6, 16, 1, false, 0, Math.PI),
    body,
    [0, h - seatT / 2 + backH - 1, -seatR * 0.55],
    [Math.PI / 2, 0, 0],
  )
  return g
}

/** Fauteuil club : coque arrondie + accoudoirs + pieds bois coniques. */
function whiteArmchair(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  const wood = matWood()
  const seatTop = 42
  const seatT = 10
  const seatCenter = seatTop - seatT / 2
  const armW = 9
  const backH = h - seatTop + seatT * 0.4
  const legH = Math.max(seatTop - seatT - 1, 14)

  add(g, new THREE.BoxGeometry(w - armW * 1.4, seatT, d * 0.7), body, [
    0,
    seatCenter,
    2,
  ])
  // Assise bombée
  add(
    g,
    new THREE.CylinderGeometry((w - armW * 1.6) / 2, (w - armW * 1.6) / 2, d * 0.55, 24, 1, false, 0, Math.PI),
    body,
    [0, seatTop - 1, 2],
    [Math.PI / 2, 0, 0],
  )
  add(g, new THREE.BoxGeometry(w - 6, backH, 12), body, [
    0,
    seatTop + backH / 2 - 4,
    -d * 0.28,
  ])
  // Haut dossier arrondi
  add(
    g,
    new THREE.CylinderGeometry((w - 8) / 2, (w - 8) / 2, 12, 24, 1, false, 0, Math.PI),
    body,
    [0, seatTop + backH - 6, -d * 0.28],
    [Math.PI / 2, 0, 0],
  )
  for (const s of [-1, 1]) {
    add(
      g,
      new THREE.BoxGeometry(armW, 14, d * 0.58),
      body,
      [(w / 2 - armW / 2 - 2) * s, seatTop + 6, 0],
    )
    // Arrondi accoudoir
    add(
      g,
      new THREE.CylinderGeometry(armW / 2, armW / 2, d * 0.5, 16),
      body,
      [(w / 2 - armW / 2 - 2) * s, seatTop + 13, 0],
      [Math.PI / 2, 0, 0],
    )
  }
  const legs = [
    [-(w / 2 - 12), d / 2 - 14],
    [w / 2 - 12, d / 2 - 14],
    [-(w / 2 - 12), -(d / 2 - 14)],
    [w / 2 - 12, -(d / 2 - 14)],
  ]
  for (const [x, z] of legs) {
    add(g, new THREE.CylinderGeometry(1.6, 2.1, legH, 12), wood, [
      x,
      legH / 2,
      z,
    ])
  }
  return g
}

function counterVitrine(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  const frame = matFrame()
  const glass = matGlass(0.22)
  const baseH = h * 0.58
  const glassH = h - baseH
  const t = 2.2
  const logo = 50
  const gy = baseH + glassH / 2
  add(g, new THREE.BoxGeometry(w, baseH, d), body, [0, baseH / 2, 0])
  add(g, new THREE.BoxGeometry(logo, logo, 0.8), matFrame(), [
    0,
    baseH * 0.55,
    d / 2 + 0.4,
  ])
  for (const x of [-(w / 2 - t / 2), w / 2 - t / 2]) {
    add(g, new THREE.BoxGeometry(t, glassH, d), frame, [x, gy, 0])
  }
  add(g, new THREE.BoxGeometry(w, t, d), frame, [0, baseH + t / 2, 0])
  add(g, new THREE.BoxGeometry(w, t, d), frame, [0, h - t / 2, 0])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - t * 2, 0.5), glass, [
    0,
    gy,
    d / 2 - 0.4,
  ])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - t * 2, 0.5), glass, [
    0,
    gy,
    -(d / 2 - 0.4),
  ])
  for (const s of [-1, 1]) {
    add(
      g,
      new THREE.BoxGeometry(0.5, glassH - t * 2 - 1, d - t * 2 - 1),
      matGlass(0.2),
      [(w / 2 - t - 0.3) * s, gy, 0],
    )
  }
  add(g, new THREE.BoxGeometry(w - 8, 0.7, d - 8), matGlass(0.35), [
    0,
    baseH + glassH * 0.45,
    0,
  ])
  add(g, new THREE.BoxGeometry(w - 6, 0.5, d - 6), matLed(), [0, h - 1.2, 0])
  return g
}

function counterFullGlass(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  const frame = matFrame()
  const plinth = 8
  const glassH = h - plinth
  const t = 2
  const gy = plinth + glassH / 2
  add(g, new THREE.BoxGeometry(w, plinth, d), body, [0, plinth / 2, 0])
  for (const x of [-(w / 2 - t / 2), w / 2 - t / 2]) {
    add(g, new THREE.BoxGeometry(t, glassH, d), frame, [x, gy, 0])
  }
  add(g, new THREE.BoxGeometry(w, t, d), frame, [0, plinth + t / 2, 0])
  add(g, new THREE.BoxGeometry(w, t, d), frame, [0, h - t / 2, 0])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - t * 2, 0.5), matGlass(0.22), [
    0,
    gy,
    d / 2 - 0.4,
  ])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - t * 2, 0.5), matGlass(0.22), [
    0,
    gy,
    -(d / 2 - 0.4),
  ])
  for (const s of [-1, 1]) {
    add(
      g,
      new THREE.BoxGeometry(0.5, glassH - t * 2, d - t * 2),
      matGlass(0.2),
      [(w / 2 - t - 0.3) * s, gy, 0],
    )
  }
  for (const frac of [0.35, 0.65]) {
    add(g, new THREE.BoxGeometry(w - 5, 0.7, d - 5), matGlass(0.35), [
      0,
      plinth + glassH * frac,
      0,
    ])
  }
  add(g, new THREE.BoxGeometry(w - 3, 0.5, d - 3), matLed(), [0, h - 1, 0])
  return g
}

function storageCabinet(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  const chrome = matChrome()
  // Plinthe
  add(g, new THREE.BoxGeometry(w - 2, 4, d - 2), body, [0, 2, 0])
  add(g, new THREE.BoxGeometry(w, h - 4, d), body, [0, 2 + (h - 4) / 2, 0])
  add(g, new THREE.BoxGeometry(w, 1.5, 0.6), chrome, [0, h - 1, d / 2 + 0.3])
  add(g, new THREE.BoxGeometry(0.6, h - 12, 0.4), chrome, [
    0,
    h / 2,
    d / 2 + 0.2,
  ])
  // Poignées rainure
  for (const s of [-1, 1]) {
    add(g, new THREE.BoxGeometry(18, 1.2, 0.5), chrome, [
      s * (w * 0.22),
      h * 0.55,
      d / 2 + 0.45,
    ])
  }
  return g
}

function brochureRack(w, d, h) {
  const g = new THREE.Group()
  const chrome = matChrome()
  const tiers = 5
  const step = h / (tiers + 0.5)
  add(g, new THREE.BoxGeometry(1.8, h, 1.8), chrome, [0, h / 2, 0])
  for (let i = 0; i < tiers; i++) {
    const y = step * (i + 0.7)
    const z = ((i % 2) * 2 - 1) * (d * 0.22)
    const shelf = new THREE.Group()
    shelf.position.set(0, y, z)
    add(shelf, new THREE.BoxGeometry(w * 0.85, 0.8, d * 0.55), chrome)
    shelf.children[0].rotation.x = 0.35
    add(shelf, new THREE.BoxGeometry(w * 0.78, 8, 0.4), chrome, [0, 4, 2])
    shelf.children[1].rotation.x = 0.35
    g.add(shelf)
  }
  add(g, new THREE.CylinderGeometry(w * 0.28, w * 0.32, 2, 16), chrome, [
    0,
    1,
    0,
  ])
  return g
}

function wasteBin(w, h) {
  const g = new THREE.Group()
  const body = matBody()
  const rTop = w / 2
  const rBot = rTop * 0.78
  add(g, new THREE.CylinderGeometry(rTop, rBot, h, 32), body, [0, h / 2, 0])
  // Rebord
  add(
    g,
    new THREE.TorusGeometry(rTop - 0.4, 0.7, 8, 32),
    body,
    [0, h - 0.5, 0],
    [Math.PI / 2, 0, 0],
  )
  return g
}

function glassColumn(w, d, h, withBase) {
  const g = new THREE.Group()
  const body = matBody()
  const frame = matFrame()
  const baseH = withBase ? h * 0.28 : 6
  const glassH = h - baseH
  const t = 2
  const gy = baseH + glassH / 2
  add(g, new THREE.BoxGeometry(w, baseH, d), body, [0, baseH / 2, 0])
  const corners = [
    [-(w / 2 - t / 2), -(d / 2 - t / 2)],
    [w / 2 - t / 2, -(d / 2 - t / 2)],
    [-(w / 2 - t / 2), d / 2 - t / 2],
    [w / 2 - t / 2, d / 2 - t / 2],
  ]
  for (const [x, z] of corners) {
    add(g, new THREE.BoxGeometry(t, glassH, t), frame, [x, gy, z])
  }
  add(g, new THREE.BoxGeometry(w, t, d), frame, [0, h - t / 2, 0])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - 2, 0.5), matGlass(0.22), [
    0,
    gy,
    d / 2 - 0.4,
  ])
  add(g, new THREE.BoxGeometry(w - t * 2, glassH - 2, 0.5), matGlass(0.22), [
    0,
    gy,
    -(d / 2 - 0.4),
  ])
  for (const s of [-1, 1]) {
    add(
      g,
      new THREE.BoxGeometry(0.5, glassH - 2, d - t * 2),
      matGlass(0.2),
      [(w / 2 - 0.4) * s, gy, 0],
    )
  }
  for (const frac of [0.33, 0.66]) {
    add(g, new THREE.BoxGeometry(w - 4, 0.7, d - 4), matGlass(0.35), [
      0,
      baseH + glassH * frac,
      0,
    ])
  }
  return g
}

function whitePodium(w, d, h) {
  const g = new THREE.Group()
  const body = matBody()
  // Cube avec chanfrein haut (pas un simple box)
  add(g, new THREE.BoxGeometry(w, h - 2, d), body, [0, (h - 2) / 2, 0])
  add(g, new THREE.BoxGeometry(w - 2, 2, d - 2), body, [0, h - 1, 0])
  return g
}

/** Catalogue → builder (cotes cm guide BF). */
const CATALOG = [
  {
    id: 'counter-vitrine-led',
    file: 'counter-vitrine-led.glb',
    build: () => counterVitrine(100, 50, 100),
  },
  {
    id: 'counter-full-glass-led',
    file: 'counter-full-glass-led.glb',
    build: () => counterFullGlass(100, 50, 100),
  },
  {
    id: 'table-round-80',
    file: 'table-round-80.glb',
    build: () => pedestalTable(80, 75),
  },
  {
    id: 'table-square-80',
    file: 'table-square-80.glb',
    build: () => fourLegTable(80, 80, 77),
  },
  {
    id: 'table-rect-120',
    file: 'table-rect-120.glb',
    build: () => fourLegTable(120, 80, 71.5),
  },
  {
    id: 'table-high-60',
    file: 'table-high-60.glb',
    build: () => pedestalTable(60, 104),
  },
  {
    id: 'table-low-55',
    file: 'table-low-55.glb',
    build: () => lowRoundTable(55, 44.5),
  },
  {
    id: 'chair-white',
    file: 'chair-white.glb',
    build: () => whiteChair(45, 52, 85),
  },
  {
    id: 'stool-high',
    file: 'stool-high.glb',
    build: () => highStool(36, 75),
  },
  {
    id: 'armchair-white',
    file: 'armchair-white.glb',
    build: () => whiteArmchair(79, 71, 76),
  },
  {
    id: 'storage-100',
    file: 'storage-100.glb',
    build: () => storageCabinet(100, 50, 75),
  },
  {
    id: 'column-glass-storage',
    file: 'column-glass-storage.glb',
    build: () => glassColumn(50, 50, 200, true),
  },
  {
    id: 'column-glass-full',
    file: 'column-glass-full.glb',
    build: () => glassColumn(50, 50, 200, false),
  },
  {
    id: 'brochure-rack-150',
    file: 'brochure-rack-150.glb',
    build: () => brochureRack(40, 35, 150),
  },
  {
    id: 'podium-50',
    file: 'podium-50.glb',
    build: () => whitePodium(50, 50, 50),
  },
  {
    id: 'podium-75',
    file: 'podium-75.glb',
    build: () => whitePodium(50, 50, 75),
  },
  {
    id: 'podium-100',
    file: 'podium-100.glb',
    build: () => whitePodium(50, 50, 100),
  },
  {
    id: 'waste-bin',
    file: 'waste-bin.glb',
    build: () => wasteBin(28, 40),
  },
]

async function exportOne(entry) {
  const root = entry.build()
  root.name = entry.id
  const scene = new THREE.Scene()
  scene.add(root)
  const exporter = new GLTFExporter()
  const ab = await exporter.parseAsync(scene, {
    binary: true,
    onlyVisible: true,
  })
  const out = path.join(OUT_DIR, entry.file)
  fs.writeFileSync(out, Buffer.from(ab))
  const kb = (fs.statSync(out).size / 1024).toFixed(1)
  console.log(`✓ ${entry.file} (${kb} KB)`)
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  for (const entry of CATALOG) {
    await exportOne(entry)
  }
  console.log(`\n${CATALOG.length} GLB écrits dans ${OUT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
