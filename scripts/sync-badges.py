#!/usr/bin/env python3
"""Synchronise les badges en local (Credly public + exports Open Badge 3.0 dans assets/badges/)."""

from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
BADGES_JSON_PATH = ROOT / "data" / "badges.json"
ASSETS_BADGES_DIR = ROOT / "assets" / "badges"
CREDLY_URL = "https://www.credly.com/users/patrice-vayne/badges.json"
USER_AGENT = "orioris-cv-badge-sync/1.0"
IMAGE_EXTENSIONS = (".png", ".webp", ".jpg", ".jpeg")

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
CREDLY_ID_RE = re.compile(r"credly\.com/badges/([0-9a-f-]{8,})", re.IGNORECASE)
ACCREDIBLE_ID_RE = re.compile(r"(?:badges\.n8n\.io|credential\.net)/([0-9a-f-]{8,})", re.IGNORECASE)


def read_json(path: Path) -> dict | list:
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write_json(path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def normalize_text(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", " ", (value or "").lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")
    return slug[:64] or "badge"


def sanitize_public_json(node: object) -> object:
    """Supprime toute adresse e-mail ou champ d'identité privée d'un JSON Open Badge avant publication."""
    if isinstance(node, dict):
        cleaned: dict[str, object] = {}
        for key, value in node.items():
            lower_key = key.lower()
            if lower_key in {"email", "identityhash", "salt", "hashed"}:
                continue
            if lower_key == "identity" and isinstance(value, str) and ("@" in value or value.startswith("sha256$")):
                continue
            cleaned[key] = sanitize_public_json(value)
        return cleaned
    if isinstance(node, list):
        return [sanitize_public_json(item) for item in node]
    if isinstance(node, str) and EMAIL_RE.search(node):
        return EMAIL_RE.sub("[masqué]", node)
    return node


def infer_domain(title: str, skills: list[str], platform: str) -> str:
    haystack = f"{title} {' '.join(skills)} {platform}".lower()
    if any(k in haystack for k in ("adk", "agent", "multi-agent", "mcp")):
        return "Agents IA & MCP"
    if any(k in haystack for k in ("n8n", "workflow", "automation")):
        return "Automatisation & Workflows"
    if any(k in haystack for k in ("gemini", "vertex", "generative", "openai", "llm")):
        return "IA Générative"
    return "Cloud & Productivité"


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_binary(url: str, target: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = resp.read()
    if not data:
        raise ValueError(f"Fichier vide reçu depuis {url}")
    target.write_bytes(data)


def find_matching_item(items: list[dict], proof_url: str, title: str) -> dict | None:
    credly_match = CREDLY_ID_RE.search(proof_url or "")
    accredible_match = ACCREDIBLE_ID_RE.search(proof_url or "")
    norm_title = normalize_text(title)

    for item in items:
        item_url = str(item.get("proofUrl") or "")
        if credly_match:
            item_credly = CREDLY_ID_RE.search(item_url)
            if item_credly and item_credly.group(1).lower() == credly_match.group(1).lower():
                return item
        if accredible_match:
            item_acc = ACCREDIBLE_ID_RE.search(item_url)
            if item_acc and item_acc.group(1).lower() == accredible_match.group(1).lower():
                return item
        if norm_title and normalize_text(str(item.get("title") or "")) == norm_title:
            return item
    return None


def sync_credly(badges_data: dict, force: bool) -> dict[str, int]:
    stats = {"credly_fetched": 0, "images_downloaded": 0, "items_added": 0, "items_updated": 0}
    payload = fetch_json(CREDLY_URL)
    raw_entries = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(raw_entries, list):
        raise ValueError("Structure inattendue du flux Credly badges.json (champ 'data' absent).")

    items: list[dict] = badges_data.setdefault("items", [])

    for entry in raw_entries:
        if not isinstance(entry, dict):
            continue
        badge_uuid = str(entry.get("id") or "").strip()
        tpl = entry.get("badge_template") or {}
        title = str(tpl.get("name") or "").strip()
        if not badge_uuid or not title:
            continue

        type_category = str(tpl.get("type_category") or "").strip()
        if "completion" in title.lower() or "completion" in type_category.lower():
            continue

        stats["credly_fetched"] += 1
        badge_url = f"https://www.credly.com/badges/{badge_uuid}"
        issued_date = str(entry.get("issued_at_date") or "")[:10]
        image_url = str(entry.get("image_url") or tpl.get("image_url") or "").strip()
        description = str(tpl.get("description") or "").strip()
        raw_skills = tpl.get("skills") or []
        skills = [
            str(s.get("name") or s).strip()
            for s in raw_skills
            if isinstance(s, (dict, str)) and str(s.get("name") if isinstance(s, dict) else s).strip()
        ][:4]

        item = find_matching_item(items, badge_url, title)
        if item is None:
            new_id = f"google-{slugify(title)}"
            existing_ids = {str(x.get("id")) for x in items}
            if new_id in existing_ids:
                new_id = f"{new_id}-{badge_uuid[:6]}"
            item = {
                "id": new_id,
                "title": title,
                "platform": "Google Skills",
                "domain": infer_domain(title, skills, "Google Skills"),
                "family": "Badge",
                "date": issued_date or date.today().isoformat(),
                "highlight": False,
                "summary": description or f"Skill Badge Google Cloud : {title}.",
                "skills": skills or ["Google Cloud"],
                "proofUrl": badge_url,
                "aiPrompt": f"Quelles compétences couvre le Skill Badge {title} ?",
            }
            items.append(item)
            stats["items_added"] += 1

        item_id = str(item["id"])
        png_path = ASSETS_BADGES_DIR / f"{item_id}.png"
        json_path = ASSETS_BADGES_DIR / f"{item_id}.json"

        if image_url and (force or not png_path.exists()):
            download_binary(image_url, png_path)
            stats["images_downloaded"] += 1

        issuer_name = "Google Cloud"
        issuer = entry.get("issuer") or {}
        entities = issuer.get("entities") if isinstance(issuer, dict) else None
        if isinstance(entities, list) and entities:
            first_entity = entities[0].get("entity") if isinstance(entities[0], dict) else None
            if isinstance(first_entity, dict) and first_entity.get("name"):
                issuer_name = str(first_entity["name"])

        proof_record = {
            "schema": "orioris-local-badge-v1",
            "source": "credly-public-json",
            "id": badge_uuid,
            "badgeUrl": badge_url,
            "title": title,
            "issuer": issuer_name,
            "issuedAt": issued_date,
            "typeCategory": type_category or "Skill Badge",
            "description": description,
            "skills": skills,
            "imageUrl": image_url,
        }
        write_json(json_path, sanitize_public_json(proof_record))

        rel_img = f"assets/badges/{item_id}.png"
        rel_json = f"assets/badges/{item_id}.json"
        if png_path.exists() and item.get("badgeImage") != rel_img:
            item["badgeImage"] = rel_img
            stats["items_updated"] += 1
        if json_path.exists() and item.get("localBadgeJson") != rel_json:
            item["localBadgeJson"] = rel_json
            stats["items_updated"] += 1

    return stats


def extract_open_badge_meta(doc: dict) -> tuple[str, str, str, list[str], str]:
    """Extrait (title, proof_url, issued_date, skills, summary) d'un JSON Open Badge 2/3."""
    subject = doc.get("credentialSubject") if isinstance(doc.get("credentialSubject"), dict) else {}
    achievement = subject.get("achievement") if isinstance(subject.get("achievement"), dict) else {}
    if not achievement and isinstance(doc.get("badge"), dict):
        achievement = doc["badge"]

    title = str(achievement.get("name") or doc.get("title") or "").strip()
    summary = str(achievement.get("description") or doc.get("description") or "").strip()
    proof_url = str(doc.get("badgeUrl") or doc.get("id") or subject.get("id") or "").strip()
    if not proof_url.startswith("http"):
        proof_url = ""
    issued_raw = str(doc.get("validFrom") or doc.get("issuanceDate") or doc.get("issuedAt") or doc.get("issuedOn") or "")
    issued_date = issued_raw[:10] if len(issued_raw) >= 10 else ""
    tags = achievement.get("tag") or doc.get("skills") or []
    skills = [str(t).strip() for t in tags if isinstance(t, str) and t.strip()][:5]
    return title, proof_url, issued_date, skills, summary


SAFE_FILENAME_RE = re.compile(r"^[a-zA-Z0-9_.-]+$")


def list_real_files(directory: Path) -> dict[str, Path]:
    """Indexe les vrais noms de fichiers sur disque (clé en minuscules) pour éviter les écarts de casse Windows vs GitHub Pages."""
    mapping: dict[str, Path] = {}
    for entry in sorted(directory.iterdir()):
        if entry.is_file():
            mapping[entry.name.lower()] = entry
    return mapping


def scan_local_badges(badges_data: dict) -> dict[str, int]:
    stats = {"local_images_linked": 0, "local_jsons_linked": 0, "open_badges_imported": 0}
    items: list[dict] = badges_data.setdefault("items", [])
    by_id = {str(item.get("id")): item for item in items if item.get("id")}
    by_id_lower = {k.lower(): v for k, v in by_id.items()}
    real_files = list_real_files(ASSETS_BADGES_DIR)

    # 1. Nettoyer et indexer tous les fichiers JSON présents dans assets/badges/
    for json_file in sorted(ASSETS_BADGES_DIR.glob("*.json")):
        if not SAFE_FILENAME_RE.match(json_file.name):
            print(
                f"Ignoré (espaces ou caractères spéciaux non supportés par le front) : {json_file.name} "
                f"-> renommez-le en kebab-case (ex. {slugify(json_file.stem)}.json).",
                file=sys.stderr,
            )
            continue

        raw = read_json(json_file)
        if not isinstance(raw, dict):
            continue
        sanitized = sanitize_public_json(raw)
        if sanitized != raw:
            write_json(json_file, sanitized)

        real_json_name = real_files.get(json_file.name.lower(), json_file).name
        stem = Path(real_json_name).stem
        matched_by_stem = by_id.get(stem) or by_id_lower.get(stem.lower())
        if matched_by_stem is not None:
            rel_json = f"assets/badges/{real_json_name}"
            if matched_by_stem.get("localBadgeJson") != rel_json:
                matched_by_stem["localBadgeJson"] = rel_json
                stats["local_jsons_linked"] += 1
            continue

        # Fichier JSON Open Badge déposé avec un autre nom (sans espaces)
        title, proof_url, issued_date, skills, summary = extract_open_badge_meta(sanitized)
        if not title:
            continue
        if "completion" in title.lower():
            continue

        matched = find_matching_item(items, proof_url, title)
        if matched is not None:
            rel_json = f"assets/badges/{real_json_name}"
            existing_json = str(matched.get("localBadgeJson") or "")
            if not existing_json or not (ROOT / existing_json).exists():
                matched["localBadgeJson"] = rel_json
                stats["local_jsons_linked"] += 1
            # Rapproche une image de même préfixe si présente
            for ext in IMAGE_EXTENSIONS:
                real_img = real_files.get(f"{stem}{ext}".lower())
                if real_img is not None and SAFE_FILENAME_RE.match(real_img.name):
                    rel_img = f"assets/badges/{real_img.name}"
                    if matched.get("badgeImage") != rel_img:
                        matched["badgeImage"] = rel_img
                        stats["local_images_linked"] += 1
                    break
        else:
            platform = "n8n Academy" if "n8n" in f"{title} {proof_url}".lower() else (
                "OpenAI Academy" if "oaiacademy" in proof_url.lower() or "openai" in title.lower() else "Google Skills"
            )
            new_id = slugify(stem)
            if new_id in by_id:
                new_id = f"{new_id}-local"
            new_item = {
                "id": new_id,
                "title": title,
                "platform": platform,
                "domain": infer_domain(title, skills, platform),
                "family": "Parcours certifiant" if "pathway" in title.lower() else "Badge",
                "date": issued_date or date.today().isoformat(),
                "highlight": False,
                "summary": summary or f"Formation en ligne ({title}).",
                "skills": skills or [platform],
                "proofUrl": proof_url or None,
                "localBadgeJson": f"assets/badges/{real_json_name}",
                "aiPrompt": f"Que couvre la formation {title} ?",
            }
            for ext in IMAGE_EXTENSIONS:
                real_img = real_files.get(f"{stem}{ext}".lower())
                if real_img is not None and SAFE_FILENAME_RE.match(real_img.name):
                    new_item["badgeImage"] = f"assets/badges/{real_img.name}"
                    stats["local_images_linked"] += 1
                    break
            items.append(new_item)
            by_id[new_id] = new_item
            by_id_lower[new_id.lower()] = new_item
            stats["open_badges_imported"] += 1

    # 2. Lier toute image <id>.png / .webp / .jpg présente dans assets/badges/ (en conservant la vraie casse disque)
    for item in items:
        item_id = str(item.get("id") or "").strip()
        if not item_id:
            continue
        for ext in IMAGE_EXTENSIONS:
            real_img = real_files.get(f"{item_id}{ext}".lower())
            if real_img is not None and SAFE_FILENAME_RE.match(real_img.name):
                rel_img = f"assets/badges/{real_img.name}"
                if item.get("badgeImage") != rel_img:
                    item["badgeImage"] = rel_img
                    stats["local_images_linked"] += 1
                break

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Synchronise les badges locaux du hub cv.orioris.com")
    parser.add_argument("--local-only", action="store_true", help="Analyse uniquement assets/badges/ sans appel réseau")
    parser.add_argument("--force", action="store_true", help="Re-télécharge les images Credly déjà présentes")
    args = parser.parse_args()

    ASSETS_BADGES_DIR.mkdir(parents=True, exist_ok=True)
    badges_data = read_json(BADGES_JSON_PATH)
    before_dump = json.dumps(badges_data, sort_keys=True, ensure_ascii=False)

    if not args.local_only:
        try:
            credly_stats = sync_credly(badges_data, force=args.force)
            print(
                f"Credly: {credly_stats['credly_fetched']} badge(s) lus, "
                f"{credly_stats['images_downloaded']} image(s) téléchargée(s), "
                f"{credly_stats['items_added']} ajouté(s)."
            )
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            print(f"Avertissement Credly ({exc}) — poursuite en mode local uniquement.", file=sys.stderr)

    local_stats = scan_local_badges(badges_data)
    print(
        f"Local : {local_stats['local_images_linked']} image(s) liée(s), "
        f"{local_stats['local_jsons_linked']} JSON lié(s), "
        f"{local_stats['open_badges_imported']} badge(s) Open Badge importé(s)."
    )

    after_dump = json.dumps(badges_data, sort_keys=True, ensure_ascii=False)
    if after_dump != before_dump:
        badges_data["updatedAt"] = date.today().isoformat()
        write_json(BADGES_JSON_PATH, badges_data)
        print(f"data/badges.json mis à jour (updatedAt = {badges_data['updatedAt']}).")
    else:
        print("data/badges.json déjà à jour.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
