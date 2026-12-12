"""Request bodies (validated by Pydantic)."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class AnswerIn(BaseModel):
    exercise_id: int
    response: dict[str, Any] = Field(
        description="multiple_choice: {option_id}; translate/type_answer/fill_blank: {text}; "
                    "match_pairs: {pairs: [[left_id, right_id], ...]}"
    )


class SettingsIn(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=30)
    daily_goal_xp: Literal[10, 20, 30, 50] | None = None
    sound_effects: bool | None = None
    dark_mode: bool | None = None
    motivational_messages: bool | None = None


class CourseSwitchIn(BaseModel):
    course_id: int


class RefillIn(BaseModel):
    method: Literal["gems"] = "gems"


class PurchaseIn(BaseModel):
    item: Literal["heart_refill", "streak_freeze"]
