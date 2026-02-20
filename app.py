import os
import sqlite3
from datetime import datetime, timezone
from typing import Any

from flask import (
    Flask,
    abort,
    flash,
    g,
    jsonify,
    redirect,
    render_template,
    request,
    url_for,
)


CONTENT_TYPES = ("proof_point", "battle_card", "customer_story", "playbook", "objection_handling")
CONTENT_STATUSES = ("draft", "published", "archived")

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS content (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content_type TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    persona TEXT NOT NULL DEFAULT '',
    competitor TEXT NOT NULL DEFAULT '',
    sales_stage TEXT NOT NULL DEFAULT '',
    owner TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (content_type IN ('proof_point', 'battle_card', 'customer_story', 'playbook', 'objection_handling')),
    CHECK (status IN ('draft', 'published', 'archived'))
);
"""


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__)
    default_db = os.path.join(app.instance_path, "sales_content.db")
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY", "dev-secret-key"),
        DATABASE=os.environ.get("SALES_CMS_DB", default_db),
    )

    if test_config:
        app.config.update(test_config)

    os.makedirs(os.path.dirname(app.config["DATABASE"]), exist_ok=True)

    @app.teardown_appcontext
    def close_db(_: BaseException | None) -> None:
        db = g.pop("db", None)
        if db is not None:
            db.close()

    @app.route("/")
    def home():
        return redirect(url_for("list_content"))

    @app.route("/content")
    def list_content():
        filters = {
            "q": request.args.get("q", "").strip(),
            "content_type": request.args.get("content_type", "").strip(),
            "status": request.args.get("status", "").strip(),
            "tag": request.args.get("tag", "").strip(),
        }
        items = query_content(filters)
        all_tags = get_distinct_tags()
        return render_template(
            "index.html",
            items=items,
            filters=filters,
            all_tags=all_tags,
            content_types=CONTENT_TYPES,
            content_statuses=CONTENT_STATUSES,
        )

    @app.route("/content/new")
    def new_content_form():
        return render_template(
            "content_form.html",
            page_title="Create Sales Content",
            submit_label="Create",
            item=empty_item(),
            content_types=CONTENT_TYPES,
            content_statuses=CONTENT_STATUSES,
            action_url=url_for("create_content"),
        )

    @app.post("/content")
    def create_content():
        payload = form_payload(request.form)
        validate_payload(payload)
        now = utc_now()
        db = get_db()
        db.execute(
            """
            INSERT INTO content (
                content_type, title, summary, body, persona, competitor,
                sales_stage, owner, source_url, tags, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["content_type"],
                payload["title"],
                payload["summary"],
                payload["body"],
                payload["persona"],
                payload["competitor"],
                payload["sales_stage"],
                payload["owner"],
                payload["source_url"],
                payload["tags"],
                payload["status"],
                now,
                now,
            ),
        )
        db.commit()
        flash("Content created.", "success")
        return redirect(url_for("list_content"))

    @app.route("/content/<int:content_id>")
    def content_detail(content_id: int):
        row = get_content_or_404(content_id)
        item = row_to_item(row)
        return render_template("content_detail.html", item=item)

    @app.route("/content/<int:content_id>/edit")
    def edit_content_form(content_id: int):
        row = get_content_or_404(content_id)
        item = row_to_item(row, for_form=True)
        return render_template(
            "content_form.html",
            page_title=f"Edit: {item['title']}",
            submit_label="Save changes",
            item=item,
            content_types=CONTENT_TYPES,
            content_statuses=CONTENT_STATUSES,
            action_url=url_for("update_content", content_id=content_id),
        )

    @app.post("/content/<int:content_id>/update")
    def update_content(content_id: int):
        get_content_or_404(content_id)
        payload = form_payload(request.form)
        validate_payload(payload)
        db = get_db()
        db.execute(
            """
            UPDATE content
            SET content_type = ?,
                title = ?,
                summary = ?,
                body = ?,
                persona = ?,
                competitor = ?,
                sales_stage = ?,
                owner = ?,
                source_url = ?,
                tags = ?,
                status = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (
                payload["content_type"],
                payload["title"],
                payload["summary"],
                payload["body"],
                payload["persona"],
                payload["competitor"],
                payload["sales_stage"],
                payload["owner"],
                payload["source_url"],
                payload["tags"],
                payload["status"],
                utc_now(),
                content_id,
            ),
        )
        db.commit()
        flash("Content updated.", "success")
        return redirect(url_for("content_detail", content_id=content_id))

    @app.post("/content/<int:content_id>/delete")
    def delete_content(content_id: int):
        get_content_or_404(content_id)
        db = get_db()
        db.execute("DELETE FROM content WHERE id = ?", (content_id,))
        db.commit()
        flash("Content deleted.", "success")
        return redirect(url_for("list_content"))

    @app.get("/api/content")
    def list_content_api():
        filters = {
            "q": request.args.get("q", "").strip(),
            "content_type": request.args.get("content_type", "").strip(),
            "status": request.args.get("status", "").strip(),
            "tag": request.args.get("tag", "").strip(),
        }
        return jsonify([row_to_item(row) for row in query_content(filters, as_rows=True)])

    @app.post("/api/content")
    def create_content_api():
        payload = json_payload(request.get_json(silent=True) or {})
        validate_payload(payload)
        now = utc_now()
        db = get_db()
        cur = db.execute(
            """
            INSERT INTO content (
                content_type, title, summary, body, persona, competitor,
                sales_stage, owner, source_url, tags, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["content_type"],
                payload["title"],
                payload["summary"],
                payload["body"],
                payload["persona"],
                payload["competitor"],
                payload["sales_stage"],
                payload["owner"],
                payload["source_url"],
                payload["tags"],
                payload["status"],
                now,
                now,
            ),
        )
        db.commit()
        row = get_content_or_404(cur.lastrowid)
        return jsonify(row_to_item(row)), 201

    @app.get("/api/content/<int:content_id>")
    def get_content_api(content_id: int):
        row = get_content_or_404(content_id)
        return jsonify(row_to_item(row))

    @app.put("/api/content/<int:content_id>")
    def update_content_api(content_id: int):
        current = row_to_item(get_content_or_404(content_id), for_form=True)
        payload = json_payload(request.get_json(silent=True) or {}, defaults=current)
        validate_payload(payload)
        db = get_db()
        db.execute(
            """
            UPDATE content
            SET content_type = ?,
                title = ?,
                summary = ?,
                body = ?,
                persona = ?,
                competitor = ?,
                sales_stage = ?,
                owner = ?,
                source_url = ?,
                tags = ?,
                status = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (
                payload["content_type"],
                payload["title"],
                payload["summary"],
                payload["body"],
                payload["persona"],
                payload["competitor"],
                payload["sales_stage"],
                payload["owner"],
                payload["source_url"],
                payload["tags"],
                payload["status"],
                utc_now(),
                content_id,
            ),
        )
        db.commit()
        return jsonify(row_to_item(get_content_or_404(content_id)))

    @app.delete("/api/content/<int:content_id>")
    def delete_content_api(content_id: int):
        get_content_or_404(content_id)
        db = get_db()
        db.execute("DELETE FROM content WHERE id = ?", (content_id,))
        db.commit()
        return jsonify({"deleted": True, "id": content_id})

    @app.cli.command("seed-demo")
    def seed_demo_command() -> None:
        seed_demo_content()
        print("Demo content loaded.")

    with app.app_context():
        init_db()

    return app


def get_db() -> sqlite3.Connection:
    if "db" not in g:
        g.db = sqlite3.connect(current_app().config["DATABASE"])
        g.db.row_factory = sqlite3.Row
    return g.db


def current_app() -> Flask:
    # Small helper to keep mypy and runtime usage clear.
    from flask import current_app as flask_current_app

    return flask_current_app


def init_db() -> None:
    db = get_db()
    db.executescript(SCHEMA_SQL)
    db.commit()


def seed_demo_content() -> None:
    db = get_db()
    now = utc_now()
    demo_rows = [
        (
            "proof_point",
            "Droplet autoscale reduced cloud spend by 18%",
            "A fintech customer lowered month-over-month infrastructure spend.",
            "Usage benchmark from Q3 pilot showed predictable scaling and lower overprovisioning.",
            "VP Engineering",
            "",
            "Evaluation",
            "RevOps Enablement",
            "https://www.digitalocean.com/",
            "cost-savings,fintech,cloud",
            "published",
            now,
            now,
        ),
        (
            "battle_card",
            "AWS migration objection handling card",
            "Quick talking points for teams evaluating AWS alternatives.",
            "Focus on developer experience, transparent pricing, and support responsiveness.",
            "Solutions Architect",
            "AWS",
            "Discovery",
            "RevOps Enablement",
            "",
            "competitive,objections,aws",
            "published",
            now,
            now,
        ),
    ]
    db.executemany(
        """
        INSERT INTO content (
            content_type, title, summary, body, persona, competitor,
            sales_stage, owner, source_url, tags, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        demo_rows,
    )
    db.commit()


def get_content_or_404(content_id: int) -> sqlite3.Row:
    row = get_db().execute("SELECT * FROM content WHERE id = ?", (content_id,)).fetchone()
    if row is None:
        abort(404, f"Content item {content_id} not found.")
    return row


def query_content(filters: dict[str, str], *, as_rows: bool = False) -> list[Any]:
    sql = "SELECT * FROM content"
    clauses: list[str] = []
    params: list[str] = []

    if filters.get("q"):
        clauses.append("(title LIKE ? OR summary LIKE ? OR body LIKE ?)")
        query = f"%{filters['q']}%"
        params.extend([query, query, query])
    if filters.get("content_type"):
        clauses.append("content_type = ?")
        params.append(filters["content_type"])
    if filters.get("status"):
        clauses.append("status = ?")
        params.append(filters["status"])
    if filters.get("tag"):
        clauses.append("(',' || tags || ',') LIKE ?")
        params.append(f"%,{filters['tag']} ,%".replace(" ", ""))

    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY updated_at DESC, id DESC"

    rows = get_db().execute(sql, params).fetchall()
    if as_rows:
        return rows
    return [row_to_item(row) for row in rows]


def get_distinct_tags() -> list[str]:
    rows = get_db().execute("SELECT tags FROM content WHERE tags != ''").fetchall()
    tag_set = set()
    for row in rows:
        for tag in split_tags(row["tags"]):
            tag_set.add(tag)
    return sorted(tag_set)


def row_to_item(row: sqlite3.Row, *, for_form: bool = False) -> dict[str, Any]:
    tags = split_tags(row["tags"])
    return {
        "id": row["id"],
        "content_type": row["content_type"],
        "title": row["title"],
        "summary": row["summary"],
        "body": row["body"],
        "persona": row["persona"],
        "competitor": row["competitor"],
        "sales_stage": row["sales_stage"],
        "owner": row["owner"],
        "source_url": row["source_url"],
        "tags": ",".join(tags) if for_form else tags,
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def split_tags(value: str) -> list[str]:
    parts = [p.strip().lower() for p in value.replace(";", ",").split(",")]
    unique: list[str] = []
    for part in parts:
        if part and part not in unique:
            unique.append(part)
    return unique


def clean_tags(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        joined = ",".join(str(v) for v in value)
        return ",".join(split_tags(joined))
    return ",".join(split_tags(str(value)))


def form_payload(data: Any) -> dict[str, str]:
    return {
        "content_type": (data.get("content_type") or "proof_point").strip(),
        "title": (data.get("title") or "").strip(),
        "summary": (data.get("summary") or "").strip(),
        "body": (data.get("body") or "").strip(),
        "persona": (data.get("persona") or "").strip(),
        "competitor": (data.get("competitor") or "").strip(),
        "sales_stage": (data.get("sales_stage") or "").strip(),
        "owner": (data.get("owner") or "").strip(),
        "source_url": (data.get("source_url") or "").strip(),
        "tags": clean_tags(data.get("tags")),
        "status": (data.get("status") or "draft").strip(),
    }


def json_payload(data: dict[str, Any], defaults: dict[str, Any] | None = None) -> dict[str, str]:
    defaults = defaults or empty_item()
    return {
        "content_type": str(data.get("content_type", defaults["content_type"])).strip(),
        "title": str(data.get("title", defaults["title"])).strip(),
        "summary": str(data.get("summary", defaults["summary"])).strip(),
        "body": str(data.get("body", defaults["body"])).strip(),
        "persona": str(data.get("persona", defaults["persona"])).strip(),
        "competitor": str(data.get("competitor", defaults["competitor"])).strip(),
        "sales_stage": str(data.get("sales_stage", defaults["sales_stage"])).strip(),
        "owner": str(data.get("owner", defaults["owner"])).strip(),
        "source_url": str(data.get("source_url", defaults["source_url"])).strip(),
        "tags": clean_tags(data.get("tags", defaults["tags"])),
        "status": str(data.get("status", defaults["status"])).strip(),
    }


def validate_payload(payload: dict[str, str]) -> None:
    if not payload["title"]:
        abort(400, "title is required")
    if payload["content_type"] not in CONTENT_TYPES:
        abort(400, f"content_type must be one of: {', '.join(CONTENT_TYPES)}")
    if payload["status"] not in CONTENT_STATUSES:
        abort(400, f"status must be one of: {', '.join(CONTENT_STATUSES)}")


def empty_item() -> dict[str, str]:
    return {
        "content_type": "proof_point",
        "title": "",
        "summary": "",
        "body": "",
        "persona": "",
        "competitor": "",
        "sales_stage": "",
        "owner": "",
        "source_url": "",
        "tags": "",
        "status": "draft",
    }


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


app = create_app()


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", "5000")))
