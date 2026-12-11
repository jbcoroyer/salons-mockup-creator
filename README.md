# Studio stand — visualiseur 3D (IDENA)

Studio créatif en 3D pour préparer les visuels d’un stand Pavillon France : simple, ludique, à l’échelle réelle (1 unité = 1 cm).

## Installation

```bash
npm install
npm run dev
```

Ouvre l’URL affichée (souvent `http://localhost:5173`).

```bash
npm run build
```

## Édition (étape 2)

1. Onglet **Stand** : surface en m², ambiance salon, case **Angle ouvert**.
2. Clique un mur dans la vue 3D → dimensions dans l’inspecteur.
3. **Retirer ce mur** pour ouvrir un côté. Le sol ne bouge pas quand tu redimensionnes un mur.

## Structure

```
src/
  scene/     # Vue 3D (sol, murs cliquables, moquette)
  ui/        # Studio (toolbar, bibliothèque, inspecteur)
  store/     # État Zustand
  presets/   # Ambiance / cotes salon (JSON)
  catalog/   # Objets & mobilier (plus tard)
  lib/       # Géométrie stand, StorageAdapter
```

## Presets

JSON dans `src/presets/` (VIV Europe / Asia / MEA, CAHE). Champs inconnus = absents, ne pas inventer.

## Unités

1 unité Three.js = 1 cm. Sol à y = 0.
