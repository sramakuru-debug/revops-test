# DigitalOcean RevOps Sales Content CMS

Lightweight CMS for the RevOps Enablement team to store and manage sales content (similar to Highspot-style internal libraries), including:

- Proof points
- Battle cards
- Customer stories
- Playbooks
- Objection handling docs

This MVP is intentionally simple: Flask + SQLite + server-rendered UI + JSON API.

## What it does

- Create, edit, view, and delete sales content items
- Filter by content type, status, and tags
- Search across title, summary, and body
- Track metadata: owner, persona, competitor, sales stage, source URL
- Access content programmatically through REST endpoints

## Tech stack

- Python 3.11+
- Flask
- SQLite
- Jinja templates + plain CSS

## Quick start

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open: `http://127.0.0.1:5000/content`

## Optional: seed demo content

```bash
flask --app app.py seed-demo
```

## API endpoints

- `GET /api/content` – list content (supports `q`, `content_type`, `status`, `tag`)
- `POST /api/content` – create content
- `GET /api/content/<id>` – fetch one item
- `PUT /api/content/<id>` – update item
- `DELETE /api/content/<id>` – delete item

### Example create payload

```json
{
  "content_type": "battle_card",
  "title": "Azure migration battle card",
  "summary": "Positioning for migration-sensitive prospects.",
  "body": "Use for discovery and evaluation calls.",
  "persona": "Director of Engineering",
  "competitor": "Azure",
  "sales_stage": "Discovery",
  "owner": "RevOps Enablement",
  "source_url": "https://www.digitalocean.com/",
  "tags": ["competitive", "migration", "azure"],
  "status": "published"
}
```

## Tests

```bash
python -m unittest discover -s tests
```

## Suggested next iterations

- Add SSO/auth (Google or Okta) and role-based permissions
- Add full-text search (SQLite FTS5 / Postgres)
- Add version history and approval workflow
- Add file uploads and preview support (PDF/PPT/Docs)
- Add analytics (most viewed, stale content, missing owners)
