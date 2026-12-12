"""The current learner: profile summary, settings, course selection, hearts."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends

from ..db import Database
from ..deps import DEFAULT_LEARNER_ID, get_db, get_learner
from ..errors import DomainError, NotFound
from ..repositories import content as content_repo
from ..repositories import progress as progress_repo
from ..repositories import users as users_repo
from ..schemas import CourseSwitchIn, RefillIn, SettingsIn
from ..services import learner as learner_svc
from ..services import social
from ..services.learner import Learner, course_view

router = APIRouter(tags=["me"])


async def me_payload(db: Database, learner: Learner) -> dict[str, Any]:
    today_xp = await progress_repo.xp_on(db, learner.id, learner.today.isoformat())
    course = await content_repo.course(db, learner.active_course_id)
    enrolled = []
    for e in await users_repo.enrollments(db, learner.id):
        c = await content_repo.course(db, e["course_id"])
        if c:
            enrolled.append({**course_view(c), "xp": int(e["xp"])})
    return learner_svc.view(learner, today_xp, course, enrolled)


@router.get("/me")
async def get_me(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await me_payload(db, learner)


@router.patch("/me/settings")
async def update_settings(body: SettingsIn, db: Database = Depends(get_db),
                          learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    fields: dict[str, Any] = {}
    if body.display_name is not None:
        fields["display_name"] = body.display_name.strip()
    if body.daily_goal_xp is not None:
        fields["daily_goal_xp"] = body.daily_goal_xp
    toggles = body.model_dump(include={"sound_effects", "dark_mode", "motivational_messages"}, exclude_none=True)
    if toggles:
        fields["settings_json"] = json.dumps({**learner.settings, **toggles})
    await users_repo.update(db, learner.id, **fields)
    return await me_payload(db, await learner_svc.load(db, learner.id))


@router.get("/courses")
async def list_courses(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> list[dict[str, Any]]:
    enrolled = {e["course_id"] for e in await users_repo.enrollments(db, learner.id)}
    return [{**course_view(c), "enrolled": c["id"] in enrolled, "active": c["id"] == learner.active_course_id}
            for c in await content_repo.courses(db)]


@router.put("/me/course")
async def switch_course(body: CourseSwitchIn, db: Database = Depends(get_db),
                        learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    if await content_repo.course(db, body.course_id) is None:
        raise NotFound("course_not_found", "Course not found")
    await db.batch([
        users_repo.enroll_stmt(learner.id, body.course_id, learner.now_iso),
        users_repo.update_stmt(learner.id, {"active_course_id": body.course_id}),
    ])
    return await me_payload(db, await learner_svc.load(db, learner.id))


@router.post("/hearts/refill")
async def refill_hearts(body: RefillIn, db: Database = Depends(get_db),
                        learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    await social.purchase(db, learner, "heart_refill")
    return await me_payload(db, await learner_svc.load(db, learner.id))


@router.post("/debug/advance-day")
async def advance_day(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    """Simulate the passing of a day (streaks, daily goal, heart regen) without waiting."""
    await users_repo.update(db, learner.id, day_offset=int(learner.row["day_offset"]) + 1)
    return await me_payload(db, await learner_svc.load(db, learner.id))


@router.post("/debug/reset")
async def reset(db: Database = Depends(get_db)) -> dict[str, Any]:
    """Restore the demo learner to its seeded starting state."""
    if DEFAULT_LEARNER_ID != 1:
        raise DomainError("forbidden", "Reset is only available for the demo learner", status=403)
    await users_repo.delete(db, DEFAULT_LEARNER_ID)
    return await me_payload(db, await learner_svc.load(db, DEFAULT_LEARNER_ID))
