"""Unit tests for the pure game rules."""

from datetime import date, datetime, timedelta, timezone

from app.services import hearts, rewards, streak
from app.services.grading import grade, grade_text, normalize

NOW = datetime(2026, 12, 12, 10, 0, tzinfo=timezone.utc)


# ---------------------------------------------------------------- grading
def test_normalize_ignores_case_punctuation_spacing():
    assert normalize("  Bonjour,  ça VA ? ") == "bonjour ça va"
    assert normalize("I’m fine!") == "i'm fine"


def test_text_answers_accept_alternatives_and_flag_typos_and_accents():
    answers = ["I am fine, thank you.", "I'm fine, thanks."]
    assert grade_text("i'm fine thanks", answers, allow_typo=False).correct
    typo = grade_text("I am fine, thank yuo", answers, allow_typo=True)
    assert typo.correct and typo.note == "You have a typo."
    assert not grade_text("I am fine, thank yuo", answers, allow_typo=False).correct
    accent = grade_text("Ca va bien merci", ["Ça va bien, merci."], allow_typo=False)
    assert accent.correct and "accents" in (accent.note or "")
    assert not grade_text("", answers, allow_typo=True).correct
    assert not grade_text("Goodbye", answers, allow_typo=True).correct


def test_grade_each_exercise_type():
    assert grade("multiple_choice", {"option_id": 2}, {"option_id": 2}).correct
    assert not grade("multiple_choice", {"option_id": 2}, {"option_id": 1}).correct
    assert grade("fill_blank", {"answer": "merci"}, {"text": "Merci"}).correct
    pairs = {"0": 100, "1": 101}
    assert grade("match_pairs", {"pairs": pairs}, {"pairs": [[1, 101], [0, 100]]}).correct
    assert not grade("match_pairs", {"pairs": pairs}, {"pairs": [[1, 100], [0, 101]]}).correct


# ----------------------------------------------------------------- hearts
def test_hearts_regenerate_one_per_interval_and_cap_at_max():
    base = NOW - timedelta(minutes=65)
    s = hearts.current(2, base, NOW)
    assert s.hearts == 4
    assert s.next_heart_at == base + timedelta(minutes=90)
    assert hearts.current(2, NOW - timedelta(hours=5), NOW).hearts == hearts.MAX_HEARTS


def test_losing_a_heart_from_full_starts_the_regen_clock():
    s = hearts.lose_one(hearts.current(5, None, NOW), NOW)
    assert s.hearts == 4 and s.updated_at == NOW
    empty = hearts.HeartState(0, NOW, NOW)
    assert hearts.lose_one(empty, NOW).hearts == 0


# ----------------------------------------------------------------- streak
def _st(count, last, freezes=0):
    return streak.StreakState(count, count, last, freezes)


def test_streak_extends_once_per_day():
    today = date(2026, 12, 12)
    r = streak.extend(_st(4, today - timedelta(days=1)), today)
    assert r.extended and r.state.count == 5
    again = streak.extend(r.state, today)
    assert not again.extended and again.state.count == 5


def test_streak_restarts_after_gap_and_freeze_covers_missed_day():
    today = date(2026, 12, 12)
    state, used = streak.reconcile(_st(9, today - timedelta(days=3)), today)
    assert state.count == 0 and used == 0
    state, used = streak.reconcile(_st(9, today - timedelta(days=2), freezes=1), today)
    assert state.count == 9 and used == 1 and state.freezes == 0
    assert streak.extend(state, today).state.count == 10
    assert streak.extend(_st(0, None), today).state.count == 1


# ---------------------------------------------------------------- rewards
def test_path_states_unlock_in_order():
    sp = rewards.SkillProgress
    states = rewards.path_states([sp(1, 3, 3), sp(2, 0, 1), sp(3, 3, 1), sp(4, 3, 0)])
    assert states == {1: "completed", 2: "completed", 3: "active", 4: "locked"}


def test_xp_and_crowns():
    assert rewards.lesson_xp("lesson", 0) == 15
    assert rewards.lesson_xp("lesson", 2) == 10
    assert rewards.lesson_xp("practice", 0) == 5
    assert rewards.crowns_for(2, 3) == 0 and rewards.crowns_for(3, 3) == 1 and rewards.crowns_for(99, 3) == 5


def test_bot_xp_is_deterministic():
    assert rewards.bot_daily_xp("marie_c", 70, "2026-12-12") == rewards.bot_daily_xp("marie_c", 70, "2026-12-12")
