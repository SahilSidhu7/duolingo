"""FastAPI dependencies: database selection and the current learner."""

from __future__ import annotations

from fastapi import Depends, Request

from .db import D1Database, Database
from .services import learner as learner_svc

DEFAULT_LEARNER_ID = 1


def get_db(request: Request) -> Database:
    """D1 when running inside a Worker (binding `DB`), otherwise the local SQLite file."""
    env = request.scope.get("env")
    if env is not None and hasattr(env, "DB"):
        return D1Database(env.DB)
    return request.app.state.local_db


async def get_learner(db: Database = Depends(get_db)) -> learner_svc.Learner:
    """Authentication is out of scope: every request acts as the default learner.

    Swapping in real auth means resolving the user id from a session/JWT here.
    """
    return await learner_svc.load(db, DEFAULT_LEARNER_ID)
