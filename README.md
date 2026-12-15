# Studio stand — visualiseur 3D (IDENA)

Studio créatif en 3D pour préparer les visuels d’un stand Pavillon France : simple, ludique, à l’échelle (1 unité = 1 cm).

## Installation

```bash
npm install
cp .env.example .env.local   # renseigner VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm run dev
```

Ouvre l’URL affichée (souvent `http://localhost:5173`).

```bash
npm run build
```

Persistance : autosave IndexedDB + miroir `localStorage` ; export / import JSON (`.stand.json`). Sync Supabase si les variables d’env sont présentes. Ne jamais committer `.env.local`.

## Édition

1. Onglet **Stand** : surface en m², **coin ouvert** (4 angles ou façade), bandeau salon.
2. Clique un mur → longueur / hauteur / épaisseur (les murs restent joints au coin).
3. **Retirer ce mur** pour ouvrir un côté. Le sol ne bouge pas.
4. Bandeau haute : corniche, caissons France / Choose France, tubes, spots, dalle nom.
5. Onglet **Visuels** : zones d’impression (mur entier / rectangle), drag & drop PNG/JPG/PDF sur un mur, recadrage cover/contain, fond perdu, alerte DPI.
6. Onglet **Objets** : cadres, caissons, logos, écrans, étagère, totem — glisser sur un mur (snap 5 cm / axe 160), visuel dans le cadre, alertes règlement / poids.
7. Toolbar **Nouveau / Ouvrir / Enregistrer** : projet local (JSON portable avec stand, objets mur, mobilier, refs visuels).
8. Presets caméra (**Allée / Face / 3/4 / Iso / Dessus**) et **export PNG** de la vue.

## Structure

```
src/
  scene/     # Vue 3D (sol, murs, zones, objets accrochés, bandeau)
  ui/        # Studio (toolbar, bibliothèque, inspecteur)
  store/     # État Zustand
  presets/   # Ambiances salon (JSON)
  catalog/   # elements.json (cadres, écrans…) — mobilier étape 6
  lib/       # Géométrie, assets, zones, placedItems, StorageAdapter
```

## Unités

1 unité Three.js = 1 cm. Sol à y = 0.
