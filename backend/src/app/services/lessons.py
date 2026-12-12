"""The lesson loop: start an attempt, grade answers, complete or quit."""

from __future__ import annotations

import json
from datetime import timedelta
from typing import Any

from .. import clock
from ..db import Database, Row, Statement
from ..errors import Conflict, DomainError, NotFound
from ..repositories import content as content_repo
from ..repositories import progress as progress_repo
from ..repositories import users as users_repo
from . import achievements as achievements_svc
from . import hearts as hearts_svc
from . import learner as learner_svc
from . import rewards
from . import streak as streak_svc
from .grading import grade
from .learner import Learner

PRACTICE_SIZE = 8


def public_exercise(row: Row) -> dict[str, Any]:
    """What the client receives for one exercise.

    The solution is included so the browser can show feedback instantly, without a
    network round trip. The server still re-grades every submitted answer and alone
    decides hearts, XP and completion, so a tampered client gains nothing.
    """
    return {
        "id": row["id"],
        "type": row["type"],
        "prompt": row["prompt"],
        "payload": json.loads(row["payload_json"]),
        "solution": json.loads(row["solution_json"]),
        "tts_text": row["tts_text"],
        "tts_lang": row["tts_lang"],
    }


async def course_path_states(db: Database, learner: Learner, course_id: int) -> tuple[list[Row], dict[int, Row], dict[int, str]]:
    skills = await content_repo.skills_for_course(db, course_id)
    progress = await progress_repo.skill_progress(db, learner.id, course_id)
    states = rewards.path_states([
        rewards.SkillProgress(s["id"], s["lesson_count"], progress[s["id"]]["lessons_completed"] if s["id"] in progress else 0)
        for s in skills
    ])
    return skills, progress, states


def _require_hearts(learner: Learner) -> None:
    if learner.hearts.hearts <= 0:
        raise Conflict("out_of_hearts", "You have no hearts left")


STALE_ATTEMPT = timedelta(hours=2)


async def _abandon_stale(db: Database, learner: Learner) -> None:
    cutoff = clock.iso(learner.now - STALE_ATTEMPT)
    await progress_repo.abandon_stale_attempts(db, learner.id, learner.now_iso, cutoff)


def _attempt_view(attempt_id: int, mode: str, exercises: list[Row], learner: Learner,
                  skill: Row | None, lesson_position: int | None) -> dict[str, Any]:
    return {
        "attempt_id": attempt_id,
        "mode": mode,
        "skill": {"id": skill["id"], "title": skill["title"], "kind": skill["kind"],
                  "lesson_count": skill["lesson_count"]} if skill else None,
        "lesson_position": lesson_position,
        "exercises": [public_exercise(e) for e in exercises],
        "hearts": learner.hearts.hearts,
    }


async def start_skill(db: Database, learner: Learner, skill_id: int) -> dict[str, Any]:
    skill = await content_repo.skill(db, skill_id)
    if skill is None:
        raise NotFound("skill_not_found", "Skill not found")
    if skill["kind"] == "chest":
        raise DomainError("is_chest", "Chests are opened, not played")
    _, progress, states = await course_path_states(db, learner, skill["course_id"])
    if states.get(skill_id) == "locked":
        raise DomainError("skill_locked", "Complete the previous levels first", status=403)
    _require_hearts(learner)

    done = progress[skill_id]["lessons_completed"] if skill_id in progress else 0
    position = done % skill["lesson_count"] + 1  # replays cycle through the lessons
    lesson = await content_repo.lesson_by_position(db, skill_id, position)
    assert lesson is not None
    exercises = await content_repo.exercises_for_lesson(db, lesson["id"])
    await _abandon_stale(db, learner)
    attempt_id = await progress_repo.create_attempt(
        db, learner.id, lesson["id"], "lesson", [e["id"] for e in exercises], learner.now_iso)
    return _attempt_view(attempt_id, "lesson", exercises, learner, skill, position)


async def start_practice(db: Database, learner: Learner) -> dict[str, Any]:
    """A heart-free review session built from past mistakes and completed skills."""
    pool = await content_repo.practice_pool(db, learner.id, learner.active_course_id, PRACTICE_SIZE)
    if not pool:
        raise DomainError("nothing_to_practice", "Complete a lesson first to unlock practice")
    exercises = await content_repo.exercises_by_ids(db, [int(p["id"]) for p in pool])
    await _abandon_stale(db, learner)
    attempt_id = await progress_repo.create_attempt(
        db, learner.id, exercises[0]["lesson_id"], "practice", [e["id"] for e in exercises], learner.now_iso)
    return _attempt_view(attempt_id, "practice", exercises, learner, None, None)


async def _open_attempt(db: Database, learner: Learner, attempt_id: int) -> Row:
    attempt = await progress_repo.attempt(db, attempt_id, learner.id)
    if attempt is None:
        raise NotFound("attempt_not_found", "Lesson attempt not found")
    if attempt["status"] != "in_progress":
        raise Conflict("attempt_closed", f"This lesson is already {attempt['status']}")
    return attempt


async def answer(db: Database, learner: Learner, attempt_id: int, exercise_id: int,
                 response: dict[str, Any]) -> dict[str, Any]:
    attempt = await _open_attempt(db, learner, attempt_id)
    if exercise_id not in json.loads(attempt["exercise_ids"]):
        raise DomainError("exercise_not_in_attempt", "That exercise is not part of this lesson")
    is_lesson = attempt["mode"] == "lesson"
    if is_lesson:
        _require_hearts(learner)
    exercise = await content_repo.exercise(db, exercise_id)
    assert exercise is not None
    solution = json.loads(exercise["solution_json"])
    result = grade(exercise["type"], solution, response)

    heart_lost = is_lesson and not result.correct
    hearts = hearts_svc.lose_one(learner.hearts, learner.now) if heart_lost else learner.hearts
    stmts: list[Statement] = [
        progress_repo.answer_stmt(attempt_id, exercise_id, response, result.correct, learner.now_iso),
        progress_repo.attempt_counters_stmt(attempt_id, result.correct, heart_lost),
    ]
    if heart_lost:
        stmts.append(users_repo.update_stmt(learner.id, learner.hearts_fields(hearts)))
    await db.batch(stmts)
    return {
        "correct": result.correct,
        "note": result.note,
        "solution": solution.get("display") or None,
        "hearts": hearts.hearts,
        "next_heart_at": clock.iso(hearts.next_heart_at) if hearts.next_heart_at else None,
        "out_of_hearts": is_lesson and hearts.hearts <= 0,
    }


async def complete(db: Database, learner: Learner, attempt_id: int) -> dict[str, Any]:
    attempt = await _open_attempt(db, learner, attempt_id)
    required = set(json.loads(attempt["exercise_ids"]))
    missing = required - await progress_repo.correctly_answered(db, attempt_id)
    if missing:
        raise DomainError("lesson_incomplete", f"{len(missing)} exercises still need a correct answer")

    mode = attempt["mode"]
    mistakes = int(attempt["mistake_count"])
    lesson = await content_repo.lesson(db, attempt["lesson_id"])
    assert lesson is not None
    course_id = int(lesson["course_id"])
    xp = rewards.lesson_xp(mode, mistakes)
    gems = rewards.LESSON_GEMS
    goal = int(learner.row["daily_goal_xp"])
    xp_before = await progress_repo.xp_on(db, learner.id, learner.today.isoformat())

    ext = streak_svc.extend(learner.streak, learner.today)
    hearts = hearts_svc.gain(learner.hearts, 1) if mode == "practice" else learner.hearts
    user_fields = {
        "xp_total": int(learner.row["xp_total"]) + xp,
        "gems": int(learner.row["gems"]) + gems,
        **learner.streak_fields(ext.state),
        **learner.hearts_fields(hearts),
    }
    stmts: list[Statement] = [
        progress_repo.finish_attempt_stmt(attempt_id, "completed", xp, learner.now_iso),
        users_repo.update_stmt(learner.id, user_fields),
        progress_repo.xp_event_stmt(learner.id, course_id, xp, mode, learner.today.isoformat(), learner.now_iso),
        users_repo.add_course_xp_stmt(learner.id, course_id, xp),
    ]

    skill_view = None
    if mode == "lesson":
        skill = await content_repo.skill(db, lesson["skill_id"])
        assert skill is not None
        prev = await progress_repo.one_skill_progress(db, learner.id, skill["id"])
        before = int(prev["lessons_completed"]) if prev else 0
        after = before + 1
        count = int(skill["lesson_count"])
        completed_now = before < count <= after
        stmts.append(progress_repo.upsert_skill_stmt(
            learner.id, skill["id"], after, rewards.crowns_for(after, count),
            learner.now_iso if after >= count else None))
        skill_view = {"id": skill["id"], "title": skill["title"], "lessons_completed": min(after, count),
                      "lesson_count": count, "crowns": rewards.crowns_for(after, count),
                      "completed_now": completed_now}
    await db.batch(stmts)

    updated = await learner_svc.load(db, learner.id)
    unlocked, ach_stmts = await achievements_svc.evaluate(db, updated)
    await db.batch(ach_stmts)

    answered = int(attempt["correct_count"]) + mistakes
    started = clock.parse_iso(attempt["started_at"])
    return {
        "xp_earned": xp,
        "gems_earned": gems,
        "perfect": mistakes == 0,
        "mistakes": mistakes,
        "accuracy": round(100 * int(attempt["correct_count"]) / answered) if answered else 100,
        "duration_seconds": int((learner.now - started).total_seconds()) if started else 0,
        "streak": {"count": ext.state.count, "extended": ext.extended},
        "daily_goal": {"goal": goal, "before": xp_before, "after": xp_before + xp,
                       "reached_now": xp_before < goal <= xp_before + xp},
        "hearts": hearts.hearts,
        "skill": skill_view,
        "achievements": unlocked,
    }


async def quit_attempt(db: Database, learner: Learner, attempt_id: int) -> dict[str, Any]:
    attempt = await _open_attempt(db, learner, attempt_id)
    status = "failed" if attempt["mode"] == "lesson" and learner.hearts.hearts <= 0 else "quit"
    await db.execute(*progress_repo.finish_attempt_stmt(attempt_id, status, 0, learner.now_iso))
    return {"status": status}


async def open_chest(db: Database, learner: Learner, skill_id: int) -> dict[str, Any]:
    skill = await content_repo.skill(db, skill_id)
    if skill is None or skill["kind"] != "chest":
        raise NotFound("chest_not_found", "Chest not found")
    _, _, states = await course_path_states(db, learner, skill["course_id"])
    if states.get(skill_id) != "active":
        raise DomainError("chest_unavailable", "This chest can't be opened right now", status=403)
    gems = int(learner.row["gems"]) + rewards.CHEST_GEMS
    await db.batch([
        progress_repo.upsert_skill_stmt(learner.id, skill_id, 1, 1, learner.now_iso),
        users_repo.update_stmt(learner.id, {"gems": gems}),
    ])
    return {"gems_earned": rewards.CHEST_GEMS, "gems": gems}
