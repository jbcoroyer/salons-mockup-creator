import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import type { Wall } from '@/presets'
import { faceFromWorldPoint } from './PlacedItemMesh'
import { wallLength, wallRotationY } from '@/lib/printZones'

function wallBack(): Wall {
  return {
    id: 'wall-back',
    kind: 'back',
    side: 'back',
    start: [-300, -150],
    end: [300, -150],
    height: 250,
    thickness: 8,
    material: 'rigidPanel',
    printZones: [],
  }
}

function wallRight(): Wall {
  return {
    id: 'wall-right',
    kind: 'side',
    side: 'right',
    start: [300, -150],
    end: [300, 150],
    height: 250,
    thickness: 8,
    material: 'rigidPanel',
    printZones: [],
  }
}

/** Point monde sur la face, à `along` cm depuis le start du mur. */
function worldOnWall(wall: Wall, along: number, y: number): THREE.Vector3 {
  const midX = (wall.start[0] + wall.end[0]) / 2
  const midZ = (wall.start[1] + wall.end[1]) / 2
  const rot = wallRotationY(wall)
  const len = wallLength(wall)
  const localZ = -len / 2 + along
  const lx = 0
  const cos = Math.cos(rot)
  const sin = Math.sin(rot)
  return new THREE.Vector3(
    midX + lx * cos + localZ * sin,
    y,
    midZ - lx * sin + localZ * cos,
  )
}

describe('faceFromWorldPoint', () => {
  it('mur back : x augmente avec le world +X (pas inversé)', () => {
    const wall = wallBack()
    const a = faceFromWorldPoint(worldOnWall(wall, 100, 80), wall)
    const b = faceFromWorldPoint(worldOnWall(wall, 200, 80), wall)
    expect(a.x).toBeCloseTo(100, 5)
    expect(b.x).toBeCloseTo(200, 5)
    expect(b.x).toBeGreaterThan(a.x)
    expect(a.y).toBeCloseTo(80, 5)
  })

  it('mur right : x suit la profondeur Z', () => {
    const wall = wallRight()
    const a = faceFromWorldPoint(worldOnWall(wall, 50, 60), wall)
    const b = faceFromWorldPoint(worldOnWall(wall, 180, 60), wall)
    expect(a.x).toBeCloseTo(50, 5)
    expect(b.x).toBeCloseTo(180, 5)
    expect(b.x).toBeGreaterThan(a.x)
  })
})

describe('faceFromWorldPoint vs Three.js WallMesh transform', () => {
  it('round-trip localZ via Object3D rotationY', () => {
    const wall = wallBack()
    const midX = (wall.start[0] + wall.end[0]) / 2
    const midZ = (wall.start[1] + wall.end[1]) / 2
    const rot = wallRotationY(wall)
    const len = wallLength(wall)
    const group = new THREE.Object3D()
    group.position.set(midX, 0, midZ)
    group.rotation.y = rot
    group.updateMatrixWorld(true)

    for (const itemX of [50, 200, 400]) {
      const localZ = -len / 2 + itemX
      const local = new THREE.Vector3(0, 80, localZ)
      const world = local.clone().applyMatrix4(group.matrixWorld)
      const face = faceFromWorldPoint(world, wall)
      expect(face.x).toBeCloseTo(itemX, 5)
    }
  })
})
