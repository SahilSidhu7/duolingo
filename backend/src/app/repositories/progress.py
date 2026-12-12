"""SQL for learner progress: skills, attempts, answers, XP events, achievements."""

from __future__ import annotations

import json
from typing import Any

from ..db import Database, Row, Statement


# ------------------------------------------------------------------ skills
async def skill_progress(db: Database, user_id: int, course_id: int) -> dict[int, Row]:
    rows = await db.fetch_all(
        """SELECT p.* FROM user_skill_progress p
           JOIN skills s ON s.id = p.skill_id JOIN units u ON u.id = s.unit_id
           WHERE p.user_id = ? AND u.course_id = ?""",
        (user_id, course_id),
    )
    return {r["skill_id"]: r for r in rows}


async def one_skill_progress(db: Database, user_id: int, skill_id: int) -> Row | None:
    return await db.fetch_one(
        "SELECT * FROM user_skill_progress WHERE user_id = ? AND skill_id = ?", (user_id, skill_id)
    )


def upsert_skill_stmt(user_id: int, skill_id: int, lessons_completed: int, crowns: int,
                      completed_at: str | None) -> Statement:
    return (
        """INSERT INTO user_skill_progress (user_id, skill_id, lessons_completed, crowns, completed_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (user_id, skill_id) DO UPDATE SET
             lessons_completed = excluded.lessons_completed,
             crowns = excluded.crowns,
             completed_at = COALESCE(user_skill_progress.completed_at, excluded.completed_at)""",
        (user_id, skill_id, lessons_completed, crowns, completed_at),
    )


async def completed_skill_count(db: Database, user_id: int) -> int:
    row = await db.fetch_one(
        """SELECT COUNT(*) AS n FROM user_skill_progress p JOIN skills s ON s.id = p.skill_id
           WHERE p.user_id = ? AND s.kind != 'chest' AND p.lessons_completed >= s.lesson_count""",
        (user_id,),
    )
    return int(row["n"]) if row else 0


# ---------------------------------------------------------------- attempts
async def create_attempt(db: Database, user_id: int, lesson_id: int, mode: str, exercise_ids: list[int],
                         now_iso: str) -> int:
    res = await db.execute(
        """INSERT INTO lesson_attempts (user_id, lesson_id, mode, status, exercise_ids, started_at)
           VALUES (?, ?, ?, 'in_progress', ?, ?)""",
        (user_id, lesson_id, mode, json.dumps(exercise_ids), now_iso),
    )
    assert res.last_row_id is not None
    return int(res.last_row_id)


async def attempt(db: Database, attempt_id: int, user_id: int) -> Row | None:
    return await db.fetch_one("SELECT * FROM lesson_attempts WHERE id = ? AND user_id = ?", (attempt_id, user_id))


async def abandon_stale_attempts(db: Database, user_id: int, now_iso: str, started_before_iso: str) -> None:
    """Close lessons left open long ago. Recent ones stay open, so two tabs (or two
    visitors sharing the demo account) never cut each other's lesson short."""
    await db.execute(
        "UPDATE lesson_attempts SET status = 'quit', finished_at = ? "
        "WHERE user_id = ? AND status = 'in_progress' AND started_at < ?",
        (now_iso, user_id, started_before_iso),
    )


def answer_stmt(attempt_id: int, exercise_id: int, response: dict[str, Any], correct: bool,
                now_iso: str) -> Statement:
    return (
        """INSERT INTO attempt_answers (attempt_id, exercise_id, response_json, is_correct, answered_at)
           VALUES (?, ?, ?, ?, ?)""",
        (attempt_id, exercise_id, json.dumps(response, ensure_ascii=False), int(correct), now_iso),
    )


def attempt_counters_stmt(attempt_id: int, correct: bool, heart_lost: bool) -> Statement:
    return (
        """UPDATE lesson_attempts SET
             correct_count = correct_count + ?, mistake_count = mistake_count + ?, hearts_lost = hearts_lost + ?
           WHERE id = ?""",
        (int(correct), int(not correct), int(heart_lost), attempt_id),
    )


async def correctly_answered(db: Database, attempt_id: int) -> set[int]:
    rows = await db.fetch_all(
        "SELECT DISTINCT exercise_id FROM attempt_answers WHERE attempt_id = ? AND is_correct = 1", (attempt_id,)
    )
    return {int(r["exercise_id"]) for r in rows}


def finish_attempt_stmt(attempt_id: int, status: str, xp: int, now_iso: str) -> Statement:
    return (
        "UPDATE lesson_attempts SET status = ?, xp_earned = ?, finished_at = ? WHERE id = ?",
        (status, xp, now_iso, attempt_id),
    )


async def perfect_lesson_count(db: Database, user_id: int) -> int:
    row = await db.fetch_one(
        """SELECT COUNT(*) AS n FROM lesson_attempts
           WHERE user_id = ? AND status = 'completed' AND mode = 'lesson' AND mistake_count = 0""",
        (user_id,),
    )
    return int(row["n"]) if row else 0


async def lessons_completed_on(db: Database, user_id: int, since_iso: str) -> list[Row]:
    return await db.fetch_all(
        """SELECT correct_count, mistake_count FROM lesson_attempts
           WHERE user_id = ? AND status = 'completed' AND finished_at >= ?""",
        (user_id, since_iso),
    )


# ------------------------------------------------------------------- XP
def xp_event_stmt(user_id: int, course_id: int | None, amount: int, source: str, local_date: str,
                  now_iso: str) -> Statement:
    return (
        """INSERT INTO xp_events (user_id, course_id, amount, source, local_date, created_at)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user_id, course_id, amount, source, local_date, now_iso),
    )


async def xp_on(db: Database, user_id: int, local_date: str) -> int:
    row = await db.fetch_one(
        "SELECT COALESCE(SUM(amount), 0) AS xp FROM xp_events WHERE user_id = ? AND local_date = ?",
        (user_id, local_date),
    )
    return int(row["xp"]) if row else 0


async def xp_by_day(db: Database, user_id: int, start: str, end: str) -> dict[str, int]:
    rows = await db.fetch_all(
        """SELECT local_date, SUM(amount) AS xp FROM xp_events
           WHERE user_id = ? AND local_date BETWEEN ? AND ? GROUP BY local_date""",
        (user_id, start, end),
    )
    return {r["local_date"]: int(r["xp"]) for r in rows}


async def active_days(db: Database, user_id: int, start: str, end: str) -> list[str]:
    rows = await db.fetch_all(
        """SELECT DISTINCT local_date FROM xp_events
           WHERE user_id = ? AND local_date BETWEEN ? AND ? ORDER BY local_date""",
        (user_id, start, end),
    )
    return [r["local_date"] for r in rows]


async def leaderboard(db: Database, start: str, end: str) -> list[Row]:
    return await db.fetch_all(
        """SELECT u.id, u.username, u.display_name, u.avatar_color, u.is_bot,
                  COALESCE(SUM(x.amount), 0) AS xp
           FROM users u
           LEFT JOIN xp_events x ON x.user_id = u.id AND x.local_date BETWEEN ? AND ?
           GROUP BY u.id
           ORDER BY xp DESC, u.id ASC""",
        (start, end),
    )


async def bot_days_with_xp(db: Database, start: str, end: str) -> set[tuple[int, str]]:
    rows = await db.fetch_all(
        """SELECT DISTINCT x.user_id, x.local_date FROM xp_events x JOIN users u ON u.id = x.user_id
           WHERE u.is_bot = 1 AND x.local_date BETWEEN ? AND ?""",
        (start, end),
    )
    return {(int(r["user_id"]), r["local_date"]) for r in rows}


# ------------------------------------------------------------ achievements
async def user_achievements(db: Database, user_id: int) -> dict[int, Row]:
    rows = await db.fetch_all("SELECT * FROM user_achievements WHERE user_id = ?", (user_id,))
    return {int(r["achievement_id"]): r for r in rows}


def upsert_achievement_stmt(user_id: int, achievement_id: int, tier: int, now_iso: str) -> Statement:
    return (
        """INSERT INTO user_achievements (user_id, achievement_id, tier, unlocked_at) VALUES (?, ?, ?, ?)
           ON CONFLICT (user_id, achievement_id) DO UPDATE SET tier = excluded.tier, unlocked_at = excluded.unlocked_at""",
        (user_id, achievement_id, tier, now_iso),
    )
