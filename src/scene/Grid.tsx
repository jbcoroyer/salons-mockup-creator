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
      cellThickness={0.5}
      cellColor="#2a3344"
      sectionSize={100}
      sectionThickness={1.2}
      sectionColor="#3d4a63"
      fadeDistance={1200}
      fadeStrength={1.2}
      infiniteGrid
      position={[0, 0.05, 0]}
    />
  )
}
