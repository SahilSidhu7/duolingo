"""Leaderboard, profiles, quests and the (mocked) gem shop."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from ..db import Database
from ..deps import get_db, get_learner
from ..schemas import PurchaseIn
from ..services import achievements as achievements_svc
from ..services import social
from ..services.learner import Learner

router = APIRouter(tags=["community"])


@router.get("/leaderboard")
async def get_leaderboard(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await social.leaderboard(db, learner)


@router.get("/users/{username}")
async def get_profile(username: str, db: Database = Depends(get_db),
                      learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await social.profile(db, learner, username)


@router.get("/achievements")
async def get_achievements(db: Database = Depends(get_db),
                           learner: Learner = Depends(get_learner)) -> list[dict[str, Any]]:
    return await achievements_svc.list_for(db, learner)


@router.get("/quests")
async def get_quests(db: Database = Depends(get_db), learner: Learner = Depends(get_learner)) -> list[dict[str, Any]]:
    return await social.daily_quests(db, learner)


@router.get("/shop")
async def get_shop(learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return {"gems": int(learner.row["gems"]), "items": social.shop_items(learner)}


@router.post("/shop/purchase")
async def purchase(body: PurchaseIn, db: Database = Depends(get_db),
                   learner: Learner = Depends(get_learner)) -> dict[str, Any]:
    return await social.purchase(db, learner, body.item)
