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

## Stack (étape 1)

- Vite + React 18 + TypeScript strict
- Tailwind CSS
- React Three Fiber + Drei
- Zustand (+ Immer) + Zod

## Structure

```
src/
  scene/     # Scène R3F (sol, grille, contrôles)
  ui/        # Layout éditeur (toolbar, bibliothèque, inspecteur)
  store/     # État Zustand
  presets/   # Schéma ShowPreset + JSON salons
  catalog/   # Catalogue mobilier / éléments (stub)
  lib/       # Utilitaires (StorageAdapter…)
```

## Ajouter un preset salon

1. Créer un JSON dans `src/presets/` conforme au schéma `ShowPreset` (`src/presets/types.ts`).
2. L’importer et le valider avec `ShowPresetSchema.parse(...)` dans `src/presets/index.ts`.
3. L’ajouter à `showPresets`.

Champs non documentés pour un salon : les laisser absents (optionnels).

## Ajouter un objet au catalogue

1. Déclarer l’entrée dans `src/catalog/index.ts` (`id`, `label`, `category`, `size` en cm).
2. Brancher le composant 3D correspondant dans `src/scene` (étapes 5–6).

## Unités

**1 unité Three.js = 1 centimètre.** Sol à `y = 0`, axe Y vertical. Grille principale : 100 cm.

## Stockage

Tout accès fichiers passe par `StorageAdapter` (`src/lib/storage.ts`). Stub mémoire pour l’instant ; IndexedDB puis Tauri plus tard.
