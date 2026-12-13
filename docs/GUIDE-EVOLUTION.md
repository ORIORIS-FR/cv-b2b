# Guide d'évolution — Hub `cv.orioris.com`

Ce guide explique pas à pas comment maintenir et enrichir le hub B2B `cv.orioris.com` sans casser les schémas attendus par [`assets/app.js`](../assets/app.js) ni introduire de fuite de confidentialité.

---

## 0. Règles de sécurité & confidentialité avant toute édition

Ce dépôt est **public** (hébergé sur GitHub Pages). Avant chaque modification dans `data/*.json`, `n8n/*.json` ou `index.html`, vérifiez impérativement :

- **Zéro secret ou credential** : aucune clé API, aucun mot de passe, aucun jeton d'accès, aucune URL privée comportant un paramètre de clé ou token d'administration.
- **Zéro topologie interne** : aucune adresse IP locale ou privée, aucun port de service interne, aucun nom d'hôte privé Tailscale ni chemin système local de poste de travail.
- **Zéro donnée personnelle sensible** : aucune mention médicale, de diagnostic ou biographie privée. Les références publiques à ORIORIS le présentent de façon neutre comme un exosquelette cognitif et un système de gestion des connaissances (PKM).
- **Exports n8n dépersonnalisés** : lors d'une mise à jour de `n8n/*.json`, supprimez les identifiants de credentials n8n, les URL de production internes et vérifiez que le JSON reste valide.

---

## 1. Tester localement avant publication

Le hub charge dynamiquement les 7 fichiers `data/*.json` et les workflows `n8n/*.json` avec `fetch()`. Ouvrir `index.html` directement via `file://` échoue à cause des restrictions CORS du navigateur.

Lancez un serveur HTTP statique à la racine du dépôt :

```bash
python -m http.server 8080
```

Ou avec Node.js :

```bash
npx serve .
```

Ouvrez ensuite `http://localhost:8080` et testez :
1. Le chargement sans erreur de chaque onglet (`#cv`, `#badges`, `#workflows`, `#docker`, `#applis`) ainsi que le tiroir « Sous le capot » de l'assistant IA.
2. Le basculement Clair / Sombre (y compris sur les composants `<n8n-demo>`).
3. L'aperçu d'impression **PDF CV** et **PDF Badges + QR**.

---

## 2. Ajouter un nouveau badge ou certificat (`data/badges.json`)

Ouvrez [`data/badges.json`](../data/badges.json) et ajoutez un objet dans le tableau `"items"` en respectant **strictement** ces champs :

```json
{
  "id": "identifiant-unique-en-kebab-case",
  "title": "Nom exact du certificat, badge ou module",
  "platform": "n8n Academy",
  "domain": "Automatisation & Workflows",
  "credentialType": "Certificat",
  "date": "2026-12",
  "highlight": false,
  "summary": "Résumé factuel en 1 à 2 phrases des compétences validées.",
  "skills": ["Compétence 1", "Compétence 2", "Compétence 3"],
  "proofUrl": "https://url-publique-verifiable.example",
  "proofLabel": "Libellé du bouton de preuve",
  "aiPrompt": "Question envoyée à l'assistant IA quand le visiteur clique sur Questionner l'IA."
}
```

### Valeurs exactes attendues pour les filtres

- **`platform`** : `"n8n Academy"`, `"Google Skills"`, `"OpenAI Academy"`, `"GitHub Skills"`, `"Microsoft Learn"`.
- **`domain`** : `"Automatisation & Workflows"`, `"Agents IA & MCP"`, `"Cloud & Productivité"`, `"Git & Collaboration"`, `"IA Générative"`.
- **`credentialType`** (pilote les pastilles visuelles et le filtre « Nature de preuve ») :
  - `"Parcours certifiant"`
  - `"Certificat"`
  - `"Skill Badge"`
- **Preuve sans lien public externe** (ex. module suivi localement) : mettez `"proofUrl": null` et `"proofLabel": "Attestation locale"`. L'interface affichera automatiquement un texte non cliquable au lieu d'un lien cassé.
- **Annexe PDF + QR** : pensez à mettre à jour `"updatedAt": "AAAA-MM-JJ"` en haut de `data/badges.json`. L'annexe PDF synthétise les parcours et badges de compétences sans afficher de compteurs quantitatifs.

### 2.1 Héberger et mettre à jour les badges en local (`assets/badges/` + `scripts/sync-badges.py`)

Le hub affiche automatiquement la vignette du badge et un bouton **JSON Open Badge** lorsque des fichiers locaux sont déclarés dans [`data/badges.json`](../data/badges.json) via deux champs optionnels :

- `"badgeImage"` : chemin relatif vers le visuel local (`assets/badges/<id>.png`, `.webp` ou `.jpg`).
- `"localBadgeJson"` : chemin relatif vers la preuve JSON locale (`assets/badges/<id>.json`).

#### Quels formats télécharger selon la plateforme ?

| Plateforme | Formats à télécharger | Où cliquer |
| :--- | :--- | :--- |
| **Accredible** *(n8n Academy, OpenAI Academy une fois un parcours complet validé)* | **`PNG — Open Badge 3.0`** + **`JSON — Open Badge 3.0`** | Menu *Download badge as* (inutile de prendre *PNG Open Badge 2.0*, *PDF* ou *W3C Verified Credential* en doublon) |
| **Credly** *(Google Cloud Skill Badges uniquement — hors Completion Badges)* | Automatique via script *(recommandé)* ou **`Download Badge`** (PNG) | Recommandé : exécuter `python scripts/sync-badges.py`. Manuel : *Share your badge → Publish → Download Badge* |

#### Où déposer les fichiers et comment les nommer ?

Déposez les fichiers dans [`assets/badges/`](../assets/badges/) en utilisant l'`id` de l'entrée dans `data/badges.json` :

- Parcours & certificats **n8n Academy** déjà déclarés :
  - `n8n-foundations.png` & `n8n-foundations.json`
  - `n8n-103.png` & `n8n-103.json`
  - `n8n-102.png` & `n8n-102.json`
  - `n8n-101.png` & `n8n-101.json`
  - `n8n-qs101.png` & `n8n-qs101.json`
- Certificats **OpenAI Academy** déjà déclarés (remplacez les aperçus PNG actuels par les exports `PNG Open Badge 3.0` + `JSON Open Badge 3.0` si vous les récupérez depuis votre wallet) :
  - `openai-get-started-codex.png` & `openai-get-started-codex.json`
  - `openai-agents-workflows.png` & `openai-agents-workflows.json`
- **Google Skills hors Credly** : si un Skill Badge Google Skills n'est pas encore publié sur Credly (ex. `google-agent-skills-multi`), enregistrez simplement son visuel dans `assets/badges/<id>.png` et déclarez `"badgeImage": "assets/badges/<id>.png"` dans `data/badges.json`.

> **Note** : si vous déposez un `.json` Open Badge 3.0 Accredible avec son nom d'origine, [`scripts/sync-badges.py`](../scripts/sync-badges.py) sait aussi le rapprocher par URL ou par titre, nettoyer les éventuels champs privés et mettre à jour `data/badges.json`.

#### Procédure complète de mise à jour locale

1. **Synchroniser Credly et lier les fichiers locaux** :
   ```bash
   # Récupère les nouveaux Skill Badges Credly (PNG + JSON nettoyé) + scanne assets/badges/
   python scripts/sync-badges.py

   # Ou en mode hors-ligne après un dépôt manuel Accredible dans assets/badges/
   python scripts/sync-badges.py --local-only
   ```
   > **Confidentialité** : le script supprime automatiquement toute adresse e-mail ou empreinte privée (`email`, `identityHash`, `salt`) avant publication sur ce dépôt public.
2. **Tester le rendu localement** :
   ```bash
   python -m http.server 8080
   ```
   Puis vérifier `#badges` et les boutons `JSON Open Badge` sur `http://localhost:8080`.
3. **Valider les JSON et publier** :
   ```bash
   git add assets/badges data/badges.json
   git commit -m "chore(badges): mise à jour des badges locaux"
   git push origin main
   ```

---

## 3. Ajouter une nouvelle plateforme de certification

1. **Dans [`data/badges.json`](../data/badges.json)** :
   - Si la plateforme dispose d'un profil public vérifiable, ajoutez une entrée dans `"profiles"` :
     ```json
     {
       "id": "nouvelle_plateforme",
       "label": "Nom de la plateforme",
       "handle": "Identifiant ou niveau",
       "url": "https://lien-public-profil.example",
       "badge": "Profil public"
     }
     ```
   - Utilisez le même nom exact dans le champ `"platform"` des nouveaux éléments de `"items"`.
2. **Ordre d'affichage des filtres dans [`assets/app.js`](../assets/app.js)** :
   - Par défaut, `renderBadgesView()` ajoute automatiquement toute nouvelle valeur de `platform` après celles déjà listées dans `PLATFORM_ORDER`.
   - Pour placer la nouvelle plateforme à un rang précis dans la barre de filtres, ajoutez son nom dans la constante `PLATFORM_ORDER` de `assets/app.js`.
3. **Marqueur optionnel dans le chat IA** :
   - Si vous souhaitez que l'assistant puisse renvoyer un bouton vers ce profil (ex. `[[LINK:nouvelle_plateforme]]`), reportez-vous à la **Section 7** ci-dessous.

---

## 4. Ajouter un workflow `<n8n-demo>` (`n8n/` + `data/workflows.json`)

1. **Préparer l'export public dépersonnalisé** :
   - Exportez le workflow depuis n8n au format JSON.
   - Supprimez toute donnée sensible : identifiants de credentials, noms de comptes personnels, URL internes, chemins Windows/Linux locaux (remplacez par un libellé générique comme `CHEMIN_LOCAL_DES_NOTES_RAG`).
   - Enregistrez le fichier sous `n8n/mon-workflow.json`.
   - *Important* : `safeLocalJsonPath()` dans `assets/app.js` n'accepte que des chemins relatifs correspondant à `^[a-zA-Z0-9_./-]+\.json$` (pas de `..`, pas de `/` initial, pas d'espaces ni d'accents).
2. **Déclarer le workflow dans [`data/workflows.json`](../data/workflows.json)** :
   - Ajoutez un objet dans `"items"` :
     ```json
     {
       "id": "mon-workflow",
       "title": "Titre lisible du workflow (mon-workflow)",
       "category": "Catégorie métier",
       "status": "Actif",
       "jsonPath": "n8n/mon-workflow.json",
       "problem": "Quel problème concret ce flux résout-il ?",
       "architecture": "Résumé de la chaîne de nœuds et des choix techniques.",
       "guardrails": [
         "Garde-fou 1 (validation, rate-limit, etc.)",
         "Garde-fou 2 (isolation, filtrage, etc.)"
       ],
       "steps": [
         "Étape 1",
         "Étape 2",
         "Étape 3",
         "Étape 4"
       ],
       "repoUrl": "https://github.com/ORIORIS-FR/cv-b2b/blob/main/n8n/mon-workflow.json",
       "aiPrompt": "Explique l'architecture et les garde-fous du workflow mon-workflow."
     }
     ```
   - Le champ `"steps"` sert d'aperçu schématique automatique si le CDN `<n8n-demo>` est bloqué ou lent à charger.
3. **Pour une piste R&D ou un kit externe** :
   - Utilisez `"roadmap"` (pour les évolutions multi-agents) ou `"blueprints"` (pour les dépôts GitHub dédiés).

---

## 5. Ajouter une étude de cas Labo IA (`data/cases.json`)

Ouvrez [`data/cases.json`](../data/cases.json) et ajoutez une entrée dans `"items"` :

```json
{
  "id": "identifiant-etude",
  "title": "Titre du problème technique résolu",
  "tag": "Catégorie (ex. Sécurité & Infra)",
  "laboUrl": "https://orioris.com/labo-ia/",
  "steps": {
    "symptom": "1. Symptôme observé en production ou en test.",
    "evidence": "2. Preuves, métriques ou logs ayant permis le diagnostic.",
    "solution": "3. Architecture mise en place pour résoudre durablement la cause racine.",
    "verification": "4. Tests et contrôles validant la correction."
  },
  "aiPrompt": "Question associée pour le copilote IA."
}
```

L'interface crée automatiquement les 4 onglets interactifs (`1. Symptôme`, `2. Preuves & Logs`, `3. Architecture`, `4. Vérification`).

---

## 6. Ajouter un futur sous-domaine ou une application (`data/ecosystem.json` & `data/apps.json`)

### Ajouter ou promouvoir un sous-domaine (`data/ecosystem.json`)

Ajoutez une entrée dans `"domains"` :

```json
{
  "id": "mon-sous-domaine",
  "domain": "nouveau.orioris.com",
  "repo": "ORIORIS-FR/nom-du-depot",
  "repoUrl": "https://github.com/ORIORIS-FR/nom-du-depot",
  "url": "https://nouveau.orioris.com",
  "role": "Rôle public précis du sous-domaine dans la constellation ORIORIS.",
  "status": "Actif",
  "securityBoundary": "Frontière de sécurité : ce qui est public vs ce qui reste hors d'atteinte."
}
```

> **Note technique** :
> - Si le sous-domaine n'est pas encore en ligne (comme `capture.orioris.com`) ou s'il s'agit d'une frontière privée non exposée, mettez `"url": null` afin qu'aucun bouton cassé « Ouvrir le domaine » ne soit affiché.
> - `assets/app.js` détecte automatiquement les frontières privées ou isolées via le motif `/docker.*priv|priv|isol/i` appliqué à `domain`, `status` et `securityBoundary`. Pour un domaine **public actif** (`status: "Actif"`), évitez ces sous-chaînes dans `securityBoundary` (préférez par exemple *« séparé de l'infrastructure interne et des documents confidentiels »*).

### Ajouter une application (`data/apps.json`)

Ajoutez une entrée dans `"items"` :

```json
{
  "id": "mon-appli",
  "name": "Nom de l'application",
  "visibility": "Public",
  "status": "En ligne",
  "category": "Catégorie",
  "summary": "Description claire du besoin couvert et des limites d'exposition.",
  "stack": ["Tech 1", "Tech 2", "Tech 3"],
  "url": "https://...",
  "repoUrl": "https://github.com/ORIORIS-FR/...",
  "aiPrompt": "Question proposée pour le copilote IA."
}
```

- Pour une vitrine d'architecture non exposée sur Internet, utilisez `"visibility": "Privé Docker (vitrine d'architecture)"` et `"url": null`.

---

## 7. Ajouter un nouveau marqueur `[[LINK:...]]` pour le copilote IA

Pour garantir la sécurité anti-XSS, l'agent RAG ne génère jamais de HTML ni d'URL brute : il termine ses réponses par des jetons symboliques `[[LINK:cle]]`. Pour ajouter une nouvelle clé :

1. **Côté frontend ([`assets/app.js`](../assets/app.js))** :
   - Ajoutez la clé à la regex `LINK_TOKEN_PATTERN`.
   - Ajoutez l'entrée correspondante dans `ANSWER_LINKS` (`internal: true` avec `view` pour une vue du hub, ou `internal: false` avec `href` HTTPS et `event` pour un lien externe).
2. **Côté export public ([`n8n/question-cv.json`](../n8n/question-cv.json))** :
   - Documentez la nouvelle clé dans le `systemMessage` du nœud `AI Agent`.
3. **Côté production n8n** :
   - Répercutez la même mise à jour du `systemMessage` dans votre instance n8n de production (et mettez à jour la collection `RAG_CV` si la nouvelle brique doit être documentée dans les réponses RAG).

---

## 8. Checklist de validation avant commit

Exécutez une validation syntaxique de tous les fichiers JSON (y compris les preuves dans `assets/badges/`) et du script Python avant tout commit :

```bash
python -m py_compile scripts/sync-badges.py
node -e "
const fs = require('fs');
const path = require('path');
const files = [
  'data/badges.json',
  'data/workflows.json',
  'data/bunker.json',
  'data/cases.json',
  'data/ecosystem.json',
  'data/apps.json',
  'data/under-the-hood.json',
  'n8n/question-cv.json',
  'n8n/cv-event.json',
  'n8n/RAG_TEST.json',
  'manifest.webmanifest'
];
for (const f of files) {
  JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log('OK:', f);
}
for (const entry of fs.readdirSync('assets/badges')) {
  if (entry.endsWith('.json')) {
    const p = path.join('assets/badges', entry);
    JSON.parse(fs.readFileSync(p, 'utf8'));
    console.log('OK:', p);
  }
}
"
```

Vérifiez ensuite :
- [ ] Aucun secret, mot de passe, e-mail privé, paramètre d'URL privé, IP interne, port privé, hôte Tailscale ou chemin local dans les fichiers modifiés (ni dans `assets/badges/*.json`).
- [ ] `git status` ne contient que les fichiers prévus.
- [ ] Tous les onglets et les exports PDF (CV + Annexe QR) ont été vérifiés via un serveur HTTP local.
