"""SQL for users and course enrollments."""

from __future__ import annotations

from typing import Any

from ..db import Database, Row, Statement

_UPDATABLE = {
    "display_name", "active_course_id", "xp_total", "gems", "hearts", "hearts_updated_at", "streak_count",
    "longest_streak", "streak_last_date", "streak_freezes", "daily_goal_xp", "day_offset", "settings_json",
}


async def get(db: Database, user_id: int) -> Row | None:
    return await db.fetch_one("SELECT * FROM users WHERE id = ?", (user_id,))


async def get_by_username(db: Database, username: str) -> Row | None:
    return await db.fetch_one("SELECT * FROM users WHERE username = ?", (username,))


def update_stmt(user_id: int, fields: dict[str, Any]) -> Statement:
    unknown = set(fields) - _UPDATABLE
    if unknown:
        raise ValueError(f"cannot update {unknown}")
    cols = ", ".join(f"{k} = ?" for k in fields)
    return f"UPDATE users SET {cols} WHERE id = ?", (*fields.values(), user_id)


async def update(db: Database, user_id: int, **fields: Any) -> None:
    if fields:
        sql, params = update_stmt(user_id, fields)
        await db.execute(sql, params)


async def enrollments(db: Database, user_id: int) -> list[Row]:
    return await db.fetch_all(
        "SELECT course_id, enrolled_at, xp FROM user_courses WHERE user_id = ? ORDER BY enrolled_at", (user_id,)
    )


def enroll_stmt(user_id: int, course_id: int, now_iso: str) -> Statement:
    return (
        "INSERT OR IGNORE INTO user_courses (user_id, course_id, enrolled_at, xp) VALUES (?, ?, ?, 0)",
        (user_id, course_id, now_iso),
    )


def add_course_xp_stmt(user_id: int, course_id: int, amount: int) -> Statement:
    return "UPDATE user_courses SET xp = xp + ? WHERE user_id = ? AND course_id = ?", (amount, user_id, course_id)


async def bots(db: Database) -> list[Row]:
    return await db.fetch_all("SELECT id, username, settings_json FROM users WHERE is_bot = 1")


async def delete(db: Database, user_id: int) -> None:
    await db.execute("DELETE FROM users WHERE id = ?", (user_id,))
