"""Loading the current learner with time-based rules (hearts regen, streak) applied."""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from content.social import DEMO_LEARNER

from .. import clock
from ..db import Database, Row, Statement
from ..errors import NotFound
from ..repositories import content as content_repo
from ..repositories import progress as progress_repo
from ..repositories import users as users_repo
from . import hearts as hearts_svc
from . import rewards
from . import streak as streak_svc

DEFAULT_SETTINGS = {"sound_effects": True, "dark_mode": False, "motivational_messages": True}


@dataclass
class Learner:
    row: Row
    now: datetime
    hearts: hearts_svc.HeartState
    streak: streak_svc.StreakState

    @property
    def id(self) -> int:
        return int(self.row["id"])

    @property
    def today(self) -> date:
        return self.now.date()

    @property
    def now_iso(self) -> str:
        return clock.iso(self.now)

    @property
    def active_course_id(self) -> int:
        return int(self.row["active_course_id"] or 1)

    @property
    def settings(self) -> dict[str, Any]:
        return {**DEFAULT_SETTINGS, **json.loads(self.row["settings_json"] or "{}")}

    def hearts_fields(self, state: hearts_svc.HeartState) -> dict[str, Any]:
        return {"hearts": state.hearts, "hearts_updated_at": clock.iso(state.updated_at) if state.updated_at else None}

    def streak_fields(self, state: streak_svc.StreakState) -> dict[str, Any]:
        return {
            "streak_count": state.count,
            "longest_streak": state.longest,
            "streak_last_date": state.last_date.isoformat() if state.last_date else None,
            "streak_freezes": state.freezes,
        }


def _streak_from_row(row: Row) -> streak_svc.StreakState:
    last = row["streak_last_date"]
    return streak_svc.StreakState(
        int(row["streak_count"]), int(row["longest_streak"]), clock.parse_day(last) if last else None,
        int(row["streak_freezes"]),
    )


async def load(db: Database, user_id: int, real_now: datetime | None = None) -> Learner:
    row = await users_repo.get(db, user_id)
    if row is None:
        if user_id != DEMO_LEARNER["id"]:
            raise NotFound("user_not_found", "User not found")
        await create_demo_learner(db, real_now)
        row = await users_repo.get(db, user_id)
        assert row is not None
    now = clock.user_now(int(row["day_offset"]), real_now)
    hearts = hearts_svc.current(int(row["hearts"]), clock.parse_iso(row["hearts_updated_at"]), now)
    streak, _ = streak_svc.reconcile(_streak_from_row(row), now.date())
    learner = Learner(row, now, hearts, streak)

    # Persist lazily-computed changes so every reader sees the same state.
    changes: dict[str, Any] = {}
    if hearts.hearts != row["hearts"] or learner.hearts_fields(hearts)["hearts_updated_at"] != row["hearts_updated_at"]:
        changes.update(learner.hearts_fields(hearts))
    if streak != _streak_from_row(row):
        changes.update(learner.streak_fields(streak))
    if changes:
        await users_repo.update(db, user_id, **changes)
        row.update(changes)
    return learner


async def create_demo_learner(db: Database, real_now: datetime | None = None) -> None:
    """Create the default logged-in learner with some progress, relative to today."""
    d = DEMO_LEARNER
    now = real_now or clock.utcnow()
    today = now.date()
    now_iso = clock.iso(now)
    history: list[int] = d["xp_history"]
    xp_total = sum(history)
    stmts: list[Statement] = [(
        """INSERT INTO users (id, username, display_name, avatar_color, is_bot, created_at, active_course_id,
             xp_total, gems, hearts, hearts_updated_at, streak_count, longest_streak, streak_last_date,
             streak_freezes, daily_goal_xp, day_offset, settings_json)
           VALUES (?, ?, ?, ?, 0, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '{}')""",
        (d["id"], d["username"], d["display_name"], d["avatar_color"],
         clock.iso(now - timedelta(days=40)), xp_total, d["gems"], d["hearts"],
         clock.iso(now - timedelta(minutes=12)), d["streak_count"], d["longest_streak"],
         (today - timedelta(days=1)).isoformat(), d["streak_freezes"], d["daily_goal_xp"]),
    )]
    stmts.append(users_repo.enroll_stmt(d["id"], 1, clock.iso(now - timedelta(days=40))))
    stmts.append(users_repo.enroll_stmt(d["id"], 2, clock.iso(now - timedelta(days=2))))
    stmts.append(users_repo.add_course_xp_stmt(d["id"], 1, xp_total))
    for back, amount in enumerate(reversed(history), start=1):
        day = (today - timedelta(days=back)).isoformat()
        stmts.append(progress_repo.xp_event_stmt(d["id"], 1, amount, "lesson", day, now_iso))
    unit1 = [s for s in await content_repo.skills_for_course(db, 1) if s["unit_position"] == 1]
    by_pos = {s["position"]: s for s in unit1}
    for pos, done in d["french_progress"].items():
        sk = by_pos[pos]
        full = done >= max(1, sk["lesson_count"])
        stmts.append(progress_repo.upsert_skill_stmt(
            d["id"], sk["id"], done, rewards.crowns_for(done, sk["lesson_count"]), now_iso if full else None))
    await db.batch(stmts)
    learner = await load(db, d["id"], real_now)
    from .achievements import evaluate  # local import: achievements depends on this module

    await db.batch((await evaluate(db, learner))[1])


def view(learner: Learner, today_xp: int, course: Row | None, enrolled: list[dict[str, Any]]) -> dict[str, Any]:
    r = learner.row
    h = learner.hearts
    return {
        "id": learner.id,
        "username": r["username"],
        "display_name": r["display_name"],
        "avatar_color": r["avatar_color"],
        "created_at": r["created_at"],
        "gems": int(r["gems"]),
        "xp_total": int(r["xp_total"]),
        "hearts": {
            "count": h.hearts,
            "max": hearts_svc.MAX_HEARTS,
            "next_heart_at": clock.iso(h.next_heart_at) if h.next_heart_at else None,
            "regen_minutes": hearts_svc.REGEN_MINUTES,
            "refill_cost": hearts_svc.REFILL_GEM_COST,
        },
        "streak": {
            "count": learner.streak.count,
            "longest": learner.streak.longest,
            "freezes": learner.streak.freezes,
            "active_today": streak_svc.is_active_today(learner.streak, learner.today),
        },
        "daily_goal": {"goal": int(r["daily_goal_xp"]), "today_xp": today_xp},
        "active_course": course_view(course) if course else None,
        "courses": enrolled,
        "settings": learner.settings,
        "today": learner.today.isoformat(),
        "now": learner.now_iso,
        "day_offset": int(r["day_offset"]),
    }


def course_view(course: Row) -> dict[str, Any]:
    return {
        "id": course["id"],
        "code": course["code"],
        "title": course["title"],
        "flag": course["flag"],
        "learning_lang": course["learning_lang"],
        "from_lang": course["from_lang"],
    }
