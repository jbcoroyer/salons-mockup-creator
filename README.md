# Simulateur 3D de stands — Pavillon France

Outil web de simulation 3D de stands de salon (Business France / Pavillon France), à l’échelle réelle (1 unité = 1 cm).

## Prérequis

- Node.js 20+
- npm 10+

## Installation

```bash
npm install
```

## Lancement

```bash
npm run dev
```

Ouvre l’URL affichée (souvent `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Stack

- Vite + React 18 + TypeScript strict
- Tailwind CSS (thème clay clair)
- React Three Fiber + Drei
- Zustand (+ Immer) + Zod

## Structure

```
src/
  scene/     # Scène R3F (sol, grille, cloisons, moquette)
  ui/        # Layout éditeur (toolbar, bibliothèque, inspecteur)
  store/     # État Zustand
  presets/   # Schéma ShowPreset / Stand + JSON salons
  catalog/   # Catalogue mobilier / éléments (stub)
  lib/       # StorageAdapter, génération géométrie stand
```

## Presets salon

Fichiers dans `src/presets/` :

- `viv-europe-2026.json`
- `viv-asia-2027.json`
- `viv-mea-2025.json`
- `cahe-2026.json` (cotes cloisons non documentées → moquette seule)

### Ajouter un preset

1. Créer un JSON conforme à `ShowPreset` (`src/presets/types.ts`).
2. L’importer et le valider avec `ShowPresetSchema.parse(...)` dans `src/presets/index.ts`.
3. L’ajouter à `showPresets`.

Champs non documentés : les laisser absents (optionnels). Ne pas inventer de cotes.

## Tester le stand paramétrique

1. `npm run dev`
2. Onglet **Structure** : choisir salon / taille (m²) / type (ligne, angle…).
3. **Inspecteur** : éditer largeur/profondeur axe, hauteurs et épaisseurs ; lire cote axe vs nette.

## Ajouter un objet au catalogue

1. Déclarer l’entrée dans `src/catalog/index.ts` (`id`, `label`, `category`, `size` en cm).
2. Brancher le composant 3D dans `src/scene` (étapes 5–6).

## Unités

**1 unité Three.js = 1 centimètre.** Sol à `y = 0`, axe Y vertical. Grille principale : 100 cm. Cotes plan = entre axes ; nette = axes moins demi-épaisseurs des cloisons présentes.

## Stockage

Tout accès fichiers passe par `StorageAdapter` (`src/lib/storage.ts`). Stub mémoire pour l’instant ; IndexedDB puis Tauri plus tard.
