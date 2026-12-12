"""Learning path and the lesson loop."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from ..db import Database
from ..deps import get_db, get_learner
from ..schemas import AnswerIn
from ..services import lessons, social
from ..services.learner import Learner

router = APIRouter(tags=["learning"])


@router.get("/path")
async def get_path(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await social.path(db, learner)


@router.post("/skills/{skill_id}/attempts", status_code=201)
async def start_lesson(skill_id: int, db: Database = Depends(get_db),
                       learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.start_skill(db, learner, skill_id)


@router.post("/skills/{skill_id}/chest")
async def open_chest(skill_id: int, db: Database = Depends(get_db),
                     learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.open_chest(db, learner, skill_id)


@router.post("/practice/attempts", status_code=201)
async def start_practice(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.start_practice(db, learner)


@router.post("/attempts/{attempt_id}/answers")
async def submit_answer(attempt_id: int, body: AnswerIn, db: Database = Depends(get_db),
                        learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.answer(db, learner, attempt_id, body.exercise_id, body.response)


@router.post("/attempts/{attempt_id}/complete")
async def complete_lesson(attempt_id: int, db: Database = Depends(get_db),
                          learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.complete(db, learner, attempt_id)


@router.post("/attempts/{attempt_id}/quit")
async def quit_lesson(attempt_id: int, db: Database = Depends(get_db),
                      learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await lessons.quit_attempt(db, learner, attempt_id)
