# Mobilier — rendu catalogue Business France

Le catalogue stand (guide VIV Asia 2027) est rendu via **meshes procéduraux**
dans `src/scene/BfFurnitureMeshes.tsx` (blanc stratifié, chrome, verre).

Raisons :
- les GLB libres précédents (Poly Haven / 3DAssets) ne collaient pas aux formes
  du guide (canapé baroque, chaise monobloc jardin, tables bois, etc.) ;
- les cotes métier restent celles du PDF — pas d’invention de dimensions.

Les fichiers `.glb` éventuels dans ce dossier sont **hors catalogue BF**
(réserve / historique) et ne sont plus référencés par `furniture.json`.

Échelle scène : **1 unité = 1 cm**.
