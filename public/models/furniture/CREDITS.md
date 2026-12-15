# Mobilier — catalogue GLB Business France

Modèles sous `public/models/furniture/*.glb` : **export procédural**
aligné sur le guide VIV Asia 2027 (blanc stratifié, chrome, verre).

| Origine | Licence |
| --- | --- |
| `scripts/export-bf-furniture-glb.mjs` | Original projet (pas d’assets tiers) |

## Pourquoi des GLB procéduraux ?

- Les GLB libres (Poly Haven / 3DAssets) ne collaient pas aux formes du guide
  (canapé baroque, chaise monobloc jardin, tables bois…).
- Cotes métier = PDF / forfait / standard-salon documentés dans `furniture.json`
  — pas d’invention de dimensions.
- 1 unité glTF = **1 cm** (échelle scène).

## Régénération

```bash
node scripts/export-bf-furniture-glb.mjs
```

Fallback runtime si un GLB manque : meshes `src/scene/BfFurnitureMeshes.tsx`.
