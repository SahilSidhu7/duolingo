"""Daily streak rules.

* `reconcile` runs whenever the learner is loaded: missed days consume streak freezes,
  or reset the streak to 0 when none are left.
* `extend` runs when a lesson is completed: the first lesson of a day extends the streak.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta


@dataclass
class StreakState:
    count: int
    longest: int
    last_date: date | None
    freezes: int


@dataclass
class ExtendResult:
    state: StreakState
    extended: bool  # True when today is the day the streak grew → celebration screen


def reconcile(state: StreakState, today: date) -> tuple[StreakState, int]:
    """Return the effective state and how many freezes were used."""
    if state.last_date is None or state.count == 0:
        return state, 0
    missed = (today - state.last_date).days - 1
    if missed <= 0:
        return state, 0
    if state.freezes >= missed:
        # Freezes cover the gap: the streak survives as if yesterday was practiced.
        kept = StreakState(state.count, state.longest, today - timedelta(days=1), state.freezes - missed)
        return kept, missed
    return StreakState(0, state.longest, state.last_date, state.freezes), 0


def extend(state: StreakState, today: date) -> ExtendResult:
    if state.last_date == today:
        return ExtendResult(state, False)
    if state.last_date == today - timedelta(days=1) and state.count > 0:
        count = state.count + 1
    else:
        count = 1
    new = StreakState(count, max(state.longest, count), today, state.freezes)
    return ExtendResult(new, True)


def is_active_today(state: StreakState, today: date) -> bool:
    return state.last_date == today
