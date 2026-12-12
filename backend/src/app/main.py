"""FastAPI application. Runs on Cloudflare Python Workers (see src/entry.py) or uvicorn locally."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .errors import DomainError
from .routers import community, learning, me

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Local development only: inside a Worker the D1 binding is used instead (deps.get_db).
    if os.environ.get("LINGO_LOCAL_DB") or not _in_worker():
        from .db import create_local_database

        root = Path(__file__).resolve().parents[2]
        path = os.environ.get("LINGO_LOCAL_DB", str(root / "local.db"))
        app.state.local_db = create_local_database(path, root / "migrations")
    yield


def _in_worker() -> bool:
    try:
        import js  # type: ignore[import-not-found]  # noqa: F401

        return True
    except ImportError:
        return False


def create_app(use_lifespan: bool = True) -> FastAPI:
    app = FastAPI(
        title="Duolingo clone API",
        version="1.0.0",
        description="Backend for the Duolingo-style language-learning app (lesson loop + gamification).",
        lifespan=lifespan if use_lifespan else None,
        docs_url=f"{API_PREFIX}/docs",
        openapi_url=f"{API_PREFIX}/openapi.json",
    )

    @app.exception_handler(DomainError)
    async def domain_error(_: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(status_code=exc.status, content={"error": {"code": exc.code, "message": exc.message}})

    @app.get(f"{API_PREFIX}/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    for r in (me.router, learning.router, community.router):
        app.include_router(r, prefix=API_PREFIX)
    return app


app = create_app(use_lifespan=not _in_worker())
