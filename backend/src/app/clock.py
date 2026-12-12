"""Time source for game rules.

Each user has a `day_offset` (simulated days ahead of the real clock) so streak and
heart logic can be demonstrated without waiting a day. All rule code receives `now`
explicitly, which keeps the services pure and easy to test.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def user_now(day_offset: int, real_now: datetime | None = None) -> datetime:
    return (real_now or utcnow()) + timedelta(days=day_offset)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def day(dt: datetime) -> str:
    return dt.date().isoformat()


def parse_day(value: str) -> date:
    return date.fromisoformat(value)


def week_start(today: date) -> date:
    """Monday of the week containing `today` (leagues reset weekly)."""
    return today - timedelta(days=today.weekday())
