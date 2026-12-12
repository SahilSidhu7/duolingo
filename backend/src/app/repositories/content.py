"""Read-only SQL for course content."""

from __future__ import annotations

from ..db import Database, Row


async def courses(db: Database) -> list[Row]:
    return await db.fetch_all("SELECT * FROM courses ORDER BY id")


async def course(db: Database, course_id: int) -> Row | None:
    return await db.fetch_one("SELECT * FROM courses WHERE id = ?", (course_id,))


async def units(db: Database, course_id: int) -> list[Row]:
    return await db.fetch_all("SELECT * FROM units WHERE course_id = ? ORDER BY position", (course_id,))


async def skills_for_course(db: Database, course_id: int) -> list[Row]:
    """All skills of a course in path order (unit position, then skill position)."""
    return await db.fetch_all(
        """SELECT s.*, u.course_id, u.position AS unit_position
           FROM skills s JOIN units u ON u.id = s.unit_id
           WHERE u.course_id = ?
           ORDER BY u.position, s.position""",
        (course_id,),
    )


async def skill(db: Database, skill_id: int) -> Row | None:
    return await db.fetch_one(
        """SELECT s.*, u.course_id FROM skills s JOIN units u ON u.id = s.unit_id WHERE s.id = ?""", (skill_id,)
    )


async def lesson_by_position(db: Database, skill_id: int, position: int) -> Row | None:
    return await db.fetch_one("SELECT * FROM lessons WHERE skill_id = ? AND position = ?", (skill_id, position))


async def lesson(db: Database, lesson_id: int) -> Row | None:
    return await db.fetch_one(
        """SELECT l.*, s.unit_id, s.title AS skill_title, u.course_id
           FROM lessons l JOIN skills s ON s.id = l.skill_id JOIN units u ON u.id = s.unit_id
           WHERE l.id = ?""",
        (lesson_id,),
    )


async def exercises_for_lesson(db: Database, lesson_id: int) -> list[Row]:
    return await db.fetch_all("SELECT * FROM exercises WHERE lesson_id = ? ORDER BY position", (lesson_id,))


async def exercises_by_ids(db: Database, ids: list[int]) -> list[Row]:
    if not ids:
        return []
    marks = ", ".join("?" for _ in ids)
    rows = await db.fetch_all(f"SELECT * FROM exercises WHERE id IN ({marks})", ids)
    by_id = {r["id"]: r for r in rows}
    return [by_id[i] for i in ids if i in by_id]


async def exercise(db: Database, exercise_id: int) -> Row | None:
    return await db.fetch_one("SELECT * FROM exercises WHERE id = ?", (exercise_id,))


async def practice_pool(db: Database, user_id: int, course_id: int, limit: int) -> list[Row]:
    """Exercises to review: recent mistakes first, then content from completed skills."""
    return await db.fetch_all(
        """SELECT e.id, MAX(CASE WHEN a.is_correct = 0 THEN 1 ELSE 0 END) AS missed
           FROM exercises e
           JOIN lessons l ON l.id = e.lesson_id
           JOIN skills s ON s.id = l.skill_id
           JOIN units u ON u.id = s.unit_id
           JOIN user_skill_progress p ON p.skill_id = s.id AND p.user_id = ?
           LEFT JOIN attempt_answers a ON a.exercise_id = e.id
                AND a.attempt_id IN (SELECT id FROM lesson_attempts WHERE user_id = ?)
           WHERE u.course_id = ? AND p.lessons_completed > 0 AND e.type != 'match_pairs'
           GROUP BY e.id
           ORDER BY missed DESC, (e.id * 7919) % 1000
           LIMIT ?""",
        (user_id, user_id, course_id, limit),
    )


async def achievements(db: Database) -> list[Row]:
    return await db.fetch_all("SELECT * FROM achievements ORDER BY id")
