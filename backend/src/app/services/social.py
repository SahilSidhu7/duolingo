"""Read models: learning path, leaderboard, profile, daily quests, shop."""

from __future__ import annotations

import json
from datetime import timedelta
from typing import Any

from .. import clock
from ..db import Database, Statement
from ..errors import DomainError, NotFound
from ..repositories import content as content_repo
from ..repositories import progress as progress_repo
from ..repositories import users as users_repo
from . import achievements as achievements_svc
from . import hearts as hearts_svc
from . import rewards
from .learner import Learner, course_view
from .lessons import course_path_states

LEAGUE = {"name": "Bronze League", "tier": "bronze"}
PROMOTE_TOP = 5
DEMOTE_BOTTOM = 3
STREAK_FREEZE_COST = 200
MAX_STREAK_FREEZES = 2


# ------------------------------------------------------------------- path
async def path(db: Database, learner: Learner) -> dict[str, Any]:
    course_id = learner.active_course_id
    course = await content_repo.course(db, course_id)
    if course is None:
        raise NotFound("course_not_found", "Course not found")
    units = await content_repo.units(db, course_id)
    skills, progress, states = await course_path_states(db, learner, course_id)
    by_unit: dict[int, list[dict[str, Any]]] = {u["id"]: [] for u in units}
    for s in skills:
        done = progress[s["id"]]["lessons_completed"] if s["id"] in progress else 0
        by_unit[s["unit_id"]].append({
            "id": s["id"], "position": s["position"], "title": s["title"], "icon": s["icon"], "kind": s["kind"],
            "lesson_count": s["lesson_count"], "lessons_completed": min(done, max(1, s["lesson_count"])),
            "crowns": rewards.crowns_for(done, s["lesson_count"]), "state": states[s["id"]],
        })
    return {
        "course": course_view(course),
        "units": [{"id": u["id"], "position": u["position"], "title": u["title"], "description": u["description"],
                   "color": u["color"], "skills": by_unit[u["id"]]} for u in units],
    }


# ------------------------------------------------------------ leaderboard
async def _simulate_bots(db: Database, start: str, end: str) -> None:
    """Seeded bots 'practice' every day: fill in any missing days of the current week."""
    have = await progress_repo.bot_days_with_xp(db, start, end)
    stmts: list[Statement] = []
    days = []
    d = clock.parse_day(start)
    while d.isoformat() <= end:
        days.append(d.isoformat())
        d += timedelta(days=1)
    for bot in await users_repo.bots(db):
        level = json.loads(bot["settings_json"] or "{}").get("level", 30)
        for day in days:
            if (bot["id"], day) in have:
                continue
            amount = rewards.bot_daily_xp(bot["username"], level, day)
            stmts.append(progress_repo.xp_event_stmt(bot["id"], None, amount, "bot", day, f"{day}T12:00:00Z"))
            stmts.append(("UPDATE users SET xp_total = xp_total + ? WHERE id = ?", (amount, bot["id"])))
    await db.batch(stmts)


async def leaderboard(db: Database, learner: Learner) -> dict[str, Any]:
    start = clock.week_start(learner.today)
    start_s, end_s = start.isoformat(), learner.today.isoformat()
    await _simulate_bots(db, start_s, end_s)
    rows = [r for r in await progress_repo.leaderboard(db, start_s, end_s) if r["is_bot"] or r["id"] == learner.id]
    total = len(rows)
    entries = []
    for rank, r in enumerate(rows, start=1):
        zone = "promotion" if rank <= PROMOTE_TOP else "demotion" if rank > total - DEMOTE_BOTTOM else "safe"
        entries.append({
            "rank": rank, "user_id": r["id"], "username": r["username"], "display_name": r["display_name"],
            "avatar_color": r["avatar_color"], "xp": int(r["xp"]), "is_me": r["id"] == learner.id, "zone": zone,
        })
    ends = clock.iso(clock.parse_iso(f"{(start + timedelta(days=7)).isoformat()}T00:00:00Z"))  # type: ignore[arg-type]
    return {"league": LEAGUE, "week_start": start_s, "ends_at": ends, "promote_top": PROMOTE_TOP,
            "demote_bottom": DEMOTE_BOTTOM, "entries": entries}


# ---------------------------------------------------------------- profile
async def profile(db: Database, viewer: Learner, username: str) -> dict[str, Any]:
    row = await users_repo.get_by_username(db, username)
    if row is None:
        raise NotFound("user_not_found", "User not found")
    is_me = row["id"] == viewer.id
    today = viewer.today
    start = today - timedelta(days=6)
    by_day = await progress_repo.xp_by_day(db, row["id"], start.isoformat(), today.isoformat())
    week = [{"date": (start + timedelta(days=i)).isoformat(),
             "xp": by_day.get((start + timedelta(days=i)).isoformat(), 0)} for i in range(7)]
    month_start = today - timedelta(days=34)
    courses = []
    for e in await users_repo.enrollments(db, row["id"]):
        c = await content_repo.course(db, e["course_id"])
        if c:
            courses.append({**course_view(c), "xp": int(e["xp"])})
    if is_me:
        achievements = await achievements_svc.list_for(db, viewer)
        streak = viewer.streak.count
    else:
        achievements = []
        streak = int(row["streak_count"])
    return {
        "username": row["username"],
        "display_name": row["display_name"],
        "avatar_color": row["avatar_color"],
        "joined": row["created_at"],
        "is_me": is_me,
        "is_bot": bool(row["is_bot"]),
        "stats": {
            "streak": streak,
            "longest_streak": int(row["longest_streak"]),
            "xp_total": int(row["xp_total"]),
            "league": LEAGUE["name"],
            "skills_completed": await progress_repo.completed_skill_count(db, row["id"]),
        },
        "courses": courses,
        "achievements": achievements,
        "week_xp": week,
        "active_days": await progress_repo.active_days(db, row["id"], month_start.isoformat(), today.isoformat()),
    }


# ----------------------------------------------------------------- quests
async def daily_quests(db: Database, learner: Learner) -> list[dict[str, Any]]:
    today_xp = await progress_repo.xp_on(db, learner.id, learner.today.isoformat())
    since = f"{learner.today.isoformat()}T00:00:00Z"
    done = await progress_repo.lessons_completed_on(db, learner.id, since)
    accurate = sum(1 for a in done if a["correct_count"] + a["mistake_count"] and
                   a["correct_count"] / (a["correct_count"] + a["mistake_count"]) >= 0.9)
    goal = int(learner.row["daily_goal_xp"])
    return [
        {"key": "xp", "title": f"Earn {goal} XP", "icon": "bolt", "progress": min(today_xp, goal), "goal": goal},
        {"key": "lessons", "title": "Complete 2 lessons", "icon": "book", "progress": min(len(done), 2), "goal": 2},
        {"key": "accuracy", "title": "Score 90% or higher in a lesson", "icon": "target",
         "progress": min(accurate, 1), "goal": 1},
    ]


# ------------------------------------------------------------------- shop
def shop_items(learner: Learner) -> list[dict[str, Any]]:
    return [
        {"key": "heart_refill", "title": "Refill hearts", "description": "Get full hearts so you can keep learning.",
         "cost": hearts_svc.REFILL_GEM_COST, "icon": "heart",
         "available": learner.hearts.hearts < hearts_svc.MAX_HEARTS},
        {"key": "streak_freeze", "title": "Streak Freeze",
         "description": "Keeps your streak in place for one full day of inactivity.",
         "cost": STREAK_FREEZE_COST, "icon": "freeze",
         "owned": learner.streak.freezes, "max": MAX_STREAK_FREEZES,
         "available": learner.streak.freezes < MAX_STREAK_FREEZES},
    ]


async def purchase(db: Database, learner: Learner, item: str) -> dict[str, Any]:
    gems = int(learner.row["gems"])
    if item == "heart_refill":
        if learner.hearts.hearts >= hearts_svc.MAX_HEARTS:
            raise DomainError("hearts_full", "Your hearts are already full")
        cost, fields = hearts_svc.REFILL_GEM_COST, learner.hearts_fields(hearts_svc.HeartState(hearts_svc.MAX_HEARTS, None, None))
    elif item == "streak_freeze":
        if learner.streak.freezes >= MAX_STREAK_FREEZES:
            raise DomainError("freeze_limit", f"You can own at most {MAX_STREAK_FREEZES} streak freezes")
        cost, fields = STREAK_FREEZE_COST, {"streak_freezes": learner.streak.freezes + 1}
    else:
        raise NotFound("item_not_found", "Unknown shop item")
    if gems < cost:
        raise DomainError("not_enough_gems", "You don't have enough gems")
    await users_repo.update(db, learner.id, gems=gems - cost, **fields)
    return {"item": item, "gems": gems - cost}
