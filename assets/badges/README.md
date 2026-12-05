# Badges locaux (`assets/badges/`)

Ce dossier héberge les visuels et preuves **Open Badge** servis directement depuis le dépôt public `cv.orioris.com`.

## Formats recommandés

- **Accredible (`n8n Academy`, `OpenAI Academy`)** :
  - Sous *Download badge as* → télécharger **PNG (Open Badge 3.0)** et **JSON (Open Badge 3.0)**.
  - Nommer les fichiers avec l'`id` de l'entrée correspondante dans `data/badges.json` (ex. `n8n-foundations.png` et `n8n-foundations.json`).
- **Credly (`Google Skills`)** :
  - Exécuter `python scripts/sync-badges.py` à la racine du dépôt : le script interroge le flux public Credly, télécharge les PNG officiels et enregistre des JSON nettoyés automatiquement (sans e-mail ni champ privé).

## Mise à jour rapide

```bash
python scripts/sync-badges.py            # Synchro Credly + scan local
python scripts/sync-badges.py --local-only  # Scan local hors-ligne uniquement
```

Le script nettoie automatiquement toute adresse e-mail ou empreinte privée dans les `.json` présents ici avant publication sur GitHub Pages.
