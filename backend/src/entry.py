"""Cloudflare Worker entrypoint.

`/api/*` requests are routed to the Worker first (wrangler.jsonc `run_worker_first`)
and handled by FastAPI; everything else is served from the static Next.js export.
"""

from workers import asgi  # type: ignore[import-not-found]

from app.main import app

Default = asgi.entrypoint(app)
