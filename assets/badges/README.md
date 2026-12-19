# Badges locaux (`assets/badges/`)

Ce dossier héberge les visuels PNG (affichés en miniature et en grand dans la visionneuse du hub), l'éventuel certificat PDF et les fichiers de métadonnées **Open Badge JSON** facultatifs servis directement par `cv.orioris.com`.

## Règle de nommage obligatoire (important pour GitHub Pages)

- Utilisez **uniquement des minuscules, chiffres, tirets et points** (`kebab-case`, regex `^[a-zA-Z0-9_.-]+$`) :
  - **Zéro espace**, zéro accent, zéro caractère spécial (le filtre de sécurité front `safeLocalTextPath` / `safeLocalJsonPath` bloque tout chemin contenant des espaces).
  - **Respectez exactement la casse** entre le fichier sur disque et `data/badges.json` (Windows ignore la casse, mais **GitHub Pages sous Linux renvoie une erreur 404** si `n8n-QS101.png` est appelé `n8n-qs101.png`).

## Quels fichiers déposer ?

1. **Visuel du badge (`.png`, `.webp` ou `.jpg`) — recommandé pour les familles `Badge` et `Parcours`** :
   - Dès que `"badgeImage": "assets/badges/<nom>.png"` est renseigné dans `data/badges.json`, la carte affiche la miniature cliquable et **un seul bouton principal** adapté à la famille (**Voir le badge** ou **Voir le parcours**) qui ouvre le PNG en grand dans la visionneuse.
2. **Certificat PDF (`.pdf`) — optionnel** :
   - Renseigné via `"certificateFile": "assets/badges/<nom>.pdf"` (ex. `n8n-foundations-certificat.pdf` sur le parcours n8n), il ajoute un bouton **Certificat PDF** directement dans le pied de la visionneuse grand format.
3. **Métadonnées Open Badge (`.json`) — 100 % optionnel** :
   - Utilisé par `scripts/sync-badges.py` pour archiver les métadonnées Open Badge nettoyées et associer automatiquement les fichiers locaux, sans ajouter de bouton supplémentaire sur les cartes.

## Synchronisation automatique

```bash
python scripts/sync-badges.py               # Synchro Credly (PNG + JSON nettoyé) + liaison des fichiers locaux
python scripts/sync-badges.py --local-only  # Liaison et nettoyage hors-ligne uniquement
```

Le script :
- conserve la **vraie casse des fichiers présents sur le disque** pour éviter les 404 sur GitHub Pages ;
- ignore et signale tout fichier contenant des espaces ;
- supprime automatiquement toute adresse e-mail ou empreinte privée (`email`, `identityHash`, `salt`) des `.json` avant publication.
