# 🟧 Ingestion RAG_TEST

Le workflow d'ingestion prépare les documents que l'assistant du CV peut rechercher. Il fonctionne séparément du workflow qui répond aux visiteurs. Les notes source restent dans un espace privé et ne figurent pas dans les fichiers actuels de ce dépôt GitHub.

## Le trajet d'une note

```mermaid
flowchart LR
    N["Notes locales privées"] --> T["Détection ajout / modification"]
    T --> F["Lecture du fichier"]
    F --> L["Chargement du texte"]
    L --> S["Découpage en passages"]
    S --> E["Embeddings Ollama"]
    E --> Q[("Qdrant RAG_CV")]
    Q --> P["Retrait des révisions précédentes du fichier"]
    Q --> A["Recherche par l'agent"]
    style N fill:#3A9D77,color:#fff,stroke:#226348
    style T fill:#137C9B,color:#fff,stroke:#0B5065
    style S fill:#DE8C38,color:#111,stroke:#A85E17
    style Q fill:#5B65B8,color:#fff,stroke:#343C84
```

Le déclencheur local réagit aux ajouts et modifications dans le dossier monté pour n8n. Un nœud lit chaque fichier ; le chargeur de documents et le découpeur préparent des passages. Ollama calcule leurs embeddings, puis le nœud Qdrant les insère dans `RAG_CV`.

## Remplacement d’une note

Chaque passage reçoit le périmètre `cv_notes`, le nom du fichier et le numéro de l’exécution. Après insertion, une requête Qdrant supprime uniquement les révisions plus anciennes du même fichier dans ce périmètre. Les passages issus de [la synchronisation du Hub](sync-hub-cv.json) restent en place. Le dossier contient des fichiers aux noms distincts. Un renommage ou une suppression nécessite de retirer séparément les passages associés à l’ancien nom.

## Confidentialité

« Local » ne veut pas dire « secret » : si une information est indexée, un visiteur peut tenter de l'obtenir par le chat. Seuls les contenus destinés à être présentés publiquement devraient être ingérés. Aucun chemin privé, identifiant de connexion ou contenu des notes n'est publié ici.
