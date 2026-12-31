# AGENTS.md — cv-b2b (Public Repository)

Public repository for the interactive resume `cv.orioris.com` (static site, mobile and A4 PDF print layouts, QR code, and public RAG chatbox).

## Before editing

- Read `README.md` and check Git status (`git status -sb`).
- Keep changes minimal and scoped to the requested task.

## Technical guardrails

- Preserve responsive mobile layout and A4 PDF print rendering.
- Preserve the QR code display and links.
- Preserve chatbox XSS safety (`DOMPurify` sanitization; never inject untrusted HTML directly).
- Never embed API keys or client-side secrets in frontend code.

## Public repository security

- This repository is **PUBLIC**. Never commit or mention local machine paths, private URLs, internal IPs, tokens, credentials, secrets, `.env` files, or non-public personal data in code, assets, documentation, or commit messages.

## Publication

- Do not deploy, publish, or push changes without explicit authorization.
