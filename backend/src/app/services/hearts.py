"""Hearts: lose one per mistake, regenerate one every REGEN_MINUTES (computed lazily)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

MAX_HEARTS = 5
REGEN_MINUTES = 30
REFILL_GEM_COST = 350


@dataclass
class HeartState:
    hearts: int
    updated_at: datetime | None  # regeneration baseline; None when full
    next_heart_at: datetime | None


def current(hearts: int, updated_at: datetime | None, now: datetime) -> HeartState:
    """Apply regeneration that has accrued since `updated_at`."""
    if hearts >= MAX_HEARTS or updated_at is None:
        return HeartState(min(hearts, MAX_HEARTS), None, None)
    step = timedelta(minutes=REGEN_MINUTES)
    gained = max(0, int((now - updated_at) / step))
    hearts = min(MAX_HEARTS, hearts + gained)
    if hearts >= MAX_HEARTS:
        return HeartState(MAX_HEARTS, None, None)
    baseline = updated_at + gained * step
    return HeartState(hearts, baseline, baseline + step)


def lose_one(state: HeartState, now: datetime) -> HeartState:
    if state.hearts <= 0:
        return state
    baseline = state.updated_at if state.updated_at is not None else now
    return HeartState(state.hearts - 1, baseline, baseline + timedelta(minutes=REGEN_MINUTES))


def gain(state: HeartState, amount: int) -> HeartState:
    hearts = min(MAX_HEARTS, state.hearts + amount)
    if hearts >= MAX_HEARTS:
        return HeartState(MAX_HEARTS, None, None)
    return HeartState(hearts, state.updated_at, state.next_heart_at)
