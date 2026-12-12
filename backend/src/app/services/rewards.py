"""XP, gems, path unlocking and achievement tiers."""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from typing import Any

LESSON_XP = 10
PERFECT_BONUS_XP = 5
PRACTICE_XP = 5
LESSON_GEMS = 5
CHEST_GEMS = 20
DAILY_GOALS = (10, 20, 30, 50)


def lesson_xp(mode: str, mistakes: int) -> int:
    if mode == "practice":
        return PRACTICE_XP
    return LESSON_XP + (PERFECT_BONUS_XP if mistakes == 0 else 0)


# ------------------------------------------------------------------ path state
@dataclass
class SkillProgress:
    skill_id: int
    lesson_count: int
    lessons_completed: int

    @property
    def completed(self) -> bool:
        return self.lessons_completed >= max(1, self.lesson_count)


def path_states(ordered: list[SkillProgress]) -> dict[int, str]:
    """completed / active / locked for each skill, in path order.

    Exactly one skill is `active`: the first one not completed. Everything after it
    is locked; completed skills stay replayable.
    """
    states: dict[int, str] = {}
    active_found = False
    for sp in ordered:
        if sp.completed:
            states[sp.skill_id] = "completed"
        elif not active_found:
            states[sp.skill_id] = "active"
            active_found = True
        else:
            states[sp.skill_id] = "locked"
    return states


def crowns_for(lessons_completed: int, lesson_count: int) -> int:
    """One crown per full pass through a skill's lessons, capped at 5 (legendary)."""
    if lesson_count <= 0:
        return 1 if lessons_completed else 0
    return min(5, lessons_completed // lesson_count)


# --------------------------------------------------------------- achievements
@dataclass
class AchievementDef:
    id: int
    key: str
    title: str
    description: str
    icon: str
    color: str
    metric: str
    tiers: list[int]

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "AchievementDef":
        return cls(row["id"], row["key"], row["title"], row["description"], row["icon"], row["color"],
                   row["metric"], json.loads(row["tiers_json"]))

    def tier_for(self, value: int) -> int:
        return sum(1 for t in self.tiers if value >= t)


def describe(template: str, n: int) -> str:
    """Fill in the threshold, singular when it is 1 ("Complete 1 lesson", not "1 lessons")."""
    text = template.format(n=n)
    return re.sub(rf"\b{n} (\w+?)s\b", rf"{n} \1", text) if n == 1 else text


def achievement_view(defn: AchievementDef, value: int) -> dict[str, Any]:
    tier = defn.tier_for(value)
    next_goal = defn.tiers[tier] if tier < len(defn.tiers) else defn.tiers[-1]
    return {
        "key": defn.key,
        "title": defn.title,
        "description": describe(defn.description, next_goal),
        "icon": defn.icon,
        "color": defn.color,
        "tier": tier,
        "max_tier": len(defn.tiers),
        "progress": min(value, next_goal),
        "goal": next_goal,
    }


# --------------------------------------------------------------- bot activity
def bot_daily_xp(username: str, level: int, day_iso: str) -> int:
    """Deterministic pseudo-random XP a leaderboard bot earns on a given day."""
    h = int(hashlib.sha256(f"{username}:{day_iso}".encode()).hexdigest()[:8], 16)
    if h % 7 == 0:  # bots skip roughly one day a week
        return 0
    spread = (h >> 4) % 20 - 8
    # Bots earn roughly half their "level" per day, rounded to lesson-sized chunks of 5 XP.
    return max(5, ((level // 2 + spread) // 5) * 5)
