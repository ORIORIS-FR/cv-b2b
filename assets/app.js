(() => {
    'use strict';

    const CHAT_ENDPOINT = 'https://n8n.orioris.com/webhook/question-cv-patrice';
    const EVENT_ENDPOINT = 'https://n8n.orioris.com/webhook/cv-event';

    const N8N_POLYFILL_URL = 'https://cdn.jsdelivr.net/npm/@webcomponents/webcomponentsjs@2.0.0/webcomponents-loader.js';
    const N8N_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@n8n_io/n8n-demo-component/n8n-demo.bundled.js';

    const COLOR_MODE_STORAGE_KEY = 'orioris-color-mode';
    const CV_THEME_STORAGE_KEY = 'orioris-cv-theme';
    const SESSION_STORAGE_KEY = 'orioris-cv-session-id';

    const VALID_VIEWS = ['cv', 'badges', 'workflows', 'docker', 'applis'];
    const VALID_CV_THEMES = ['modern', 'classic', 'impact'];

    const LINK_TOKEN_PATTERN = /\[\[LINK:(cv|badges|workflows|docker|bunker|cases|applis|sous-le-capot|compose|git|orioris|labo_ia|neurokit|neurokit_v2|russell|molecules|cockpit|preuves|archives|assessfirst|gdev|google_skills|n8n_wallet|openai_wallet|credly)\]\]/gi;

    const ANSWER_LINKS = Object.freeze({
        cv: { label: 'CV A4', view: 'cv', internal: true },
        badges: { label: 'Badges, Parcours & Exercices', view: 'badges', internal: true },
        workflows: { label: 'Workflows n8n', view: 'workflows', internal: true },
        docker: { label: 'Docker & Cas', view: 'docker', internal: true },
        bunker: { label: 'Docker & Cas', view: 'docker', internal: true },
        cases: { label: 'Études de cas (Docker)', view: 'docker', itemId: 'docker-cases-section', internal: true },
        applis: { label: 'Applis & ORIORIS', view: 'applis', internal: true },
        'sous-le-capot': { label: 'Sous le capot (IA)', hood: true, internal: true },
        compose: { label: 'docker-compose anonymisé', view: 'docker', itemId: 'docker-compose-preview', internal: true },
        git: { label: 'Dépôts GitHub', href: 'https://git.orioris.com', event: 'click_git', internal: false },
        orioris: { label: 'Projet ORIORIS', href: 'https://orioris.com', event: 'click_orioris', internal: false },
        labo_ia: { label: 'Labo IA (ORIORIS)', href: 'https://orioris.com/labo-ia/', event: 'click_orioris', internal: false },
        neurokit: { label: 'NeuroKit (ORIORIS)', href: 'https://orioris.com/#neurokit', event: 'click_orioris', internal: false },
        neurokit_v2: { label: 'Workflow NeuroKit V2 (Turnstile)', href: 'https://orioris.com/labo-ia/workflow-auto---distribution-automatique-du-neurokit', event: 'click_orioris', internal: false },
        russell: { label: 'Directeur IA Russell (Labo IA)', href: 'https://orioris.com/labo-ia/directeur-ia-russell-n8n', event: 'click_orioris', internal: false },
        molecules: { label: 'Bibliothèque Molécules TDAH', href: 'https://orioris.com/molecules/', event: 'click_orioris', internal: false },
        cockpit: { label: 'Cockpit ORIORIS', href: 'https://orioris.com/cockpit/', event: 'click_orioris', internal: false },
        preuves: { label: 'Preuves & chiffres', href: 'https://drive.google.com/drive/folders/1cxoLwXPXy0IUmi6_1hh8_lcT-3sQ7GhV?usp=drive_link', event: 'click_preuves', internal: false },
        archives: { label: 'Archives techniques & 3D', href: 'https://drive.google.com/drive/folders/1U8E8ZASnV2SxmWwi70ShFICYZ5ow3jlQ?usp=drive_link', event: 'click_preuves', internal: false },
        assessfirst: { label: 'Rapport AssessFirst (PDF)', href: 'https://cv.orioris.com/AssessFirst.pdf', event: 'click_preuves', internal: false },
        gdev: { label: 'Profil Google Developer', href: 'https://g.dev/Orioris', event: 'click_preuves', internal: false },
        google_skills: { label: 'Profil Google Skills', href: 'https://www.skills.google/public_profiles/c6beb34e-b93d-4e3a-9849-5f6c573371f0', event: 'click_preuves', internal: false },
        n8n_wallet: { label: 'n8n Accredible Wallet', href: 'https://badges.n8n.io/profile/orioris/wallet', event: 'click_preuves', internal: false },
        openai_wallet: { label: 'OpenAI Academy Wallet', href: 'https://oaiacademy.credential.net/profile/patricevayne231834/wallet', event: 'click_preuves', internal: false },
        credly: { label: 'Profil Credly', href: 'https://www.credly.com/users/patrice-vayne/badges/credly', event: 'click_preuves', internal: false }
    });

    const VIEW_CHAT_SUGGESTIONS = Object.freeze({
        cv: [
            { label: 'Synthèse du profil', prompt: 'Résume le parcours, les forces clés et le positionnement actuel de Patrice Vayne.' },
            { label: 'Expériences & résultats B2B', prompt: 'Quelles sont les expériences B2B et réalisations vérifiables de Patrice Vayne ?' },
            { label: 'Compétences IA & outils', prompt: 'Quelles compétences techniques, certifications et réalisations IA sont documentées ?' },
            { label: 'Sous le capot du Hub', prompt: 'Comment fonctionne cet assistant IA et quelles sources vérifiées utilise-t-il ?' }
        ],
        badges: [
            { label: 'Formations principales', prompt: 'Quels badges et parcours de formation en ligne Patrice Vayne a-t-il obtenus ?' },
            { label: 'Compétences IA & Agents', prompt: 'Quelles compétences IA, automatisation et multi-agents couvrent ces formations ?' },
            { label: 'Exercices pratiques', prompt: 'Quels exercices pratiques (GitHub Skills, Wild Code School) Patrice Vayne a-t-il réalisés ?' }
        ],
        workflows: [
            { label: 'Architecture des workflows', prompt: 'Quels types de workflows n8n Patrice Vayne conçoit-il et quels problèmes résolvent-ils ?' },
            { label: 'Garde-fous & fiabilité', prompt: 'Quels garde-fous de sécurité et de fiabilité protègent ces automatisations ?' },
            { label: 'Orchestration IA & RAG', prompt: 'Comment s’articulent les agents IA, les webhooks et le RAG dans ces workflows ?' }
        ],
        docker: [
            { label: 'Architecture Zero Trust', prompt: 'Comment est sécurisée et cloisonnée l’infrastructure Docker présentée ici ?' },
            { label: 'Résilience & routage IA', prompt: 'Comment est gérée la résilience des appels LLM et la supervision de la stack ?' },
            { label: 'Études de cas incidents', prompt: 'Quels incidents techniques réels sont documentés dans les études de cas ?' }
        ],
        applis: [
            { label: 'Applications publiques', prompt: 'Quelles applications publiques de l’écosystème ORIORIS sont accessibles en ligne ?' },
            { label: 'Écosystème & projets', prompt: 'Comment s’organisent les différents projets et sous-domaines ORIORIS ?' },
            { label: 'Public vs Privé', prompt: 'Quelle est la frontière entre les outils publics et les vitrines d’architecture privée ?' }
        ]
    });

    const PLATFORM_ORDER = ['Tous', 'n8n Academy', 'Google Skills', 'OpenAI Academy', 'GitHub Skills', 'Wild Code School'];

    // Les 3 familles du catalogue (champ "family" de data/badges.json).
    const FAMILY_ORDER = ['Tous', 'Badge', 'Parcours', 'Exercice'];
    const FAMILY_LABELS = Object.freeze({
        'Tous': 'Tous',
        'Badge': 'Badges',
        'Parcours': 'Parcours',
        'Exercice': 'Exercices'
    });
    const FAMILY_CLASS = Object.freeze({
        'Badge': 'cred-type--badge',
        'Parcours': 'cred-type--parcours',
        'Exercice': 'cred-type--exercice'
    });
    const FAMILY_ACTION_LABELS = Object.freeze({
        'Badge': 'Voir le badge',
        'Parcours': 'Voir le parcours',
        'Exercice': 'Voir l\'exercice'
    });

    function getItemFamily(item) {
        const raw = String((item && (item.family || item.credentialType)) || '').trim();
        if (raw === 'Parcours' || raw === 'Parcours certifiant') return 'Parcours';
        if (raw === 'Exercice' || raw === 'Exercice pratique' || raw === 'Lab') return 'Exercice';
        return 'Badge';
    }

    const urlParams = new URLSearchParams(window.location.search);
    const cleanCampaignValue = (value) => (value || '').trim().slice(0, 80);
    const cvCampaign = Object.freeze({
        source: cleanCampaignValue(urlParams.get('source') || urlParams.get('src')),
        company: cleanCampaignValue(urlParams.get('company'))
    });

    const state = {
        activeView: 'cv',
        colorMode: 'light',
        cvTheme: 'modern',
        editMode: false,
        pendingItemId: null,
        isSendingChat: false,
        n8nDemoStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
        n8nDemoPromise: null,
        badgeFilters: {
            platform: 'Tous',
            family: 'Tous'
        },
        bunkerActiveLayer: 'all',
        appsVisibilityFilter: 'all',
        chatHoodOpen: false,
        iaStatus: 'ok',
        data: {
            badges: null,
            workflows: null,
            bunker: null,
            cases: null,
            apps: null,
            ecosystem: null,
            underTheHood: null
        },
        errors: {},
        workflowJsonCache: {}
    };

    /* =========================================================================
       1. SAFE DOM & SECURITY HELPERS
       ========================================================================= */

    function el(tag, options = {}, children = []) {
        const node = document.createElement(tag);
        if (options.className) node.className = options.className;
        if (options.id) node.id = options.id;
        if (options.text !== undefined && options.text !== null) {
            node.textContent = String(options.text);
        }
        if (options.attrs) {
            for (const [key, val] of Object.entries(options.attrs)) {
                if (val !== undefined && val !== null && val !== false) {
                    node.setAttribute(key, val === true ? '' : String(val));
                }
            }
        }
        if (options.dataset) {
            for (const [key, val] of Object.entries(options.dataset)) {
                if (val !== undefined && val !== null) {
                    node.dataset[key] = String(val);
                }
            }
        }
        if (options.on) {
            for (const [eventName, handler] of Object.entries(options.on)) {
                node.addEventListener(eventName, handler);
            }
        }
        const list = Array.isArray(children) ? children : [children];
        for (const child of list) {
            if (child === null || child === undefined || child === false) continue;
            if (typeof child === 'string' || typeof child === 'number') {
                node.appendChild(document.createTextNode(String(child)));
            } else if (child instanceof Node) {
                node.appendChild(child);
            }
        }
        return node;
    }

    function clearEl(node) {
        if (!node) return;
        node.replaceChildren();
    }

    function safeExternalUrl(rawUrl) {
        if (typeof rawUrl !== 'string') return null;
        const trimmed = rawUrl.trim();
        if (!trimmed) return null;
        try {
            const parsed = new URL(trimmed, window.location.origin);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                return parsed.toString();
            }
        } catch (_) {
            return null;
        }
        return null;
    }

    function safeLocalJsonPath(rawPath) {
        if (typeof rawPath !== 'string') return null;
        const trimmed = rawPath.trim();
        if (!trimmed || trimmed.startsWith('/') || trimmed.startsWith('\\')) return null;
        if (trimmed.includes('..') || trimmed.includes('://')) return null;
        if (!/^[a-zA-Z0-9_./-]+\.json$/.test(trimmed)) return null;
        return trimmed;
    }

    function safeLocalTextPath(rawPath, extensionsPattern) {
        if (typeof rawPath !== 'string') return null;
        const trimmed = rawPath.trim();
        if (!trimmed || trimmed.startsWith('/') || trimmed.startsWith('\\')) return null;
        if (trimmed.includes('..') || trimmed.includes('://')) return null;
        const regex = new RegExp(`^[a-zA-Z0-9_./-]+\\.(${extensionsPattern})$`, 'i');
        return regex.test(trimmed) ? trimmed : null;
    }

    function createExternalLink(href, label, options = {}) {
        const safeHref = safeExternalUrl(href);
        if (!safeHref) return null;
        const attrs = {
            href: safeHref,
            target: '_blank',
            rel: 'noopener noreferrer'
        };
        if (options.title) attrs.title = options.title;
        if (options.ariaLabel) attrs['aria-label'] = options.ariaLabel;

        const children = [];
        if (options.iconClass) {
            children.push(el('i', { className: options.iconClass, attrs: { 'aria-hidden': 'true' } }));
        }
        children.push(el('span', { text: label }));
        if (options.trailingIconClass) {
            children.push(el('i', { className: options.trailingIconClass, attrs: { 'aria-hidden': 'true' } }));
        }

        const anchor = el('a', {
            className: options.className || 'hub-link',
            attrs
        }, children);

        if (options.trackEventName) {
            anchor.addEventListener('click', () => {
                trackEvent(options.trackEventName, { target: options.trackTarget || '' });
            });
        }
        return anchor;
    }

    function createAskAiButton(prompt, label = 'Questionner l\'IA') {
        const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';
        if (!cleanPrompt) return null;
        return el('button', {
            className: 'hub-btn hub-btn-ai',
            attrs: { type: 'button' },
            on: {
                click: () => askCopilot(cleanPrompt)
            }
        }, [
            el('i', { className: 'fas fa-sparkles', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: label })
        ]);
    }

    function parseSvgFragment(svgMarkup) {
        if (typeof svgMarkup !== 'string' || !svgMarkup.trim()) return null;
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
        if (doc.querySelector('parsererror')) return null;
        const root = doc.documentElement;
        if (!root || root.tagName.toLowerCase() !== 'svg') return null;
        return document.importNode(root, true);
    }

    function sanitizeMarkdownToFragment(markdown) {
        const text = typeof markdown === 'string' ? markdown : '';
        if (window.DOMPurify && window.marked && typeof window.marked.parse === 'function') {
            const safeHtml = window.DOMPurify.sanitize(window.marked.parse(text), {
                USE_PROFILES: { html: true },
                FORBID_TAGS: ['a', 'script', 'style', 'svg', 'math', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
                FORBID_ATTR: ['style']
            });
            const parsedDoc = new DOMParser().parseFromString(safeHtml, 'text/html');
            const fragment = document.createDocumentFragment();
            while (parsedDoc.body && parsedDoc.body.firstChild) {
                fragment.appendChild(document.adoptNode(parsedDoc.body.firstChild));
            }
            return fragment;
        }
        const fallback = document.createDocumentFragment();
        const p = document.createElement('p');
        p.textContent = text;
        fallback.appendChild(p);
        return fallback;
    }

    /* =========================================================================
       2. SESSION & ANALYTICS (cv-event.json)
       ========================================================================= */

    function getOrCreateSessionId() {
        try {
            const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
            if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
                return existing;
            }
            const created = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
            sessionStorage.setItem(SESSION_STORAGE_KEY, created);
            return created;
        } catch (_) {
            return `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
        }
    }

    const cvSessionId = getOrCreateSessionId();

    function trackEvent(event, details = {}) {
        const payload = JSON.stringify({
            event,
            sessionId: cvSessionId,
            source: cvCampaign.source,
            company: cvCampaign.company,
            page: window.location.pathname,
            ...details
        });

        try {
            if (navigator.sendBeacon && navigator.sendBeacon(EVENT_ENDPOINT, new Blob([payload], { type: 'application/json' }))) {
                return;
            }
            fetch(EVENT_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload,
                keepalive: true,
                credentials: 'omit'
            }).catch(() => {});
        } catch (_) {
            // L'analytics ne doit jamais bloquer l'interface.
        }
    }

    /* =========================================================================
       3. COLOR MODE (LIGHT / DARK) & CV CONTROLS
       ========================================================================= */

    function getStoredColorMode() {
        try {
            const saved = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
            return saved === 'dark' ? 'dark' : 'light';
        } catch (_) {
            return 'light';
        }
    }

    function syncN8nDemoThemes(mode) {
        if (state.activeView !== 'workflows') return;
        document.querySelectorAll('n8n-demo').forEach((demo) => {
            if (demo.getAttribute('theme') !== mode) {
                demo.setAttribute('theme', mode);
            }
        });
    }

    function updateColorModeButton(mode) {
        const btn = document.getElementById('color-mode-btn');
        if (!btn) return;
        const isDark = mode === 'dark';
        btn.setAttribute('aria-pressed', String(isDark));
        btn.title = isDark ? 'Passer en thème clair' : 'Passer en thème sombre';
        btn.classList.toggle('is-dark', isDark);

        clearEl(btn);
        btn.appendChild(el('i', {
            className: isDark ? 'fas fa-sun' : 'fas fa-moon',
            attrs: { 'aria-hidden': 'true' }
        }));
        btn.appendChild(el('span', {
            className: 'hub-btn-label',
            text: isDark ? 'Clair' : 'Sombre'
        }));
    }

    function setColorMode(mode, persist = true) {
        const normalized = mode === 'dark' ? 'dark' : 'light';
        state.colorMode = normalized;
        document.documentElement.setAttribute('data-color-mode', normalized);
        if (persist) {
            try {
                localStorage.setItem(COLOR_MODE_STORAGE_KEY, normalized);
            } catch (_) {}
        }
        updateColorModeButton(normalized);
        syncN8nDemoThemes(normalized);
    }

    function setCvTheme(name, persist = true) {
        const theme = VALID_CV_THEMES.includes(name) ? name : 'modern';
        state.cvTheme = theme;
        const container = document.getElementById('app-container');
        if (container) {
            container.classList.remove('theme-modern', 'theme-classic', 'theme-impact');
            container.classList.add(`theme-${theme}`);
        }
        document.querySelectorAll('[data-cv-theme]').forEach((btn) => {
            const active = btn.dataset.cvTheme === theme;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
        if (persist) {
            try {
                localStorage.setItem(CV_THEME_STORAGE_KEY, theme);
            } catch (_) {}
        }
    }

    function applyEditMode(enabled) {
        state.editMode = Boolean(enabled);
        const value = state.editMode ? 'true' : 'false';
        document.querySelectorAll('#app-container .editable, #app-container [contenteditable]').forEach((node) => {
            node.classList.add('editable');
            node.contentEditable = value;
            node.setAttribute('contenteditable', value);
        });
        const editTxt = document.getElementById('edit-txt');
        if (editTxt) {
            editTxt.textContent = state.editMode ? 'Édition: ON' : 'Édition: OFF';
        }
        const editBtn = document.getElementById('btn-toggle-edit');
        if (editBtn) {
            editBtn.classList.toggle('is-active', state.editMode);
            editBtn.setAttribute('aria-pressed', String(state.editMode));
        }
    }

    function toggleEdit() {
        applyEditMode(!state.editMode);
    }

    function loadPhoto(input) {
        const file = input && input.files && input.files[0];
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = document.getElementById('profile-img');
            if (img && typeof event.target?.result === 'string') {
                img.src = event.target.result;
                img.style.display = 'block';
            }
        };
        reader.readAsDataURL(file);
    }

    function initCvControls() {
        let initialCvTheme = 'modern';
        try {
            const stored = localStorage.getItem(CV_THEME_STORAGE_KEY);
            if (VALID_CV_THEMES.includes(stored)) initialCvTheme = stored;
        } catch (_) {}
        setCvTheme(initialCvTheme, false);
        applyEditMode(false);

        document.querySelectorAll('[data-cv-theme]').forEach((btn) => {
            btn.addEventListener('click', () => {
                setCvTheme(btn.dataset.cvTheme);
            });
        });

        const editBtn = document.getElementById('btn-toggle-edit');
        if (editBtn) {
            editBtn.addEventListener('click', toggleEdit);
        }

        const photoInput = document.getElementById('photo-upload');
        if (photoInput) {
            photoInput.addEventListener('change', () => loadPhoto(photoInput));
        }

        const photoFrame = document.querySelector('#view-cv .photo-frame');
        if (photoFrame && photoInput) {
            if (!photoFrame.hasAttribute('onclick')) {
                photoFrame.addEventListener('click', () => photoInput.click());
            }
            photoFrame.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    photoInput.click();
                }
            });
        }

        const brandLink = document.querySelector('.hub-brand');
        if (brandLink && !brandLink.hasAttribute('data-nav-view')) {
            brandLink.addEventListener('click', (event) => {
                event.preventDefault();
                switchView('cv', { updateHash: true, scrollTop: true });
            });
        }

        const printBtnTop = document.getElementById('btn-print-cv');
        if (printBtnTop) {
            printBtnTop.addEventListener('click', () => window.printCV());
        }

        const printAnnexBtn = document.getElementById('btn-print-annex');
        if (printAnnexBtn) {
            printAnnexBtn.addEventListener('click', () => window.printAnnex());
        }

        const colorBtn = document.getElementById('color-mode-btn');
        if (colorBtn) {
            colorBtn.addEventListener('click', () => {
                setColorMode(state.colorMode === 'dark' ? 'light' : 'dark');
            });
        }
    }

    function setupDelegatedEvents() {
        document.addEventListener('click', (event) => {
            const navTarget = event.target.closest('[data-nav-view]');
            if (navTarget) {
                const view = navTarget.dataset.navView;
                if (VALID_VIEWS.includes(view)) {
                    if (navTarget.tagName === 'A') {
                        event.preventDefault();
                    }
                    switchView(view, { updateHash: true, scrollTop: true });
                }
            }

            const trackTarget = event.target.closest('[data-cv-event]');
            if (trackTarget) {
                const eventName = trackTarget.dataset.cvEvent;
                if (eventName) {
                    trackEvent(eventName, { target: trackTarget.dataset.cvTarget || '' });
                }
            }
        });
    }

    /* =========================================================================
       4. NAVIGATION & HASH ROUTER
       ========================================================================= */

    function parseHash(rawHash) {
        let cleaned = (rawHash || '').replace(/^#/, '').trim();
        if (!cleaned) {
            const params = new URLSearchParams(window.location.search);
            const queryView = (params.get('view') || '').trim();
            const queryItem = (params.get('item') || '').trim();
            if (queryView) {
                cleaned = queryItem ? `${queryView}/${encodeURIComponent(queryItem)}` : queryView;
            }
        }
        if (!cleaned) return { view: 'cv', itemId: null, openHood: false };

        const [rawView, ...rest] = cleaned.split('/');
        const decodedItem = rest.length ? decodeURIComponent(rest.join('/')).trim() : null;

        if (rawView === 'bunker') {
            return { view: 'docker', itemId: decodedItem || null, openHood: false };
        }
        if (rawView === 'cases') {
            return { view: 'docker', itemId: decodedItem || 'docker-cases-section', openHood: false };
        }
        if (rawView === 'sous-le-capot') {
            return { view: 'cv', itemId: null, openHood: true };
        }

        const view = VALID_VIEWS.includes(rawView) ? rawView : 'cv';
        return { view, itemId: decodedItem || null, openHood: false };
    }

    function highlightTargetedItem(view, itemId) {
        if (!itemId) return false;
        const section = document.getElementById(`view-${view}`);
        if (!section) return false;

        if (view === 'badges' && state.data.badges) {
            const exists = (state.data.badges.items || []).some((item) => item.id === itemId);
            if (exists && (state.badgeFilters.platform !== 'Tous' || state.badgeFilters.family !== 'Tous')) {
                state.badgeFilters.platform = 'Tous';
                state.badgeFilters.family = 'Tous';
                renderBadgesView();
            }
        }

        if (view === 'applis' && itemId === 'orioris-video-lab' && state.appsVisibilityFilter === 'private') {
            section.querySelector('[data-app-vis="all"]')?.click();
        }
        const candidates = section.querySelectorAll('[data-item-id]');
        let targetEl = null;
        candidates.forEach((node) => {
            if (node.dataset.itemId === itemId) {
                targetEl = node;
            }
        });

        if (!targetEl) return false;

        targetEl.classList.remove('is-targeted');
        void targetEl.offsetWidth;
        targetEl.classList.add('is-targeted');
        const alignTop = targetEl.classList.contains('has-films') && window.matchMedia('(max-width: 760px)').matches;
        targetEl.scrollIntoView({ behavior: 'smooth', block: alignTop ? 'start' : 'center' });
        window.setTimeout(() => {
            targetEl.classList.remove('is-targeted');
        }, 2600);
        return true;
    }

    function switchView(rawView, options = {}) {
        const view = VALID_VIEWS.includes(rawView) ? rawView : 'cv';
        const { updateHash = true, itemId = null, scrollTop = true } = options;

        if (view !== 'applis') document.querySelectorAll('.hub-app-video').forEach(video => video.pause());
        state.activeView = view;
        state.pendingItemId = itemId || null;

        document.querySelectorAll('.hub-tab[data-nav-view]').forEach((btn) => {
            const isActive = btn.dataset.navView === view;
            btn.classList.toggle('is-active', isActive);
            if (isActive) {
                btn.setAttribute('aria-current', 'page');
            } else {
                btn.removeAttribute('aria-current');
            }
        });

        VALID_VIEWS.forEach((viewId) => {
            const section = document.getElementById(`view-${viewId}`);
            if (!section) return;
            const isActive = viewId === view;
            section.classList.toggle('is-active', isActive);
            section.hidden = !isActive;
        });

        if (updateHash) {
            const nextHash = itemId ? `#${view}/${encodeURIComponent(itemId)}` : `#${view}`;
            const currentParams = new URLSearchParams(window.location.search);
            const hadQueryRouting = currentParams.has('view') || currentParams.has('item');
            if (hadQueryRouting) {
                currentParams.delete('view');
                currentParams.delete('item');
            }
            const nextSearch = currentParams.toString();
            const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${nextHash}`;
            if (hadQueryRouting || window.location.hash !== nextHash) {
                try {
                    history.replaceState(null, '', nextUrl);
                } catch (_) {
                    window.location.hash = nextHash;
                }
            }
        }

        renderChatSuggestions(view);

        if (view === 'workflows') {
            ensureN8nDemoLoaded().then((res) => {
                if (res && res.loaded) {
                    mountVisibleN8nDemos();
                }
            });
        }

        if (options.openHood) {
            setChatOpen(true);
            setChatHoodOpen(true);
        }

        if (itemId) {
            window.requestAnimationFrame(() => {
                if (highlightTargetedItem(view, itemId)) {
                    state.pendingItemId = null;
                }
            });
        } else if (scrollTop) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function initNavigation() {
        document.querySelector('.cv-video-link')?.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.currentTarget.isContentEditable) return;
            event.preventDefault();
            const target = parseHash(event.currentTarget.hash);
            switchView(target.view, { itemId: target.itemId });
        });
        const initialParams = new URLSearchParams(window.location.search);
        const hasQueryRouting = initialParams.has('view') || initialParams.has('item');
        const initial = parseHash(window.location.hash);
        switchView(initial.view, {
            updateHash: Boolean(window.location.hash) || hasQueryRouting,
            itemId: initial.itemId,
            openHood: initial.openHood,
            scrollTop: false
        });

        window.addEventListener('hashchange', () => {
            const next = parseHash(window.location.hash);
            switchView(next.view, {
                updateHash: false,
                itemId: next.itemId,
                openHood: next.openHood,
                scrollTop: !next.itemId
            });
        });
    }

    /* =========================================================================
       5. LAZY LOADING OF <n8n-demo>
       ========================================================================= */

    const workflowSlotPayloads = new WeakMap();

    function mountN8nSlot(slot) {
        if (state.activeView !== 'workflows' || state.n8nDemoStatus !== 'ready') return;
        if (slot.dataset.jsonError === 'true' || slot.dataset.demoMounted === 'true') return;
        const payload = workflowSlotPayloads.get(slot);
        if (!payload) return;

        payload.statusNote.textContent = '';
        slot.classList.remove('is-loading', 'is-fallback');
        slot.classList.add('is-ready');

        const demoEl = document.createElement('n8n-demo');
        demoEl.setAttribute('frame', 'true');
        demoEl.setAttribute('collapseformobile', 'false');
        demoEl.setAttribute('clicktointeract', 'true');
        demoEl.setAttribute('theme', state.colorMode);
        demoEl.setAttribute('workflow', payload.serialized);

        clearEl(payload.demoMount);
        payload.demoMount.appendChild(demoEl);
        slot.dataset.demoMounted = 'true';
    }

    function mountVisibleN8nDemos() {
        if (state.activeView !== 'workflows' || state.n8nDemoStatus !== 'ready') return;
        window.requestAnimationFrame(() => {
            if (state.activeView !== 'workflows' || state.n8nDemoStatus !== 'ready') return;
            document.querySelectorAll('.n8n-demo-slot').forEach((slot) => {
                mountN8nSlot(slot);
            });
            syncN8nDemoThemes(state.colorMode);
        });
    }

    function loadScript(src, { isModule = false, timeoutMs = 8000 } = {}) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[data-lazy-src="${src}"]`);
            if (existing) {
                if (existing.dataset.loaded === 'true') {
                    resolve();
                    return;
                }
                existing.addEventListener('load', () => resolve(), { once: true });
                existing.addEventListener('error', () => reject(new Error(`Script load failed: ${src}`)), { once: true });
                return;
            }

            const script = document.createElement('script');
            if (isModule) {
                script.type = 'module';
            } else {
                script.async = true;
            }
            script.src = src;
            script.dataset.lazySrc = src;

            const timer = window.setTimeout(() => {
                reject(new Error(`Timeout loading ${src}`));
            }, timeoutMs);

            script.addEventListener('load', () => {
                window.clearTimeout(timer);
                script.dataset.loaded = 'true';
                resolve();
            }, { once: true });

            script.addEventListener('error', () => {
                window.clearTimeout(timer);
                reject(new Error(`Erreur chargement ${src}`));
            }, { once: true });

            document.head.appendChild(script);
        });
    }

    function ensureN8nDemoLoaded() {
        if (state.n8nDemoStatus === 'ready') {
            return Promise.resolve({ loaded: true });
        }
        if (state.n8nDemoPromise) {
            return state.n8nDemoPromise;
        }

        state.n8nDemoStatus = 'loading';
        state.n8nDemoPromise = (async () => {
            try {
                await loadScript(N8N_POLYFILL_URL, { isModule: false, timeoutMs: 8000 });
            } catch (_) {
                // Les navigateurs modernes supportent les Web Components nativement si le polyfill échoue.
            }

            try {
                await loadScript(N8N_MODULE_URL, { isModule: true, timeoutMs: 10000 });
                if (window.customElements && typeof window.customElements.whenDefined === 'function') {
                    await Promise.race([
                        window.customElements.whenDefined('n8n-demo'),
                        new Promise((_, reject) => window.setTimeout(() => reject(new Error('n8n-demo timeout')), 8000))
                    ]);
                }
                state.n8nDemoStatus = 'ready';
                mountVisibleN8nDemos();
                return { loaded: true };
            } catch (err) {
                state.n8nDemoStatus = 'error';
                document.querySelectorAll('.n8n-demo-slot').forEach((slot) => {
                    slot.classList.remove('is-loading', 'is-ready');
                    slot.classList.add('is-fallback');
                    if (slot.dataset.jsonError !== 'true') {
                        const statusEl = slot.querySelector('.n8n-slot-status');
                        if (statusEl) {
                            statusEl.textContent = 'Aperçu interactif <n8n-demo> indisponible (CDN hors-ligne ou bloqué) — schéma et JSON accessibles ci-dessous.';
                        }
                    }
                });
                return { loaded: false, error: err };
            }
        })();

        return state.n8nDemoPromise;
    }

    async function fetchWorkflowJson(jsonPath) {
        const cleanPath = safeLocalJsonPath(jsonPath);
        if (!cleanPath) {
            throw new Error('Chemin JSON de workflow non valide.');
        }
        if (state.workflowJsonCache[cleanPath]) {
            return state.workflowJsonCache[cleanPath];
        }
        const response = await fetch(cleanPath, { cache: 'default' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} sur ${cleanPath}`);
        }
        const json = await response.json();
        state.workflowJsonCache[cleanPath] = json;
        return json;
    }

    function createStepsFallbackBlock(steps) {
        const list = Array.isArray(steps) ? steps : [];
        const container = el('div', { className: 'n8n-steps-fallback' });
        container.appendChild(el('div', {
            className: 'n8n-fallback-label',
            text: 'Aperçu schématique du pipeline (mode secours / chargement) :'
        }));

        const ol = el('ol', { className: 'n8n-steps-list' });
        list.forEach((step, idx) => {
            ol.appendChild(el('li', { className: 'n8n-step-pill' }, [
                el('span', { className: 'n8n-step-num', text: `${idx + 1}.` }),
                el('span', { text: String(step) })
            ]));
        });
        container.appendChild(ol);
        return container;
    }

    function mountN8nWorkflowPreview(item) {
        const wrapper = el('div', { className: 'n8n-preview-wrapper' });
        const slot = el('div', { className: 'n8n-demo-slot is-loading' });

        if (state.n8nDemoStatus === 'error') {
            slot.classList.remove('is-loading');
            slot.classList.add('is-fallback');
        }

        const statusNote = el('div', {
            className: 'n8n-slot-status',
            text: 'Chargement du canevas interactif n8n…'
        });

        const demoMount = el('div', { className: 'n8n-demo-mount' });
        const fallback = createStepsFallbackBlock(item.steps);

        slot.appendChild(statusNote);
        slot.appendChild(demoMount);
        slot.appendChild(fallback);
        wrapper.appendChild(slot);

        const jsonDetails = el('details', { className: 'hub-details n8n-json-details' });
        jsonDetails.appendChild(el('summary', { text: 'Voir le JSON expurgé' }));
        const jsonCode = el('code', { text: 'Chargement du fichier JSON…' });
        jsonDetails.appendChild(el('pre', { className: 'hub-code-block' }, [jsonCode]));
        wrapper.appendChild(jsonDetails);

        const loadPromise = fetchWorkflowJson(item.jsonPath);

        loadPromise.then((wf) => {
            // Le catalogue de l’aperçu n8n connaît l’icône Qdrant en 1.3.
            // Conserver la version réelle dans le JSON consultable et téléchargeable.
            const serialized = JSON.stringify({
                ...wf,
                nodes: wf.nodes.map(node => node.type === '@n8n/n8n-nodes-langchain.vectorStoreQdrant' && node.typeVersion === 1.4
                    ? { ...node, typeVersion: 1.3 } : node)
            });
            jsonCode.textContent = JSON.stringify(wf, null, 2);
            workflowSlotPayloads.set(slot, { serialized, demoMount, statusNote });

            if (state.n8nDemoStatus === 'error') {
                statusNote.textContent = 'Aperçu interactif <n8n-demo> indisponible (CDN hors-ligne ou bloqué) — schéma et JSON accessibles ci-dessous.';
                slot.classList.remove('is-loading', 'is-ready');
                slot.classList.add('is-fallback');
                return;
            }

            if (state.activeView === 'workflows') {
                if (state.n8nDemoStatus === 'ready') {
                    mountVisibleN8nDemos();
                } else {
                    ensureN8nDemoLoaded().then((res) => {
                        if (res && res.loaded) {
                            mountVisibleN8nDemos();
                        }
                    });
                }
            }
        }).catch((err) => {
            slot.dataset.jsonError = 'true';
            statusNote.textContent = `Impossible de charger le JSON du workflow (${err.message}).`;
            jsonCode.textContent = `Erreur : ${err.message}`;
            slot.classList.remove('is-loading', 'is-ready');
            slot.classList.add('is-fallback');
        });

        return wrapper;
    }

    /* =========================================================================
       6. DATA LOADING (data/*.json)
       ========================================================================= */

    function renderDataErrorBanner(root, label, err) {
        if (!root) return;
        clearEl(root);
        const isFileProtocol = window.location.protocol === 'file:';
        const hint = isFileProtocol
            ? 'Le navigateur bloque le chargement des fichiers JSON locaux via file:// (CORS). Lancez un serveur HTTP local (ex. "npx serve ." ou "python -m http.server 8080") puis ouvrez http://localhost:8080.'
            : `Impossible de charger ${label}. Vérifiez la présence du fichier JSON et la console réseau (${err ? err.message : 'erreur inconnue'}).`;

        root.appendChild(el('div', { className: 'hub-alert hub-alert-error', attrs: { role: 'alert' } }, [
            el('div', { className: 'hub-alert-title' }, [
                el('i', { className: 'fas fa-triangle-exclamation', attrs: { 'aria-hidden': 'true' } }),
                el('span', { text: `Chargement de la section ${label} indisponible` })
            ]),
            el('p', { className: 'hub-alert-body', text: hint })
        ]));
    }

    async function fetchJsonResource(key, path) {
        const response = await fetch(path, { cache: 'default' });
        if (!response.ok) {
            throw new Error(`${path} -> HTTP ${response.status}`);
        }
        const json = await response.json();
        state.data[key] = json;
        return json;
    }

    async function loadAllHubData() {
        const resources = [
            { key: 'badges', path: 'data/badges.json', label: 'Badges, Parcours & Exercices', rootId: 'badges-root' },
            { key: 'workflows', path: 'data/workflows.json', label: 'Workflows n8n', rootId: 'workflows-root' },
            { key: 'bunker', path: 'data/bunker.json', label: 'Infrastructure Docker', rootId: 'docker-root' },
            { key: 'cases', path: 'data/cases.json', label: 'Études de cas', rootId: 'docker-root' },
            { key: 'apps', path: 'data/apps.json', label: 'Applications', rootId: 'applis-root' },
            { key: 'ecosystem', path: 'data/ecosystem.json', label: 'Constellation', rootId: 'applis-root' },
            { key: 'underTheHood', path: 'data/under-the-hood.json', label: 'Sous le capot', rootId: null }
        ];

        const results = await Promise.allSettled(
            resources.map((res) => fetchJsonResource(res.key, res.path))
        );

        results.forEach((result, idx) => {
            if (result.status === 'rejected') {
                state.errors[resources[idx].key] = result.reason;
            }
        });

        renderAllDynamicViews();

        if (state.pendingItemId) {
            highlightTargetedItem(state.activeView, state.pendingItemId);
            state.pendingItemId = null;
        }
    }

    function renderAllDynamicViews() {
        renderBadgesView();
        renderWorkflowsView();
        renderBunkerView();
        renderApplisView();
        renderChatHoodPanel();
    }

    /* =========================================================================
       7. VIEW RENDERERS (100% SAFE DOM CREATION)
       ========================================================================= */

    function createViewHeader(title, subtitle, metaText, extraAction = null) {
        const header = el('header', { className: 'hub-view-header' });
        const topRow = el('div', { className: 'hub-view-header-main' });
        const titleWrap = el('div', { className: 'hub-view-titles' });
        titleWrap.appendChild(el('h1', { className: 'hub-view-title', text: title }));
        if (subtitle) {
            titleWrap.appendChild(el('p', { className: 'hub-view-subtitle', text: subtitle }));
        }
        topRow.appendChild(titleWrap);

        if (extraAction) {
            topRow.appendChild(el('div', { className: 'hub-view-actions' }, [extraAction]));
        }
        header.appendChild(topRow);

        if (metaText) {
            header.appendChild(el('div', { className: 'hub-view-meta', text: metaText }));
        }
        return header;
    }

    /* --- 7.1 BADGES, PARCOURS & EXERCICES + PDF ANNEX --- */

    let badgeLightboxLastTrigger = null;

    function closeBadgeLightbox() {
        const modal = document.getElementById('badge-lightbox');
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        if (badgeLightboxLastTrigger && typeof badgeLightboxLastTrigger.focus === 'function') {
            badgeLightboxLastTrigger.focus();
        }
        badgeLightboxLastTrigger = null;
    }

    function ensureBadgeLightbox() {
        let modal = document.getElementById('badge-lightbox');
        if (modal) return modal;

        const closeBtn = el('button', {
            className: 'badge-lightbox-close',
            attrs: { type: 'button', 'aria-label': 'Fermer l\'aperçu du badge', title: 'Fermer (Échap)' },
            on: { click: closeBadgeLightbox }
        }, [el('i', { className: 'fas fa-times', attrs: { 'aria-hidden': 'true' } })]);

        const titleEl = el('h3', { id: 'badge-lightbox-title', className: 'badge-lightbox-title' });
        const metaEl = el('div', { id: 'badge-lightbox-meta', className: 'badge-lightbox-meta' });
        const imgEl = el('img', {
            id: 'badge-lightbox-img',
            className: 'badge-lightbox-img',
            attrs: { alt: '', decoding: 'async' }
        });
        const certLink = el('a', {
            id: 'badge-lightbox-cert',
            className: 'hub-btn hub-btn-secondary hub-btn-sm',
            attrs: { href: '#', target: '_blank', rel: 'noopener noreferrer', hidden: true }
        }, [
            el('i', { className: 'fas fa-file-pdf', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: 'Certificat PDF' })
        ]);
        const openRawLink = el('a', {
            id: 'badge-lightbox-raw',
            className: 'hub-btn hub-btn-ghost hub-btn-sm',
            attrs: { href: '#', target: '_blank', rel: 'noopener noreferrer' }
        }, [
            el('i', { className: 'fas fa-arrow-up-right-from-square', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: 'Ouvrir le PNG seul' })
        ]);
        const closeFooterBtn = el('button', {
            className: 'hub-btn hub-btn-secondary hub-btn-sm',
            attrs: { type: 'button' },
            text: 'Fermer',
            on: { click: closeBadgeLightbox }
        });

        const dialog = el('div', {
            className: 'badge-lightbox-dialog',
            attrs: { role: 'document' }
        }, [
            el('div', { className: 'badge-lightbox-head' }, [
                el('div', { className: 'badge-lightbox-headings' }, [titleEl, metaEl]),
                closeBtn
            ]),
            el('div', { className: 'badge-lightbox-body' }, [imgEl]),
            el('div', { className: 'badge-lightbox-foot' }, [certLink, openRawLink, closeFooterBtn])
        ]);

        modal = el('div', {
            id: 'badge-lightbox',
            className: 'badge-lightbox no-print',
            attrs: {
                role: 'dialog',
                'aria-modal': 'true',
                'aria-labelledby': 'badge-lightbox-title',
                hidden: true
            },
            on: {
                click: (event) => {
                    if (event.target === modal) closeBadgeLightbox();
                }
            }
        }, [dialog]);

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal && !modal.hidden) {
                closeBadgeLightbox();
            }
        });

        document.body.appendChild(modal);
        return modal;
    }

    function openBadgeLightbox(item, imgSrc, triggerEl = null) {
        const modal = ensureBadgeLightbox();
        badgeLightboxLastTrigger = triggerEl || document.activeElement;

        const titleEl = document.getElementById('badge-lightbox-title');
        const metaEl = document.getElementById('badge-lightbox-meta');
        const imgEl = document.getElementById('badge-lightbox-img');
        const rawLink = document.getElementById('badge-lightbox-raw');
        const certLink = document.getElementById('badge-lightbox-cert');

        const titleText = item.title || 'Badge';
        const metaText = [item.platform, item.domain, item.date].filter(Boolean).join(' · ');
        const certPdf = safeLocalTextPath(item.certificateFile, 'pdf');

        if (titleEl) titleEl.textContent = titleText;
        if (metaEl) metaEl.textContent = metaText;
        if (imgEl) {
            imgEl.src = imgSrc;
            imgEl.alt = `Visuel ${titleText}`;
        }
        if (rawLink) rawLink.setAttribute('href', imgSrc);
        if (certLink) {
            if (certPdf) {
                certLink.setAttribute('href', certPdf);
                certLink.hidden = false;
            } else {
                certLink.hidden = true;
            }
        }

        modal.hidden = false;
        document.body.classList.add('modal-open');
        const closeBtn = modal.querySelector('.badge-lightbox-close');
        if (closeBtn) closeBtn.focus();

        trackEvent('click_preuves', { target: item.id || 'badge_png' });
    }

    function renderBadgesView() {
        const root = document.getElementById('badges-root');
        if (!root) return;

        if (state.errors.badges) {
            renderDataErrorBanner(root, 'Badges & Formations', state.errors.badges);
            return;
        }
        const data = state.data.badges;
        if (!data) return;

        clearEl(root);

        const items = Array.isArray(data.items) ? data.items : [];
        const profiles = Array.isArray(data.profiles) ? data.profiles : [];

        const annexBtn = el('button', {
            className: 'hub-btn hub-btn-secondary',
            attrs: { type: 'button' },
            on: { click: () => window.printAnnex() }
        }, [
            el('i', { className: 'fas fa-qrcode', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: 'Annexe PDF + QR' })
        ]);

        root.appendChild(createViewHeader(
            'Badges, Parcours & Exercices',
            'Formations en ligne, parcours certifiants et exercices pratiques classés par plateforme et par famille.',
            data.updatedAt ? `Catalogue mis à jour le ${data.updatedAt}` : 'Catalogue des formations & exercices',
            annexBtn
        ));

        if (profiles.length) {
            const profilesBar = el('section', { className: 'hub-profiles-bar', attrs: { 'aria-label': 'Profils et portefeuilles publics' } });
            profiles.forEach((profile) => {
                const safeHref = safeExternalUrl(profile.url);
                const content = [
                    el('div', { className: 'hub-profile-top' }, [
                        el('strong', { text: profile.label || profile.id }),
                        profile.badge ? el('span', { className: 'hub-pill hub-pill-accent', text: profile.badge }) : null
                    ]),
                    el('span', { className: 'hub-profile-handle', text: profile.handle || '' })
                ];

                if (safeHref) {
                    const card = el('a', {
                        className: 'hub-profile-card',
                        attrs: { href: safeHref, target: '_blank', rel: 'noopener noreferrer' }
                    }, content);
                    card.addEventListener('click', () => trackEvent('click_preuves', { target: profile.id || 'profile' }));
                    profilesBar.appendChild(card);
                } else {
                    profilesBar.appendChild(el('div', { className: 'hub-profile-card' }, content));
                }
            });
            root.appendChild(profilesBar);
        }

        const availablePlatforms = new Set(items.map((item) => item.platform).filter(Boolean));
        const orderedPlatforms = PLATFORM_ORDER.filter((p) => p === 'Tous' || availablePlatforms.has(p));
        availablePlatforms.forEach((p) => {
            if (!orderedPlatforms.includes(p)) orderedPlatforms.push(p);
        });

        const availableFamilies = new Set(items.map((item) => getItemFamily(item)));
        const orderedFamilies = FAMILY_ORDER.filter((f) => f === 'Tous' || availableFamilies.has(f));

        const filterSection = el('section', { className: 'hub-filters-panel' });
        const countLabel = el('div', { className: 'hub-filter-count' });
        const grid = el('div', { className: 'hub-cards-grid badges-grid' });

        const updateGrid = () => {
            const selectedPlatform = state.badgeFilters.platform;
            const selectedFamily = state.badgeFilters.family;

            filterSection.querySelectorAll('[data-filter-platform]').forEach((btn) => {
                const active = btn.dataset.filterPlatform === selectedPlatform;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', String(active));
            });

            filterSection.querySelectorAll('[data-filter-family]').forEach((btn) => {
                const active = btn.dataset.filterFamily === selectedFamily;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', String(active));
            });

            const filtered = items.filter((item) => {
                const itemFamily = getItemFamily(item);
                const matchPlatform = selectedPlatform === 'Tous' || item.platform === selectedPlatform;
                const matchFamily = selectedFamily === 'Tous' || itemFamily === selectedFamily;
                return matchPlatform && matchFamily;
            });

            countLabel.textContent = selectedPlatform === 'Tous' && selectedFamily === 'Tous'
                ? 'Tous les badges, parcours et exercices'
                : `Filtre actif : ${[selectedPlatform !== 'Tous' ? selectedPlatform : null, selectedFamily !== 'Tous' ? (FAMILY_LABELS[selectedFamily] || selectedFamily) : null].filter(Boolean).join(' · ')}`;

            clearEl(grid);

            if (!filtered.length) {
                grid.appendChild(el('div', { className: 'hub-empty-state' }, [
                    el('p', { text: 'Aucune entrée ne correspond à cette combinaison de filtres.' }),
                    el('button', {
                        className: 'hub-btn hub-btn-secondary',
                        attrs: { type: 'button' },
                        text: 'Réinitialiser les filtres',
                        on: {
                            click: () => {
                                state.badgeFilters.platform = 'Tous';
                                state.badgeFilters.family = 'Tous';
                                updateGrid();
                            }
                        }
                    })
                ]));
                return;
            }

            filtered.forEach((item) => {
                const itemFamily = getItemFamily(item);
                const familyClass = FAMILY_CLASS[itemFamily] || 'cred-type--default';
                const card = el('article', {
                    className: `hub-card badge-card${item.highlight ? ' is-highlighted' : ''}`,
                    dataset: { itemId: item.id }
                });

                const cardTop = el('div', { className: 'hub-card-badges' }, [
                    el('span', { className: `hub-cred-type ${familyClass}`, text: itemFamily })
                ]);
                card.appendChild(cardTop);

                const badgeImg = safeLocalTextPath(item.badgeImage, 'png|webp|jpg|jpeg');
                const titleEl = el('h2', { className: 'hub-card-title', text: item.title || '' });
                const metaLine = [item.platform, item.domain, item.date].filter(Boolean).join(' · ');
                const metaEl = metaLine ? el('div', { className: 'hub-card-meta', text: metaLine }) : null;

                if (badgeImg) {
                    const thumbImg = el('img', {
                        className: 'badge-card-thumb',
                        attrs: {
                            src: badgeImg,
                            alt: `Visuel ${item.title || 'du badge'}`,
                            loading: 'lazy',
                            decoding: 'async'
                        }
                    });
                    const thumbBtn = el('button', {
                        className: 'badge-thumb-btn',
                        attrs: {
                            type: 'button',
                            title: 'Afficher le badge en grand',
                            'aria-label': `Afficher le visuel de ${item.title || 'ce badge'} en grand`
                        },
                        on: {
                            click: (event) => openBadgeLightbox(item, badgeImg, event.currentTarget)
                        }
                    }, [thumbImg]);
                    const headerBody = el('div', { className: 'badge-card-header-body' }, [titleEl, metaEl]);
                    card.appendChild(el('div', { className: 'badge-card-header' }, [thumbBtn, headerBody]));
                } else {
                    card.appendChild(titleEl);
                    if (metaEl) card.appendChild(metaEl);
                }

                if (item.summary) {
                    card.appendChild(el('p', { className: 'hub-card-summary', text: item.summary }));
                }

                const skills = Array.isArray(item.skills) ? item.skills : [];
                if (skills.length) {
                    const skillsList = el('div', { className: 'hub-tags-row' });
                    skills.forEach((skill) => {
                        skillsList.appendChild(el('span', { className: 'hub-tag', text: skill }));
                    });
                    card.appendChild(skillsList);
                }

                const actions = el('div', { className: 'hub-card-actions' });
                const actionLabel = item.actionLabel || FAMILY_ACTION_LABELS[itemFamily] || 'Voir le visuel';

                if (badgeImg) {
                    const actionIcon = itemFamily === 'Parcours' ? 'fas fa-award' : 'fas fa-eye';
                    actions.appendChild(el('button', {
                        className: 'hub-btn hub-btn-primary',
                        attrs: { type: 'button' },
                        on: {
                            click: (event) => openBadgeLightbox(item, badgeImg, event.currentTarget)
                        }
                    }, [
                        el('i', { className: actionIcon, attrs: { 'aria-hidden': 'true' } }),
                        el('span', { text: actionLabel })
                    ]));
                } else {
                    const isGithubUrl = typeof item.proofUrl === 'string' && item.proofUrl.includes('github.com');
                    const actionIcon = isGithubUrl ? 'fab fa-github' : (itemFamily === 'Exercice' ? 'fas fa-code' : 'fas fa-arrow-up-right-from-square');
                    const mainLink = createExternalLink(item.proofUrl, actionLabel, {
                        className: 'hub-btn hub-btn-primary',
                        iconClass: actionIcon,
                        trackEventName: isGithubUrl ? 'click_git' : 'click_preuves',
                        trackTarget: item.id || 'exercice'
                    });

                    if (mainLink) {
                        actions.appendChild(mainLink);
                    }
                }

                const aiBtn = createAskAiButton(item.aiPrompt);
                if (aiBtn) actions.appendChild(aiBtn);

                card.appendChild(actions);
                grid.appendChild(card);
            });
        };

        const platformGroup = el('div', { className: 'hub-filter-group' }, [
            el('span', { className: 'hub-filter-label', text: 'Plateforme :' }),
            el('div', { className: 'hub-filter-chips' }, orderedPlatforms.map((platform) => el('button', {
                className: 'hub-filter-chip',
                attrs: { type: 'button', 'aria-pressed': String(state.badgeFilters.platform === platform) },
                dataset: { filterPlatform: platform },
                text: platform,
                on: {
                    click: () => {
                        state.badgeFilters.platform = platform;
                        updateGrid();
                    }
                }
            })))
        ]);

        const familyGroup = el('div', { className: 'hub-filter-group' }, [
            el('span', { className: 'hub-filter-label', text: 'Famille :' }),
            el('div', { className: 'hub-filter-chips' }, orderedFamilies.map((family) => el('button', {
                className: 'hub-filter-chip',
                attrs: { type: 'button', 'aria-pressed': String(state.badgeFilters.family === family) },
                dataset: { filterFamily: family },
                text: FAMILY_LABELS[family] || family,
                on: {
                    click: () => {
                        state.badgeFilters.family = family;
                        updateGrid();
                    }
                }
            })))
        ]);

        filterSection.appendChild(platformGroup);
        filterSection.appendChild(familyGroup);
        filterSection.appendChild(countLabel);

        root.appendChild(filterSection);
        root.appendChild(grid);

        updateGrid();
        renderPdfAnnexBadges(data);
    }

    function renderPdfAnnexBadges(data) {
        const profilesList = document.getElementById('annex-profiles-list');
        const summaryRoot = document.getElementById('annex-badges-summary');
        if (!data) return;

        const profiles = Array.isArray(data.profiles) ? data.profiles : [];
        const items = Array.isArray(data.items) ? data.items : [];

        if (profilesList) {
            clearEl(profilesList);
            const isListContainer = profilesList.tagName === 'UL' || profilesList.tagName === 'OL';
            const listHost = isListContainer ? profilesList : el('ul', { className: 'annex-profiles-list' });
            profiles.forEach((profile) => {
                const li = el('li', { className: 'annex-profile-item' }, [
                    el('strong', { text: profile.label || '' }),
                    el('span', { className: 'annex-profile-handle', text: profile.handle ? ` — ${profile.handle}` : '' }),
                    profile.url ? el('span', { className: 'annex-profile-url', text: ` (${profile.url})` }) : null
                ]);
                listHost.appendChild(li);
            });
            if (!isListContainer) {
                profilesList.appendChild(listHost);
            }
        }

        if (summaryRoot) {
            clearEl(summaryRoot);

            const byPlatform = new Map();
            items.forEach((item) => {
                const platform = item.platform || 'Autre';
                if (!byPlatform.has(platform)) byPlatform.set(platform, []);
                byPlatform.get(platform).push(item);
            });

            const statsBar = el('div', { className: 'annex-stats-bar' }, [
                el('span', { className: 'annex-stat-pill', text: 'Formations & exercices par plateforme' }),
                data.updatedAt ? el('span', { className: 'annex-stat-pill', text: `Maj ${data.updatedAt}` }) : null
            ]);
            summaryRoot.appendChild(statsBar);

            const groupsGrid = el('div', { className: 'annex-groups-grid' });
            byPlatform.forEach((groupItems, platform) => {
                const block = el('div', { className: 'annex-platform-block' });
                block.appendChild(el('h4', {
                    className: 'annex-platform-title',
                    text: platform
                }));

                const ul = el('ul', { className: 'annex-items-list' });
                const sorted = [...groupItems].sort((a, b) => Number(Boolean(b.highlight)) - Number(Boolean(a.highlight)));
                const visible = sorted.slice(0, 8);
                visible.forEach((item) => {
                    const itemFamily = getItemFamily(item);
                    ul.appendChild(el('li', { className: 'annex-item-row' }, [
                        el('span', { className: 'annex-item-type', text: `[${itemFamily}] ` }),
                        el('span', { text: item.title || '' }),
                        item.date ? el('span', { className: 'annex-item-date', text: ` (${item.date})` }) : null
                    ]));
                });
                if (sorted.length > visible.length) {
                    ul.appendChild(el('li', {
                        className: 'annex-item-more',
                        text: 'Catalogue complet et liens directs en ligne via le QR code'
                    }));
                }
                block.appendChild(ul);
                groupsGrid.appendChild(block);
            });
            summaryRoot.appendChild(groupsGrid);
        }
    }

    /* --- 7.2 WORKFLOWS n8n (<n8n-demo> LAZY + FALLBACK) --- */

    function renderWorkflowsView() {
        const root = document.getElementById('workflows-root');
        if (!root) return;

        if (state.errors.workflows) {
            renderDataErrorBanner(root, 'Workflows n8n', state.errors.workflows);
            return;
        }
        const data = state.data.workflows;
        if (!data) return;

        clearEl(root);

        const items = Array.isArray(data.items) ? data.items : [];
        const blueprints = Array.isArray(data.blueprints) ? data.blueprints : [];
        const roadmap = Array.isArray(data.roadmap) ? data.roadmap : [];

        root.appendChild(createViewHeader(
            'Workflows n8n & Orchestration Agentique',
            'Exports publics dépersonnalisés rendus en direct via <n8n-demo> (chargement paresseux à l’ouverture), avec schéma d’étapes et JSON inspectable.',
            data.updatedAt ? `Schémas dépersonnalisés · Mis à jour le ${data.updatedAt}` : 'Schémas dépersonnalisés & blueprints publics'
        ));

        if (items.length) {
            const workflowsList = el('div', { className: 'hub-stack-list workflows-list' });
            items.forEach((item) => {
                const card = el('article', {
                    className: 'hub-card workflow-card',
                    dataset: { itemId: item.id }
                });

                card.appendChild(el('div', { className: 'hub-card-badges' }, [
                    item.category ? el('span', { className: 'hub-pill hub-pill-neutral', text: item.category }) : null,
                    item.status ? el('span', { className: 'hub-pill hub-pill-status', text: item.status }) : null
                ]));

                card.appendChild(el('h2', { className: 'hub-card-title', text: item.title || item.id }));

                const metaGrid = el('div', { className: 'workflow-specs-grid' });
                if (item.problem) {
                    metaGrid.appendChild(el('div', { className: 'workflow-spec-box' }, [
                        el('h3', { text: 'Problème résolu' }),
                        el('p', { text: item.problem })
                    ]));
                }
                if (item.architecture) {
                    metaGrid.appendChild(el('div', { className: 'workflow-spec-box' }, [
                        el('h3', { text: 'Architecture' }),
                        el('p', { text: item.architecture })
                    ]));
                }
                if (Array.isArray(item.guardrails) && item.guardrails.length) {
                    const ul = el('ul', { className: 'hub-bullets' }, item.guardrails.map((g) => el('li', { text: g })));
                    metaGrid.appendChild(el('div', { className: 'workflow-spec-box' }, [
                        el('h3', { text: 'Garde-fous' }),
                        ul
                    ]));
                }
                card.appendChild(metaGrid);

                card.appendChild(mountN8nWorkflowPreview(item));

                const actions = el('div', { className: 'hub-card-actions' });
                const repoLink = createExternalLink(item.repoUrl, 'Voir sur GitHub', {
                    className: 'hub-btn hub-btn-secondary',
                    iconClass: 'fab fa-github',
                    trackEventName: 'click_git',
                    trackTarget: item.id || 'workflow'
                });
                if (repoLink) actions.appendChild(repoLink);
                if (item.appId) actions.appendChild(el('a', {
                    className: 'hub-btn hub-btn-primary', text: 'Voir les films',
                    attrs: { href: '#applis/' + encodeURIComponent(item.appId) }
                }));

                const aiBtn = createAskAiButton(item.aiPrompt);
                if (aiBtn) actions.appendChild(aiBtn);

                card.appendChild(actions);
                workflowsList.appendChild(card);
            });
            root.appendChild(workflowsList);
        }

        if (blueprints.length) {
            const section = el('section', { className: 'hub-subsection' });
            section.appendChild(el('h2', { className: 'hub-subsection-title', text: 'Pages Labo IA (orioris.com) & Dépôts blueprints' }));
            const grid = el('div', { className: 'hub-cards-grid hub-cards-grid-2' });
            blueprints.forEach((bp) => {
                const card = el('article', { className: 'hub-card blueprint-card' });
                card.appendChild(el('h3', { className: 'hub-card-title', text: bp.title || '' }));
                if (bp.summary) card.appendChild(el('p', { className: 'hub-card-summary', text: bp.summary }));
                const isOrioris = typeof bp.url === 'string' && bp.url.includes('orioris.com');
                const link = createExternalLink(
                    bp.url,
                    isOrioris ? 'Explorer sur orioris.com' : 'Ouvrir le dépôt GitHub',
                    {
                        className: 'hub-btn hub-btn-secondary',
                        iconClass: isOrioris ? 'fas fa-flask' : 'fab fa-github',
                        trackEventName: isOrioris ? 'click_orioris' : 'click_git',
                        trackTarget: bp.title || 'blueprint'
                    }
                );
                if (link) card.appendChild(el('div', { className: 'hub-card-actions' }, [link]));
                grid.appendChild(card);
            });
            section.appendChild(grid);
            root.appendChild(section);
        }

        if (roadmap.length) {
            const section = el('section', { className: 'hub-subsection' });
            section.appendChild(el('h2', { className: 'hub-subsection-title', text: 'Évolutions Multi-Agents n8n' }));
            const grid = el('div', { className: 'hub-cards-grid hub-cards-grid-3' });
            roadmap.forEach((rm) => {
                const card = el('article', { className: 'hub-card roadmap-card', dataset: { itemId: rm.id } });
                if (rm.status) {
                    card.appendChild(el('div', { className: 'hub-card-badges' }, [
                        el('span', { className: 'hub-pill hub-pill-accent', text: rm.status })
                    ]));
                }
                card.appendChild(el('h3', { className: 'hub-card-title', text: rm.title || '' }));
                if (rm.summary) card.appendChild(el('p', { className: 'hub-card-summary', text: rm.summary }));
                grid.appendChild(card);
            });
            section.appendChild(grid);
            root.appendChild(section);
        }
    }

    /* --- 7.3 BUNKER DOCKER & ÉTUDES DE CAS --- */

    const CASE_STEP_DEFS = [
        { key: 'symptom', label: '1. Symptôme' },
        { key: 'evidence', label: '2. Preuves & Logs (Dozzle)' },
        { key: 'solution', label: '3. Architecture' },
        { key: 'verification', label: '4. Vérification' }
    ];

    function appendCasesSection(root) {
        if (state.errors.cases) {
            const errBox = el('div', {});
            renderDataErrorBanner(errBox, 'Études de cas', state.errors.cases);
            root.appendChild(errBox);
            return;
        }
        const casesData = state.data.cases;
        if (!casesData) return;

        const items = Array.isArray(casesData.items) ? casesData.items : [];
        if (!items.length) return;

        const casesSection = el('section', {
            className: 'hub-subsection',
            id: 'docker-cases-section',
            dataset: { itemId: 'docker-cases-section' }
        });

        const headRow = el('div', { className: 'bunker-layer-head' }, [
            el('div', {}, [
                el('h2', { className: 'hub-subsection-title', text: 'Études de cas & Résolution d’incidents' }),
                el('p', {
                    className: 'hub-card-summary',
                    text: 'Démarche diagnostique appliquée sur l’infrastructure : du symptôme observé dans Dozzle / Docker Desktop jusqu’à la vérification en production.'
                })
            ]),
            createExternalLink(casesData.laboUrl || 'https://orioris.com/labo-ia/', 'Labo IA (orioris.com)', {
                className: 'hub-btn hub-btn-secondary',
                iconClass: 'fas fa-flask',
                trackEventName: 'click_orioris',
                trackTarget: 'labo_ia'
            })
        ]);
        casesSection.appendChild(headRow);

        const list = el('div', { className: 'hub-stack-list cases-list' });
        items.forEach((item) => {
            const card = el('article', {
                className: 'hub-card case-card',
                dataset: { itemId: item.id }
            });

            if (item.tag) {
                card.appendChild(el('div', { className: 'hub-card-badges' }, [
                    el('span', { className: 'hub-pill hub-pill-accent', text: item.tag })
                ]));
            }

            card.appendChild(el('h3', { className: 'hub-card-title', text: item.title || '' }));

            const stepsObj = item.steps && typeof item.steps === 'object' ? item.steps : {};
            let activeStepKey = 'symptom';

            const tabsRow = el('div', { className: 'case-steps-tabs', attrs: { role: 'tablist' } });
            const panel = el('div', { className: 'case-step-panel', attrs: { role: 'tabpanel' } });

            const updateStepPanel = () => {
                tabsRow.querySelectorAll('[data-case-step]').forEach((tab) => {
                    const active = tab.dataset.caseStep === activeStepKey;
                    tab.classList.toggle('is-active', active);
                    tab.setAttribute('aria-selected', String(active));
                });

                clearEl(panel);
                const activeDef = CASE_STEP_DEFS.find((d) => d.key === activeStepKey) || CASE_STEP_DEFS[0];
                const stepContent = stepsObj[activeStepKey];
                panel.appendChild(el('div', { className: 'case-step-heading', text: activeDef.label }));

                if (Array.isArray(stepContent)) {
                    panel.appendChild(el('ul', { className: 'hub-bullets' }, stepContent.map((line) => el('li', { text: String(line) }))));
                } else {
                    panel.appendChild(el('p', {
                        className: 'case-step-text',
                        text: stepContent ? String(stepContent) : 'Information non renseignée.'
                    }));
                }
            };

            CASE_STEP_DEFS.forEach((def) => {
                tabsRow.appendChild(el('button', {
                    className: 'case-step-tab',
                    attrs: {
                        type: 'button',
                        role: 'tab',
                        'aria-selected': String(def.key === activeStepKey)
                    },
                    dataset: { caseStep: def.key },
                    text: def.label,
                    on: {
                        click: () => {
                            activeStepKey = def.key;
                            updateStepPanel();
                        }
                    }
                }));
            });

            updateStepPanel();
            card.appendChild(tabsRow);
            card.appendChild(panel);

            const actions = el('div', { className: 'hub-card-actions' });
            const itemLaboUrl = item.laboUrl || casesData.laboUrl;
            const extLink = createExternalLink(itemLaboUrl, 'Voir sur orioris.com', {
                className: 'hub-btn hub-btn-secondary',
                iconClass: 'fas fa-arrow-up-right-from-square',
                trackEventName: 'click_orioris',
                trackTarget: item.id || 'case'
            });
            if (extLink) actions.appendChild(extLink);

            const aiBtn = createAskAiButton(item.aiPrompt);
            if (aiBtn) actions.appendChild(aiBtn);

            card.appendChild(actions);
            list.appendChild(card);
        });

        casesSection.appendChild(list);
        root.appendChild(casesSection);
    }

    function renderBunkerView() {
        const root = document.getElementById('docker-root');
        if (!root) return;

        if (state.errors.bunker) {
            renderDataErrorBanner(root, 'Infrastructure Docker', state.errors.bunker);
            return;
        }
        const data = state.data.bunker;
        if (!data) return;

        clearEl(root);

        const principles = Array.isArray(data.principles) ? data.principles : [];
        const layers = Array.isArray(data.layers) ? data.layers : [];
        const composePath = safeLocalTextPath(data.composePublicPath, 'ya?ml');

        const headerActions = el('div', { className: 'hub-view-actions' });
        const repoBtn = createExternalLink(data.repoUrl, 'Dépôt orioris-infra-docker', {
            className: 'hub-btn hub-btn-secondary',
            iconClass: 'fab fa-github',
            trackEventName: 'click_git',
            trackTarget: 'orioris-infra-docker'
        });
        if (repoBtn) headerActions.appendChild(repoBtn);

        if (composePath) {
            const composeLink = createExternalLink(composePath, 'docker-compose.yml anonymisé', {
                className: 'hub-btn hub-btn-primary',
                iconClass: 'fas fa-file-code',
                trackEventName: 'click_git',
                trackTarget: 'docker_compose_public'
            });
            if (composeLink) headerActions.appendChild(composeLink);
        }

        root.appendChild(createViewHeader(
            'Infrastructure Docker, Zero Trust & Études de cas',
            'Topologie auto-hébergée cloisonnée, observabilité Dozzle / Docker Desktop et diagnostics incidents : aucune IP privée ni secret exposé.',
            data.updatedAt ? `Topologie dynamique · Mis à jour le ${data.updatedAt}` : 'Topologie dynamique Zero Trust',
            headerActions.childNodes.length ? headerActions : null
        ));

        if (principles.length) {
            const principlesSection = el('section', { className: 'hub-subsection' });
            principlesSection.appendChild(el('h2', { className: 'hub-subsection-title', text: 'Principes Zero Trust' }));
            const pGrid = el('div', { className: 'hub-principles-grid' });
            principles.forEach((principle) => {
                if (typeof principle === 'string') {
                    pGrid.appendChild(el('div', { className: 'hub-principle-card' }, [
                        el('i', { className: 'fas fa-shield-halved', attrs: { 'aria-hidden': 'true' } }),
                        el('p', { text: principle })
                    ]));
                } else if (principle && typeof principle === 'object') {
                    pGrid.appendChild(el('div', { className: 'hub-principle-card' }, [
                        el('strong', { text: principle.title || principle.name || '' }),
                        principle.summary || principle.description
                            ? el('p', { text: principle.summary || principle.description })
                            : null
                    ]));
                }
            });
            principlesSection.appendChild(pGrid);
            root.appendChild(principlesSection);
        }

        const filterBar = el('div', { className: 'hub-filter-chips bunker-filter-bar' });
        const layersContainer = el('div', { className: 'hub-stack-list bunker-layers-list' });

        const renderLayers = () => {
            filterBar.querySelectorAll('[data-bunker-layer]').forEach((btn) => {
                const active = btn.dataset.bunkerLayer === state.bunkerActiveLayer;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', String(active));
            });

            clearEl(layersContainer);
            const selected = state.bunkerActiveLayer === 'all'
                ? layers
                : layers.filter((layer) => layer.id === state.bunkerActiveLayer);

            selected.forEach((layer) => {
                const card = el('section', {
                    className: 'hub-card bunker-layer-card',
                    dataset: { itemId: layer.id }
                });

                const head = el('div', { className: 'bunker-layer-head' }, [
                    el('div', {}, [
                        el('h2', { className: 'hub-card-title', text: layer.title || layer.id }),
                        layer.summary ? el('p', { className: 'hub-card-summary', text: layer.summary }) : null
                    ]),
                    createAskAiButton(layer.aiPrompt)
                ]);
                card.appendChild(head);

                const services = Array.isArray(layer.services) ? layer.services : [];
                if (services.length) {
                    const servicesGrid = el('div', { className: 'bunker-services-grid' });
                    services.forEach((svc) => {
                        const isPrivate = /priv|interne|isol|tailscale|bunker/i.test(svc.exposure || '');
                        const svcCard = el('div', { className: 'bunker-service-card' }, [
                            el('div', { className: 'bunker-service-top' }, [
                                el('strong', { text: svc.name || '' }),
                                svc.exposure
                                    ? el('span', {
                                        className: `hub-pill ${isPrivate ? 'hub-pill-private' : 'hub-pill-public'}`,
                                        text: svc.exposure
                                    })
                                    : null
                            ]),
                            svc.role ? el('p', { className: 'bunker-service-role', text: svc.role }) : null
                        ]);
                        servicesGrid.appendChild(svcCard);
                    });
                    card.appendChild(servicesGrid);
                }

                layersContainer.appendChild(card);
            });
        };

        const filterButtons = [
            { id: 'all', label: 'Toutes les couches' },
            ...layers.map((layer) => ({ id: layer.id, label: layer.title || layer.id }))
        ];

        filterButtons.forEach((item) => {
            filterBar.appendChild(el('button', {
                className: 'hub-filter-chip',
                attrs: { type: 'button', 'aria-pressed': String(state.bunkerActiveLayer === item.id) },
                dataset: { bunkerLayer: item.id },
                text: item.label,
                on: {
                    click: () => {
                        state.bunkerActiveLayer = item.id;
                        renderLayers();
                    }
                }
            }));
        });

        root.appendChild(filterBar);
        root.appendChild(layersContainer);

        if (composePath) {
            const composeCard = el('section', {
                className: 'hub-card',
                dataset: { itemId: 'docker-compose-preview' }
            });
            composeCard.appendChild(el('h2', { className: 'hub-card-title', text: 'Manifeste Docker Compose anonymisé' }));
            composeCard.appendChild(el('p', {
                className: 'hub-card-summary',
                text: 'Copie publique épurée de tout secret, identifiant personnel ou chemin machine : réseaux isolés, digests figés, Agent Veille et profil backup-tools.'
            }));

            const details = el('details', { className: 'hub-details' });
            const summary = el('summary', { text: `Afficher ${composePath}` });
            const pre = el('pre', { className: 'hub-code-block', text: 'Chargement…' });
            details.appendChild(summary);
            details.appendChild(pre);

            let loadedCompose = false;
            details.addEventListener('toggle', async () => {
                if (!details.open || loadedCompose) return;
                loadedCompose = true;
                try {
                    const res = await fetch(composePath, { cache: 'no-cache' });
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    pre.textContent = await res.text();
                } catch (err) {
                    pre.textContent = `Impossible de charger ${composePath} (${err.message}).`;
                }
            });

            composeCard.appendChild(details);
            root.appendChild(composeCard);
        }

        renderLayers();
        appendCasesSection(root);
    }

    /* --- 7.5 APPLIS & CONSTELLATION --- */

    function mountFilmPlayer(card, films) {
        const available = films.filter(film => safeLocalTextPath(film.path, 'mp4|webm'));
        if (!available.length) return;
        const player = el('video', {
            className: 'hub-app-video',
            attrs: { controls: true, playsinline: true, preload: 'metadata' }
        });
        const caption = el('p', { className: 'hub-card-summary', attrs: { 'aria-live': 'polite' } });
        const buttons = available.map(film => el('button', {
            className: 'hub-filter-chip', attrs: { type: 'button' },
            text: film.title + ' · ' + film.duration,
            on: { click: () => selectFilm(film) }
        }));
        function selectFilm(film) {
            if (player.getAttribute('src') === film.path) return;
            player.pause();
            player.setAttribute('aria-label', film.title);
            player.src = film.path;
            caption.textContent = film.description;
            buttons.forEach((button, index) => {
                const active = available[index] === film;
                button.classList.toggle('is-active', active);
                button.setAttribute('aria-pressed', String(active));
            });
        }
        const info = el('div', { className: 'film-info' }, Array.from(card.children));
        info.append(el('div', {
            className: 'hub-filter-chips', attrs: { role: 'group', 'aria-label': 'Choisir un film' }
        }, buttons), caption);
        card.classList.add('has-films');
        card.append(info, el('div', { className: 'hub-app-video-wrap' }, player));
        selectFilm(available[0]);
    }

    function renderApplisView() {
        const root = document.getElementById('applis-root');
        if (!root) return;

        if (state.errors.apps && state.errors.ecosystem) {
            renderDataErrorBanner(root, 'Applis & Constellation', state.errors.apps);
            return;
        }

        const appsData = state.data.apps;
        const ecoData = state.data.ecosystem;
        if (!appsData && !ecoData) return;

        clearEl(root);

        const domains = Array.isArray(ecoData?.domains) ? ecoData.domains : [];
        const apps = Array.isArray(appsData?.items) ? appsData.items : [];

        root.appendChild(createViewHeader(
            'Applications & Constellation ORIORIS',
            'Outils publics (Bibliothèque Molécules TDAH, Cockpit, Video Lab), sous-domaines ORIORIS et frontière stricte avec l’infrastructure Docker privée.',
            appsData?.updatedAt ? `Écosystème dynamique · Mis à jour le ${appsData.updatedAt}` : 'Écosystème ORIORIS & outils'
        ));

        if (state.errors.ecosystem) {
            const errBox = el('div', {});
            renderDataErrorBanner(errBox, 'Constellation', state.errors.ecosystem);
            root.appendChild(errBox);
        } else if (domains.length) {
            const ecoSection = el('section', { className: 'hub-subsection' });
            ecoSection.appendChild(el('h2', { className: 'hub-subsection-title', text: 'Constellation des domaines & frontières' }));
            const ecoGrid = el('div', { className: 'hub-cards-grid hub-cards-grid-2' });

            domains.forEach((dom) => {
                const isBunkerBoundary = /bunker|priv|isol/i.test(`${dom.domain || ''} ${dom.status || ''} ${dom.securityBoundary || ''}`);
                const card = el('article', {
                    className: `hub-card eco-card${isBunkerBoundary ? ' is-private-boundary' : ''}`,
                    dataset: { itemId: dom.id }
                });

                card.appendChild(el('div', { className: 'hub-card-badges' }, [
                    dom.status ? el('span', { className: `hub-pill ${isBunkerBoundary ? 'hub-pill-private' : 'hub-pill-status'}`, text: dom.status }) : null,
                    dom.repo ? el('span', { className: 'hub-pill hub-pill-neutral', text: dom.repo }) : null
                ]));

                card.appendChild(el('h3', { className: 'hub-card-title', text: dom.domain || '' }));
                if (dom.role) card.appendChild(el('p', { className: 'hub-card-summary', text: dom.role }));
                if (dom.securityBoundary) {
                    card.appendChild(el('div', { className: 'hub-security-note' }, [
                        el('i', { className: 'fas fa-lock', attrs: { 'aria-hidden': 'true' } }),
                        el('span', { text: dom.securityBoundary })
                    ]));
                }

                const actions = el('div', { className: 'hub-card-actions' });
                const siteLink = createExternalLink(dom.url, 'Ouvrir le domaine', {
                    className: 'hub-btn hub-btn-primary',
                    iconClass: 'fas fa-globe',
                    trackEventName: 'click_orioris',
                    trackTarget: dom.id || 'domain'
                });
                if (siteLink) actions.appendChild(siteLink);

                const repoLink = createExternalLink(dom.repoUrl, 'Dépôt GitHub', {
                    className: 'hub-btn hub-btn-secondary',
                    iconClass: 'fab fa-github',
                    trackEventName: 'click_git',
                    trackTarget: dom.repo || dom.id || 'repo'
                });
                if (repoLink) actions.appendChild(repoLink);

                if (actions.childNodes.length) card.appendChild(actions);
                ecoGrid.appendChild(card);
            });

            ecoSection.appendChild(ecoGrid);
            root.appendChild(ecoSection);
        }

        if (state.errors.apps) {
            const errBox = el('div', {});
            renderDataErrorBanner(errBox, 'Applications', state.errors.apps);
            root.appendChild(errBox);
        } else if (apps.length) {
            const appsSection = el('section', { className: 'hub-subsection' });
            appsSection.appendChild(el('h2', { className: 'hub-subsection-title', text: 'Applications & Outils' }));

            const filterBar = el('div', { className: 'hub-filter-chips' });
            const appsGrid = el('div', { className: 'hub-cards-grid' });

            const isPrivateApp = (app) => /priv|bunker/i.test(app.visibility || '');

            const renderAppsGrid = () => {
                filterBar.querySelectorAll('[data-app-vis]').forEach((btn) => {
                    const active = btn.dataset.appVis === state.appsVisibilityFilter;
                    btn.classList.toggle('is-active', active);
                    btn.setAttribute('aria-pressed', String(active));
                });

                appsGrid.querySelectorAll('video').forEach(video => video.pause());
                clearEl(appsGrid);
                const filtered = apps.filter((app) => {
                    if (state.appsVisibilityFilter === 'public') return !isPrivateApp(app);
                    if (state.appsVisibilityFilter === 'private') return isPrivateApp(app);
                    return true;
                });

                filtered.forEach((app) => {
                    const priv = isPrivateApp(app);
                    const safeVideo = safeLocalTextPath(app.videoPath, 'mp4|webm');
                    const card = el('article', {
                        className: `hub-card app-card${priv ? ' is-private-app' : ''}${app.highlight ? ' is-highlight' : ''}`,
                        dataset: { itemId: app.id }
                    });

                    card.appendChild(el('div', { className: 'hub-card-badges' }, [
                        app.highlight ? el('span', { className: 'hub-pill hub-pill-accent', text: 'Mise en avant' }) : null,
                        el('span', {
                            className: `hub-pill ${priv ? 'hub-pill-private' : 'hub-pill-public'}`,
                            text: app.visibility || (priv ? 'Privé Docker' : 'Public')
                        }),
                        app.status ? el('span', { className: 'hub-pill hub-pill-status', text: app.status }) : null,
                        app.category ? el('span', { className: 'hub-pill hub-pill-neutral', text: app.category }) : null
                    ]));

                    card.appendChild(el('h3', { className: 'hub-card-title', text: app.name || '' }));
                    if (app.summary) card.appendChild(el('p', { className: 'hub-card-summary', text: app.summary }));

                    if (safeVideo && !app.films?.length) {
                        const videoEl = el('video', {
                            className: 'hub-app-video',
                            attrs: {
                                controls: true,
                                preload: 'metadata',
                                playsinline: true,
                                src: safeVideo
                            }
                        });
                        card.appendChild(el('div', { className: 'hub-app-video-wrap' }, videoEl));
                    }

                    if (Array.isArray(app.stack) && app.stack.length) {
                        card.appendChild(el('div', { className: 'hub-tags-row' }, app.stack.map((tech) => el('span', { className: 'hub-tag', text: tech }))));
                    }

                    const actions = el('div', { className: 'hub-card-actions' });
                    if (app.workflowId) actions.appendChild(el('a', {
                        className: 'hub-btn hub-btn-primary', text: 'Explorer le workflow',
                        attrs: { href: '#workflows/' + encodeURIComponent(app.workflowId) }
                    }));
                    const appLink = createExternalLink(app.url, 'Voir en ligne', {
                        className: 'hub-btn hub-btn-primary',
                        iconClass: 'fas fa-arrow-up-right-from-square',
                        trackEventName: 'click_orioris',
                        trackTarget: app.id || 'app'
                    });
                    if (appLink) actions.appendChild(appLink);

                    const repoLink = createExternalLink(app.repoUrl, 'Code / Doc', {
                        className: 'hub-btn hub-btn-secondary',
                        iconClass: 'fab fa-github',
                        trackEventName: 'click_git',
                        trackTarget: app.id || 'app_repo'
                    });
                    if (repoLink) actions.appendChild(repoLink);

                    const aiBtn = createAskAiButton(app.aiPrompt);
                    if (aiBtn) actions.appendChild(aiBtn);

                    if (app.films?.length) mountFilmPlayer(card, app.films);
                    const info = card.querySelector('.film-info');
                    if (actions.childNodes.length) (info || card).appendChild(actions);
                    if (info) appsGrid.prepend(card);
                    else appsGrid.appendChild(card);
                });
            };

            [
                { id: 'all', label: 'Toutes' },
                { id: 'public', label: 'Public' },
                { id: 'private', label: 'Privé Docker' }
            ].forEach((opt) => {
                filterBar.appendChild(el('button', {
                    className: 'hub-filter-chip',
                    attrs: { type: 'button', 'aria-pressed': String(state.appsVisibilityFilter === opt.id) },
                    dataset: { appVis: opt.id },
                    text: opt.label,
                    on: {
                        click: () => {
                            state.appsVisibilityFilter = opt.id;
                            renderAppsGrid();
                        }
                    }
                }));
            });

            appsSection.appendChild(filterBar);
            appsSection.appendChild(appsGrid);
            root.appendChild(appsSection);
            renderAppsGrid();
        }
    }

    /* --- 7.5 SOUS LE CAPOT DANS L'ASSISTANT IA --- */

    function isLocalPreviewHost() {
        const host = (window.location.hostname || '').toLowerCase();
        return window.location.protocol === 'file:' || host === '127.0.0.1' || host === 'localhost';
    }

    function setChatHoodOpen(open) {
        const panel = document.getElementById('chat-hood-panel');
        const btn = document.getElementById('ai-hood-btn');
        state.chatHoodOpen = Boolean(open);
        if (panel) {
            panel.hidden = !state.chatHoodOpen;
        }
        if (btn) {
            btn.classList.toggle('is-active', state.chatHoodOpen);
            btn.setAttribute('aria-expanded', String(state.chatHoodOpen));
        }
        if (state.chatHoodOpen) {
            renderChatHoodPanel();
        }
    }

    function renderChatHoodPanel() {
        const panel = document.getElementById('chat-hood-panel');
        if (!panel) return;

        clearEl(panel);

        const data = state.data.underTheHood;
        const layers = Array.isArray(data?.layers) ? data.layers : [];
        const highlightId = data?.workflowHighlightId || 'question-cv';
        const localMode = isLocalPreviewHost();

        let statusText = 'IA connectée · Prête sur cv.orioris.com';
        let statusTone = 'hub-pill-status';
        if (localMode) {
            statusText = 'Aperçu local : webhook bloqué par CORS (origine autorisée : cv.orioris.com)';
            statusTone = 'hub-pill-accent';
        } else if (state.iaStatus === 'busy') {
            statusText = 'Connexion LiteLLM / Qdrant en cours…';
            statusTone = 'hub-pill-accent';
        } else if (state.iaStatus === 'off') {
            statusText = 'Service momentanément indisponible';
            statusTone = 'hub-pill-private';
        }

        panel.appendChild(el('div', { className: 'chat-hood-status-card' }, [
            el('div', { className: 'chat-hood-status-head' }, [
                el('span', { text: 'Sous le capot · Assistant & Stack Live' }),
                el('span', { className: `hub-pill ${statusTone}`, text: localMode ? 'CORS local' : state.iaStatus.toUpperCase() })
            ]),
            el('p', { style: 'margin:0;color:var(--hub-text-muted);line-height:1.4', text: statusText })
        ]));

        if (layers.length) {
            const stepsWrap = el('div', { className: 'chat-hood-steps' });
            layers.forEach((layer, idx) => {
                const stepNum = layer.step !== undefined && layer.step !== null ? String(layer.step) : String(idx + 1);
                stepsWrap.appendChild(el('div', { className: 'chat-hood-step' }, [
                    el('strong', { text: `${stepNum}. ${layer.title || ''}` }),
                    layer.summary ? el('p', { text: layer.summary }) : null
                ]));
            });
            panel.appendChild(stepsWrap);
        } else if (state.errors.underTheHood) {
            panel.appendChild(el('p', {
                style: 'margin:0;color:var(--hub-text-muted)',
                text: 'Ouvrez le hub via un serveur HTTP local ou sur cv.orioris.com pour charger le détail JSON.'
            }));
        }

        panel.appendChild(el('div', { className: 'hub-view-actions', style: 'margin-top:2px' }, [
            ...[highlightId, data?.syncWorkflowId].filter(Boolean).map((id) => el('button', {
                className: id === highlightId ? 'hub-btn hub-btn-primary' : 'hub-btn hub-btn-secondary',
                attrs: { type: 'button' },
                on: {
                    click: () => {
                        setChatHoodOpen(false);
                        setChatOpen(false);
                        switchView('workflows', { updateHash: true, itemId: id });
                    }
                }
            }, [
                el('i', { className: 'fas fa-project-diagram', attrs: { 'aria-hidden': 'true' } }),
                el('span', { text: id === highlightId ? `Workflow ${id}` : 'Synchronisation du Hub' })
            ])),
            el('button', {
                className: 'hub-btn hub-btn-secondary',
                attrs: { type: 'button' },
                on: {
                    click: () => {
                        setChatHoodOpen(false);
                        switchView('docker', { updateHash: true, itemId: 'docker-compose-preview' });
                    }
                }
            }, [
                el('i', { className: 'fas fa-file-code', attrs: { 'aria-hidden': 'true' } }),
                el('span', { text: 'docker-compose' })
            ])
        ]));
    }

    /* =========================================================================
       8. CHATBOX COPILOTE DE VISITE
       ========================================================================= */

    function updateIAStatus(status) {
        state.iaStatus = status;
        const dot = document.getElementById('ia-status-dot');
        if (dot) {
            dot.classList.remove('status-ok', 'status-busy', 'status-off');
            if (status === 'ok') {
                dot.classList.add('status-ok');
                dot.title = isLocalPreviewHost() ? 'Aperçu local (CORS restreint à cv.orioris.com)' : 'IA Active';
            } else if (status === 'busy') {
                dot.classList.add('status-busy');
                dot.title = 'Connexion LiteLLM / Réflexion…';
            } else {
                dot.classList.add('status-off');
                dot.title = 'IA en Maintenance / Indisponible';
            }
        }
        if (state.chatHoodOpen) {
            renderChatHoodPanel();
        }
    }

    function isChatOpen() {
        const panel = document.getElementById('ai-panel');
        if (!panel) return false;
        return panel.classList.contains('is-open') || panel.style.display === 'flex';
    }

    function setChatOpen(open) {
        const panel = document.getElementById('ai-panel');
        const fab = document.getElementById('ia-toggle-btn');
        if (!panel) return;
        panel.classList.toggle('is-open', open);
        panel.style.display = open ? 'flex' : 'none';
        panel.setAttribute('aria-hidden', String(!open));
        document.body.classList.toggle('chat-open', open);

        if (fab) {
            fab.classList.toggle('is-chat-open', open);
            fab.setAttribute('aria-expanded', String(open));
            if (open) fab.blur();
        }

        if (open && !panel.dataset.openTracked) {
            panel.dataset.openTracked = 'true';
            trackEvent('chat_open');
        }
        if (open) {
            const input = document.getElementById('ai-input');
            if (input) input.focus();
        }
    }

    function toggleChat() {
        setChatOpen(!isChatOpen());
    }

    function toggleChatExpand() {
        const panel = document.getElementById('ai-panel');
        const btn = document.getElementById('ai-expand-btn');
        if (!panel) return;
        const expanded = panel.classList.toggle('expanded');
        if (btn) {
            btn.setAttribute('aria-expanded', String(expanded));
            btn.title = expanded ? 'Réduire la fenêtre' : 'Agrandir le tiroir';
        }
    }

    function renderChatSuggestions(view) {
        const container = document.getElementById('chat-suggestions');
        if (!container) return;
        clearEl(container);

        const suggestions = VIEW_CHAT_SUGGESTIONS[view] || VIEW_CHAT_SUGGESTIONS.cv;
        suggestions.forEach((item) => {
            container.appendChild(el('button', {
                className: 'chat-suggestion-chip',
                attrs: { type: 'button', title: item.prompt },
                text: item.label,
                on: {
                    click: () => askCopilot(item.prompt)
                }
            }));
        });
    }

    function appendUserMessage(text) {
        const chat = document.getElementById('chat-messages');
        if (!chat) return;
        const message = el('div', { className: 'chat-msg user', text });
        chat.appendChild(message);
        chat.scrollTop = chat.scrollHeight;
    }

    function appendBotMessage(markdown, linkKeys = []) {
        const chat = document.getElementById('chat-messages');
        if (!chat) return;

        const message = el('div', {
            className: 'chat-msg bot markdown-body'
        });

        message.appendChild(sanitizeMarkdownToFragment(markdown));

        const uniqueKeys = [...new Set(linkKeys)].filter((key) => ANSWER_LINKS[key]).slice(0, 4);
        if (uniqueKeys.length) {
            const links = el('div', { className: 'answer-links' });
            uniqueKeys.forEach((key) => {
                const config = ANSWER_LINKS[key];
                if (config.internal) {
                    const navBtn = el('button', {
                        className: 'answer-link answer-link-nav',
                        attrs: { type: 'button' },
                        on: {
                            click: () => {
                                if (config.hood) {
                                    setChatOpen(true);
                                    setChatHoodOpen(true);
                                    return;
                                }
                                switchView(config.view, {
                                    updateHash: true,
                                    itemId: config.itemId || null,
                                    scrollTop: !config.itemId
                                });
                            }
                        }
                    }, [
                        el('i', { className: 'fas fa-compass', attrs: { 'aria-hidden': 'true' } }),
                        el('span', { text: config.label })
                    ]);
                    links.appendChild(navBtn);
                } else {
                    const safeHref = safeExternalUrl(config.href);
                    if (safeHref) {
                        const anchor = el('a', {
                            className: 'answer-link',
                            attrs: { href: safeHref, target: '_blank', rel: 'noopener noreferrer' }
                        }, [
                            el('i', { className: 'fas fa-arrow-up-right-from-square', attrs: { 'aria-hidden': 'true' } }),
                            el('span', { text: config.label })
                        ]);
                        anchor.addEventListener('click', () => trackEvent(config.event, { target: key }));
                        links.appendChild(anchor);
                    }
                }
            });
            if (links.childNodes.length) {
                message.appendChild(links);
            }
        }

        chat.appendChild(message);
        chat.scrollTop = chat.scrollHeight;
    }

    function parseAgentOutput(rawValue) {
        const raw = typeof rawValue === 'string' ? rawValue : '';
        const linkKeys = [];
        const answer = raw.replace(LINK_TOKEN_PATTERN, (_, key) => {
            linkKeys.push(key.toLowerCase());
            return '';
        }).trim();
        return {
            answer: answer || 'Je ne dispose pas encore d’une réponse exploitable.',
            linkKeys
        };
    }

    async function askBot(explicitQuestion = null) {
        const input = document.getElementById('ai-input');
        const sendBtn = document.getElementById('ai-send-btn');
        const rawText = explicitQuestion !== null ? String(explicitQuestion) : (input ? input.value : '');
        const text = rawText.trim().slice(0, 200);

        if (text.length < 2 || state.isSendingChat) return;

        state.isSendingChat = true;
        if (sendBtn) sendBtn.disabled = true;
        updateIAStatus('busy');

        appendUserMessage(text);
        trackEvent('question', { questionLength: text.length });

        if (input && explicitQuestion === null) {
            input.value = '';
        } else if (input) {
            input.value = '';
        }

        try {
            const response = await fetch(CHAT_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: text,
                    sessionId: cvSessionId,
                    source: cvCampaign.source,
                    company: cvCampaign.company,
                    activeView: state.activeView
                }),
                credentials: 'omit'
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }
            const parsed = parseAgentOutput(data.output || data.text || 'Message reçu par le système.');
            appendBotMessage(parsed.answer, parsed.linkKeys);
            updateIAStatus('ok');
        } catch (err) {
            console.error('Erreur Assistant ORIORIS :', err);
            if (isLocalPreviewHost()) {
                appendBotMessage(
                    'En aperçu local, le navigateur bloque l’appel vers `n8n.orioris.com` (politique **CORS** : le webhook public n’autorise que `https://cv.orioris.com`). Utilisez le bouton engrenage **Sous le capot** ci-dessus pour inspecter le fonctionnement du pipeline IA.'
                );
            } else {
                appendBotMessage('Le service de réponse est momentanément indisponible. Vous pouvez réessayer dans quelques instants.');
            }
            updateIAStatus('off');
        } finally {
            state.isSendingChat = false;
            if (sendBtn) sendBtn.disabled = false;
        }
    }

    function askCopilot(question) {
        setChatOpen(true);
        const input = document.getElementById('ai-input');
        const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 200) : '';
        if (!cleanQuestion) return;
        if (input) input.value = cleanQuestion;
        askBot(cleanQuestion);
    }

    function initChat() {
        const toggleBtn = document.getElementById('ia-toggle-btn');
        if (toggleBtn && !toggleBtn.hasAttribute('onclick')) {
            toggleBtn.addEventListener('click', toggleChat);
        }

        const closeBtn = document.getElementById('ai-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => setChatOpen(false));
        }

        const expandBtn = document.getElementById('ai-expand-btn');
        if (expandBtn) {
            expandBtn.addEventListener('click', toggleChatExpand);
        }

        const hoodBtn = document.getElementById('ai-hood-btn');
        if (hoodBtn) {
            hoodBtn.addEventListener('click', () => setChatHoodOpen(!state.chatHoodOpen));
        }

        const sendBtn = document.getElementById('ai-send-btn');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => askBot());
        }

        const input = document.getElementById('ai-input');
        if (input) {
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    askBot();
                }
            });
        }

        updateIAStatus('ok');
        renderChatSuggestions(state.activeView);
    }

    /* =========================================================================
       9. PRINT CV A4 & PRINT ANNEX BADGES + QR
       ========================================================================= */

    function buildCanonicalHubUrl() {
        const url = new URL('https://cv.orioris.com/');
        if (cvCampaign.source) url.searchParams.set('source', cvCampaign.source);
        if (cvCampaign.company) url.searchParams.set('company', cvCampaign.company);
        return url.toString();
    }

    function cleanupPrintModes() {
        document.body.classList.remove('print-mode-cv', 'print-mode-annex');
    }

    function printCV() {
        cleanupPrintModes();
        document.body.classList.add('print-mode-cv');
        window.addEventListener('afterprint', cleanupPrintModes, { once: true });
        window.print();
    }

    function printAnnex() {
        if (state.data.badges) {
            renderPdfAnnexBadges(state.data.badges);
        } else {
            const summaryRoot = document.getElementById('annex-badges-summary');
            if (summaryRoot) {
                clearEl(summaryRoot);
                summaryRoot.appendChild(el('p', {
                    className: 'annex-item-more',
                    text: 'Les badges nécessitent un chargement HTTP (ex. cv.orioris.com ou serveur local) pour être synthétisés dans l’annexe.'
                }));
            }
        }

        const canonicalUrl = buildCanonicalHubUrl();
        const qrContainer = document.getElementById('annex-qr-container');
        const urlLabel = document.getElementById('annex-url-label');

        if (urlLabel) {
            urlLabel.textContent = canonicalUrl;
        }

        if (qrContainer) {
            clearEl(qrContainer);
            if (window.OriorisQR && typeof window.OriorisQR.renderSvg === 'function') {
                const svgMarkup = window.OriorisQR.renderSvg(canonicalUrl, 148);
                const svgNode = parseSvgFragment(svgMarkup);
                if (svgNode) {
                    qrContainer.appendChild(svgNode);
                } else {
                    qrContainer.textContent = canonicalUrl;
                }
            } else {
                qrContainer.textContent = canonicalUrl;
            }
        }

        cleanupPrintModes();
        document.body.classList.add('print-mode-annex');
        window.addEventListener('afterprint', cleanupPrintModes, { once: true });
        window.print();
    }

    function initPwa() {
        if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
            const hadController = Boolean(navigator.serviceWorker.controller);
            let refreshing = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (hadController && !refreshing) {
                    refreshing = true;
                    window.location.reload();
                }
            });
            navigator.serviceWorker.register('./sw.js?v=20261219j', { scope: './' })
                .then((reg) => reg.update().catch(() => {}))
                .catch((err) => {
                    console.warn('Service Worker non enregistré :', err);
                });
        }

        const installBtn = document.getElementById('btn-install-pwa');
        if (!installBtn) return;

        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        if (isStandalone) {
            installBtn.hidden = true;
            return;
        }

        let deferredPrompt = null;

        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            deferredPrompt = event;
            installBtn.hidden = false;
        });

        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;
            installBtn.disabled = true;
            try {
                deferredPrompt.prompt();
                await deferredPrompt.userChoice;
            } finally {
                deferredPrompt = null;
                installBtn.disabled = false;
                installBtn.hidden = true;
            }
        });

        window.addEventListener('appinstalled', () => {
            deferredPrompt = null;
            installBtn.hidden = true;
        });
    }

    /* =========================================================================
       10. PUBLIC EXPORTS & BOOTSTRAP
       ========================================================================= */

    window.printCV = printCV;
    window.printAnnex = printAnnex;
    window.askCopilot = askCopilot;
    window.setTheme = setCvTheme;
    window.toggleEdit = toggleEdit;
    window.toggleChat = toggleChat;
    window.askBot = () => askBot();
    window.loadPhoto = loadPhoto;

    document.addEventListener('DOMContentLoaded', () => {
        setColorMode(getStoredColorMode(), false);
        initCvControls();
        setupDelegatedEvents();
        initNavigation();
        initChat();
        initPwa();
        loadAllHubData();
        trackEvent('page_view', { target: state.activeView });
    });
})();
