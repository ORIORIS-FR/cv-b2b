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

> **Astuce cache navigateur / Service Worker (`sw.js`)** : si vous modifiez `index.html`, `assets/app.js`, `assets/styles.css` ou un visuel, faites un rafraîchissement forcé (**`Ctrl + F5`**) dans le navigateur. Lors d'une mise à jour importante du code front, incrémentez `CACHE_NAME` (ex. `'orioris-cv-v3'`) en ligne 1 de [`sw.js`](../sw.js) pour forcer la mise à jour sur mobile et PWA.

---

## 1.1 Modifier le titre ou le texte de profil du CV (`index.html`)

Pour garder le CV A4, l'annexe PDF et l'aperçu de partage (LinkedIn / moteurs) cohérents, mettez à jour ces **4 emplacements** dans [`index.html`](../index.html) :

1. **En-tête SEO & réseaux (`<head>`, lignes 6–19)** : `<title>`, `og:title`, `twitter:title` et les 3 balises `description`.
2. **Données structurées JSON-LD (`<script type="application/ld+json">`, ligne 39)** : champ `"jobTitle"`.
3. **En-tête et profil du CV A4 (`<main class="cv-main">`, lignes 251–257)** :
   - `.cv-role` : titre principal en orange.
   - `.cv-tagline` : sous-titre de mots-clés en italique.
   - `.cv-bio` : paragraphe de présentation / recherche d'alternance.
4. **En-tête de l'annexe PDF (`#pdf-annex`, ligne 380)** : `.annex-role`.

> **Attention mise en page A4** : en impression (`@media print`), `#app-container` est verrouillé sur `297mm` avec `overflow: hidden`. Après avoir allongé `.cv-role` ou `.cv-bio`, cliquez toujours sur **PDF CV** pour vérifier que la section **Langues** tout en bas n'est pas coupée.

---

## 2. Gérer l'onglet « Badges, Parcours & Exercices » (`data/badges.json` + `assets/badges/`)

Le catalogue [`data/badges.json`](../data/badges.json) classe toutes les entrées en **3 familles** uniquement (champ `"family"`) :

| Valeur exacte dans `"family"` | Bouton de filtre affiché | Usage et comportement du bouton principal |
| :--- | :--- | :--- |
| **`"Badge"`** | **Badges** | Modules et badges de compétences (`n8n Academy`, `Google Skills`, `OpenAI Academy`). Avec `"badgeImage"`, le clic sur la miniature ou sur **Voir le badge** affiche le **PNG en grand** dans une fenêtre modale. |
| **`"Parcours certifiant"`** | **Parcours certifiants** | Cursus complets regroupant plusieurs modules (ex. `n8n Foundations Pathway`). Affiche le **PNG en grand**, et peut proposer un bouton **Certificat PDF** via `"certificateFile"`. |
| **`"Exercice"`** | **Exercices** | Exercices pratiques et dépôts de code réalisés (`GitHub Skills`, `Wild Code School`). Sans `"badgeImage"`, le bouton principal affiche **Voir le dépôt GitHub** vers `"proofUrl"`. |

### Cas A — Ajouter un Badge ou un Parcours certifiant (avec visuel PNG)

1. Déposez le visuel dans [`assets/badges/`](../assets/badges/) en **minuscules sans espace** (ex. `mon-nouveau-badge.png`).
2. Ajoutez l'entrée dans `"items"` de [`data/badges.json`](../data/badges.json) :

```json
{
  "id": "mon-nouveau-badge",
  "title": "Titre de la formation ou du badge",
  "platform": "n8n Academy",
  "domain": "Automatisation & Workflows",
  "family": "Badge",
  "date": "2026-12-19",
  "highlight": false,
  "summary": "Résumé concret en 1 à 2 phrases de ce qui a été pratiqué.",
  "skills": ["Compétence 1", "Compétence 2", "Compétence 3"],
  "proofUrl": "https://lien-original-optionnel.example",
  "aiPrompt": "Que couvre la formation Titre de la formation ?",
  "badgeImage": "assets/badges/mon-nouveau-badge.png"
}
```

- **Champs optionnels supplémentaires** :
  - `"certificateFile": "assets/badges/mon-certificat.pdf"` → ajoute un bouton **Certificat PDF** (sans espaces dans le nom du fichier).
  - `"localBadgeJson": "assets/badges/mon-nouveau-badge.json"` → ajoute un petit bouton **JSON Open Badge** (100 % facultatif : voir encadré ci-dessous).
- Notez que lorsque `"badgeImage"` est présent, la carte **n'affiche pas** de bouton sortant redondant vers Credly / OpenAI / Accredible (ces portefeuilles sont déjà regroupés en haut de la vue dans `"profiles"`). `"proofUrl"` reste simplement conservé dans le JSON comme référence pour le script `sync-badges.py`.

### Cas B — Ajouter un Exercice pratique (GitHub Skills, Wild Code School, etc.)

Pour un dépôt d'exercice (sans image de badge), renseignez `"family": "Exercice"` et `"proofUrl"` :

```json
{
  "id": "wcs-mon-exercice",
  "title": "Exercice Wild Code School — Titre de l'exercice",
  "platform": "Wild Code School",
  "domain": "Data & Python",
  "family": "Exercice",
  "date": "2026-12-19",
  "highlight": false,
  "summary": "Ce qui a été réalisé dans le dépôt (langages, outils, livrables).",
  "skills": ["Python", "SQL"],
  "proofUrl": "https://github.com/ORIORIS-FR/Nom-Du-Depot",
  "aiPrompt": "Que montre cet exercice pratique réalisé par Patrice Vayne ?"
}
```

Si `"proofUrl"` contient `github.com`, le bouton principal affiche automatiquement l'icône GitHub et le libellé **Voir le dépôt GitHub** (personnalisable via `"proofLabel"` si besoin).

### Valeurs courantes pour `"platform"`

- Ordre des filtres configuré dans `PLATFORM_ORDER` ([`assets/app.js`](../assets/app.js)) : `"n8n Academy"`, `"Google Skills"`, `"OpenAI Academy"`, `"GitHub Skills"`, `"Wild Code School"`. Toute nouvelle plateforme ajoutée dans `data/badges.json` apparaît automatiquement à la suite dans la barre de filtres.

### À quoi sert le bouton `JSON Open Badge` (et pourquoi il n'est pas partout) ?

- Le standard **Open Badge 3.0** (utilisé par Accredible pour n8n Academy, et sous forme d'API publique par Credly pour Google Cloud) fournit un fichier `.json` destiné aux **machines et plateformes RH/LMS** : il contient l'identifiant de l'émetteur, les critères du badge, la date d'émission et, pour Open Badge 3.0, une signature cryptographique (`DataIntegrityProof`).
- En revanche, un module individuel **OpenAI Academy**, un badge **Google Skills** non publié sur Credly ou un **exercice GitHub** ne délivre pas de fichier Open Badge JSON.
- C'est pourquoi `"localBadgeJson"` est **totalement facultatif** : s'il est présent, un bouton discret `JSON Open Badge` s'affiche à côté de `Voir le badge` ; s'il est absent, rien ne manque et l'affichage reste parfaitement homogène.

### Pourquoi un visuel PNG ajouté dans `assets/badges/` peut ne pas s'afficher ? (Checklist dépannage)

Si vous ajoutez une image et qu'elle n'apparaît pas, vérifiez ces **4 points** :

1. **Pas d'espaces ni de caractères spéciaux dans le nom du fichier** :
   - Le filtre de sécurité `safeLocalTextPath()` dans [`assets/app.js`](../assets/app.js) n'autorise que `a-z`, `A-Z`, `0-9`, `_`, `.`, `-` et `/`. Un fichier nommé `mon badge (1).png` sera ignoré par sécurité → renommez-le `mon-badge.png`.
2. **Même casse exacte (minuscules) entre le fichier et `data/badges.json`** :
   - Sous Windows, `n8n-QS101.png` et `n8n-qs101.png` semblent identiques, mais **GitHub Pages tourne sous Linux** où la casse est stricte (`n8n-qs101.png` renvoie `404` si le fichier s'appelle `n8n-QS101.png`). Nommez toujours vos fichiers tout en minuscules.
3. **Champ `"badgeImage"` bien présent dans `data/badges.json`** :
   - Si le fichier porte le même nom que l'`"id"` de l'entrée (ex. `id: "n8n-101"` et fichier `assets/badges/n8n-101.png`), lancez `python scripts/sync-badges.py --local-only` pour qu'il remplisse `"badgeImage"` automatiquement.
   - Si le fichier porte un nom différent de l'`"id"` (ex. `id: "n8n-foundations"` mais fichier `n8n-foundations-pathway.png`), vérifiez que `"badgeImage": "assets/badges/n8n-foundations-pathway.png"` figure bien sur l'entrée dans `data/badges.json`.
4. **Serveur HTTP local (pas `file://`) et publication Git** :
   - En local, testez via `python -m http.server 8080` (`http://localhost:8080/#badges`) + **`Ctrl + F5`**.
   - En ligne sur `cv.orioris.com`, n'oubliez pas de faire `git add assets/badges data/badges.json`, `git commit` et `git push` (puis patientez ~30 secondes que GitHub Pages déploie).

### Synchroniser automatiquement Credly et les fichiers locaux (`scripts/sync-badges.py`)

```bash
# Récupère les nouveaux Skill Badges Credly (PNG + JSON nettoyé) + lie les fichiers de assets/badges/
python scripts/sync-badges.py

# Ou hors-ligne après avoir déposé de nouveaux PNG / JSON dans assets/badges/
python scripts/sync-badges.py --local-only
```

> **Confidentialité** : le script conserve la vraie casse des fichiers sur disque, signale les noms contenant des espaces et supprime automatiquement toute adresse e-mail ou empreinte privée (`email`, `identityHash`, `salt`) avant publication.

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
   - **Rendu permanent PC & mobile** : dans [`assets/app.js`](../assets/app.js) (`mountN8nSlot` / `mountVisibleN8nDemos`), `<n8n-demo>` est instancié avec `collapseformobile="false"`, `frame="true"` et `clicktointeract="true"`, et uniquement lorsque l'onglet `#workflows` est visible (`.is-ready` appliqué avant `appendChild`), afin d'éviter le bug de canevas vide de `@n8n_io/n8n-demo-component` sur les écrans `≤ 760 px` ou dans un conteneur `display: none`.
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
