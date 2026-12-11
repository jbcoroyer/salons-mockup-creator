import { Grid as DreiGrid } from '@react-three/drei'

/**
 * Grille au sol : cellule principale 100 cm (1 m), sous-division 10 cm.
 * Unité Three.js = 1 cm.
 */
export function SceneGrid() {
  return (
    <DreiGrid
      args={[2000, 2000]}
      cellSize={10}
      cellThickness={0.4}
      cellColor="#c9bba8"
      sectionSize={100}
      sectionThickness={1}
      sectionColor="#a8947e"
      fadeDistance={1400}
      fadeStrength={1.1}
      infiniteGrid
      position={[0, 0.08, 0]}
    />
  )
}
