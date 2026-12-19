<div align="center">

![Bannière ORIORIS](banniere_orioris.jpg)

# Hub B2B Interactif — `cv.orioris.com`

**CV A4 multi-thèmes, badges & exercices pratiques, workflows n8n interactifs (PC & mobile), architecture Docker Zero Trust, études de cas et copilote RAG factuel.**

[🌐 cv.orioris.com](https://cv.orioris.com) · [💻 Projets GitHub](https://git.orioris.com) · [✨ ORIORIS](https://orioris.com)

</div>

---

## 🎯 Architecture du Hub

`cv.orioris.com` est un hub technique B2B servi en statique (GitHub Pages) dont le contenu dynamique est découplé dans `data/*.json` et dont l'assistant conversationnel s'appuie sur deux webhooks n8n publics filtrés :

- **5 vues navigables par ancres** (`#cv`, `#badges`, `#workflows`, `#docker`, `#applis`) avec bascule thème Clair / Sombre (`Executive Tech`) :
  - **CV A4** : 3 mises en page imprimables (`Moderne`, `ATS`, `Impact`), édition inline désactivée par défaut, liens directs vers les preuves et rapport public [AssessFirst.pdf](AssessFirst.pdf).
  - **Badges, Parcours & Exercices** : profils et portefeuilles publics (`Google Developer`, `Google Skills`, `n8n Academy`, `OpenAI Academy`, `Credly`, `GitHub ORIORIS-FR`), filtrage en 3 familles (**Badges**, **Parcours certifiants**, **Exercices** dont `GitHub Skills` et `Wild Code School`), vignettes locales avec aperçu PNG grand format intégré (`assets/badges/`).
  - **Workflows n8n** : rendu interactif permanent sur PC et mobile des exports dépersonnalisés via `<n8n-demo>` (`collapseformobile="false"`, montage à l'ouverture de l'onglet visible), fiche Problème / Architecture / Garde-fous, liens vers `orioris.com/labo-ia/`, JSON inspectable, blueprints publics et roadmap Multi-Agents.
  - **Docker & Cas** : topologie Zero Trust (`zero-trust`, `orchestration-ai`, `data-memory`, `agents-ops` avec `Agents Veille` & `Dozzle / Docker Desktop`), manifeste anonymisé [`infra/docker-compose.public.yml`](infra/docker-compose.public.yml) consultable en ligne et études de cas diagnostiques (`Symptôme` → `Preuves & Logs` → `Architecture` → `Vérification`).
  - **Applis & ORIORIS** : mise en avant de la Bibliothèque Molécules TDAH (`orioris.com/molecules/`), Cockpit (`orioris.com/cockpit/`), **ORIORIS Video Lab** avec vidéo embarquée ([`assets/orioris-ecosystem.mp4`](assets/orioris-ecosystem.mp4)), carte des domaines et vitrine `Public` vs `Privé Docker`.
- **« Sous le capot » intégré dans l'Assistant IA** : bouton engrenage dans le tiroir de chatbox affichant le statut live (avec explication CORS en aperçu local), les étapes du pipeline RAG et l'accès direct au workflow `question-cv`.
- **Impression PDF double format** :
  - **PDF CV** : mise en page A4 exacte (`210mm × 297mm`).
  - **PDF Badges + QR** : annexe 1 page générée dynamiquement avec un QR Code SVG 100 % autonome (`assets/qr.js`, norme ISO/IEC 18004, zéro dépendance CDN) pointant vers l'URL canonique `https://cv.orioris.com/` (en conservant les paramètres `?source=&company=` s'ils sont présents).
- **Copilote RAG de visite** : tiroir extensible avec questions d'orientation contextuelles par vue, panneau « Sous le capot » intégré, bouton « Questionner l'IA » sur chaque carte, rendu Markdown assaini via `DOMPurify` et navigation interne/externe contrôlée par jetons blancs `[[LINK:...]]`.

---

## 📁 Structure du dépôt

```text
cv-b2b/
├── index.html                  # Squelette HTML du hub (vues, annexe PDF, chatbox + Sous le capot, PWA)
├── manifest.webmanifest        # Manifeste PWA installable
├── sw.js                       # Service Worker (cache app shell + fallback hors-ligne)
├── assets/
│   ├── styles.css              # Thème Executive Tech (Clair/Sombre), responsive & @media print
│   ├── app.js                  # Routeur par ancre, chargement JSON, lazy <n8n-demo>, chatbox
│   ├── qr.js                   # Générateur QR Code SVG autonome (ISO/IEC 18004)
│   ├── badges/                 # Visuels PNG et preuves JSON Open Badge 3.0 hébergés en local
│   ├── icons/                  # Icônes navigateur, mobile et PWA (ORIORIS)
│   └── orioris-ecosystem.mp4   # Vidéo de présentation générée via ORIORIS Video Lab (Remotion)
├── scripts/
│   └── sync-badges.py          # Script Python stdlib de synchro Credly & liaison Open Badge locale
├── infra/
│   └── docker-compose.public.yml # Manifeste Docker Compose anonymisé (sans secret ni chemin privé)
├── data/
│   ├── badges.json             # Profils publics, badges, parcours certifiants et exercices
│   ├── workflows.json          # Fiches workflows n8n, blueprints publics et roadmap
│   ├── bunker.json             # Principes Zero Trust et couches de l'infrastructure Docker
│   ├── cases.json              # Études de cas diagnostiques intégrées dans Docker & Cas
│   ├── ecosystem.json          # Constellation des domaines et frontières de sécurité
│   ├── apps.json               # Catalogue des applis (Molécules TDAH, Cockpit, Video Lab…)
│   └── under-the-hood.json     # Étapes techniques affichées dans « Sous le capot » (chatbox)
├── n8n/
│   ├── question-cv.json        # Export public dépersonnalisé de l'agent RAG du CV
│   ├── cv-event.json           # Export public du workflow d'analytics anonyme
│   ├── RAG_TEST.json           # Export public du pipeline d'ingestion vectorielle locale
│   ├── ♾️ Agent CV - Système ORIORIS.md
│   └── ♾️RAG_TEST (Ingestion Locale).md
├── docs/
│   └── GUIDE-EVOLUTION.md      # Guide pas à pas pour faire évoluer le hub
├── AssessFirst.pdf             # Rapport public AssessFirst
└── README.md
```

---

## 🎨 Vue d'ensemble des workflows n8n

Trois flux complémentaires : **répondre**, **compter les interactions** et **alimenter la recherche documentaire**.

```mermaid
flowchart LR
    CV[🌐 Hub cv.orioris.com] --> Q[🟦 question-cv]
    CV --> E[🟩 cv-event]
    N[🔒 Notes locales] --> I[🟧 Ingestion RAG_TEST]
    I --> R[(Qdrant RAG_CV)]
    R --> Q
    E --> C[Compteurs agrégés]
    style Q fill:#137C9B,color:#fff,stroke:#0B5065
    style E fill:#3A9D77,color:#fff,stroke:#226348
    style I fill:#DE8C38,color:#111,stroke:#A85E17
```

### 🟦 Questions et réponses — [`n8n/question-cv.json`](n8n/question-cv.json)

Reçoit une question, valide sa longueur (2–200 caractères) et l'identifiant de session, applique un rate-limiting (6 req/min, 30 req/h), consulte la collection vectorielle `RAG_CV` via LiteLLM (nom de modèle unifié) et renvoie une réponse factuelle en Markdown. Le frontend filtre le Markdown avec `DOMPurify` et transforme les jetons autorisés `[[LINK:...]]` en boutons de navigation interne (changement de vue) ou liens externes vérifiés.

Cet export est **dépersonnalisé** : il présente la logique du workflow sans nom de personne, sans credential et sans adresse de production. [Explication détaillée](n8n/%E2%99%BE%EF%B8%8F%20Agent%20CV%20-%20Syst%C3%A8me%20ORIORIS.md).

### 🟩 Événements — [`n8n/cv-event.json`](n8n/cv-event.json)

Compte six actions (`page_view`, `chat_open`, `question`, `click_git`, `click_orioris`, `click_preuves`), limite la fréquence par session et agrège les compteurs par campagne `source::company` lorsque les paramètres d'URL sont présents.

L'événement `question` ne recopie jamais le texte de la question et le workflow n'enregistre aucune adresse IP brute comme donnée d'analytics.

### 🟧 Ingestion — [`n8n/RAG_TEST.json`](n8n/RAG_TEST.json)

Lit des notes locales validées pour exposition publique, les découpe en passages (500 caractères, chevauchement 50), calcule leurs embeddings avec Ollama (`nomic-embed-text`) et les insère dans Qdrant `RAG_CV`. [Explication détaillée](n8n/%E2%99%BE%EF%B8%8FRAG_TEST%20%28Ingestion%20Locale%29.md).

Les notes source, les credentials et la configuration Docker privée ne figurent jamais dans ce dépôt.

---

## 🚀 Test en local & Évolution

Les vues dynamiques chargent `data/*.json` et `n8n/*.json` via `fetch()`. L'ouverture directe en `file://` étant bloquée par la politique CORS des navigateurs, servez le dossier en HTTP local :

```bash
python -m http.server 8080
# ou
npx serve .
```

Puis ouvrez `http://localhost:8080` dans votre navigateur.

Pour synchroniser en local les Skill Badges Credly (PNG + JSON nettoyé) et indexer d'éventuels exports Open Badge 3.0 déposés dans `assets/badges/` :

```bash
python scripts/sync-badges.py
```

Pour ajouter de nouveaux badges, plateformes, workflows `<n8n-demo>`, études de cas ou sous-domaines, consultez le guide complet : **[docs/GUIDE-EVOLUTION.md](docs/GUIDE-EVOLUTION.md)**.
