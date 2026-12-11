# Studio stand — visualiseur 3D (IDENA)

Studio créatif en 3D pour préparer les visuels d’un stand Pavillon France : simple, ludique, à l’échelle (1 unité = 1 cm).

## Installation

```bash
npm install
npm run dev
```

Ouvre l’URL affichée (souvent `http://localhost:5173`).

```bash
npm run build
```

## Édition

1. Onglet **Stand** : surface en m², **coin ouvert** (4 angles ou façade), bandeau salon.
2. Clique un mur → longueur / hauteur / épaisseur (les murs restent joints au coin).
3. **Retirer ce mur** pour ouvrir un côté. Le sol ne bouge pas.
4. Bandeau haute : corniche, caissons France / Choose France, tubes, spots, dalle nom.

## Structure

```
src/
  scene/     # Vue 3D (sol, murs, bandeau, lumière)
  ui/        # Studio (toolbar, bibliothèque, inspecteur)
  store/     # État Zustand
  presets/   # Ambiances salon (JSON)
  catalog/   # Objets & mobilier (plus tard)
  lib/       # Géométrie stand, StorageAdapter
```

## Unités

1 unité Three.js = 1 cm. Sol à y = 0.
