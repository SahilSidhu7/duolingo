"""Evaluate tiered achievements against the learner's current stats."""

from __future__ import annotations

from typing import Any

from ..db import Database, Statement
from ..repositories import content as content_repo
from ..repositories import progress as progress_repo
from ..repositories import users as users_repo
from .learner import Learner
from .rewards import AchievementDef, achievement_view


async def metrics(db: Database, learner: Learner) -> dict[str, int]:
    return {
        "streak": max(learner.streak.count, learner.streak.longest),
        "xp": int(learner.row["xp_total"]),
        "skills": await progress_repo.completed_skill_count(db, learner.id),
        "perfect": await progress_repo.perfect_lesson_count(db, learner.id),
        "courses": len(await users_repo.enrollments(db, learner.id)),
    }


async def evaluate(db: Database, learner: Learner,
                   overrides: dict[str, int] | None = None) -> tuple[list[dict[str, Any]], list[Statement]]:
    """Return (newly reached tiers, statements that record them).

    `overrides` lets the caller supply metrics it is about to write in the same batch
    (e.g. the XP total after the current lesson).
    """
    values = {**await metrics(db, learner), **(overrides or {})}
    owned = await progress_repo.user_achievements(db, learner.id)
    unlocked: list[dict[str, Any]] = []
    stmts: list[Statement] = []
    for row in await content_repo.achievements(db):
        defn = AchievementDef.from_row(row)
        tier = defn.tier_for(values.get(defn.metric, 0))
        previous = int(owned[defn.id]["tier"]) if defn.id in owned else 0
        if tier > previous:
            stmts.append(progress_repo.upsert_achievement_stmt(learner.id, defn.id, tier, learner.now_iso))
            view = achievement_view(defn, values.get(defn.metric, 0))
            view["reached_threshold"] = defn.tiers[tier - 1]
            unlocked.append(view)
    return unlocked, stmts


async def list_for(db: Database, learner: Learner) -> list[dict[str, Any]]:
    values = await metrics(db, learner)
    return [achievement_view(AchievementDef.from_row(r), values.get(r["metric"], 0))
            for r in await content_repo.achievements(db)]
