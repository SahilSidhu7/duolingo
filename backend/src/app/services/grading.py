"""Server-side answer checking for every exercise type."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from typing import Any

_PUNCT = re.compile(r"[.,!?;:¡¿«»\"“”()\-–—]")


@dataclass
class GradeResult:
    correct: bool
    note: str | None = None  # e.g. "You have a typo." shown in the feedback bar


def normalize(text: str) -> str:
    """Case-, punctuation- and whitespace-insensitive form of an answer."""
    text = unicodedata.normalize("NFC", text).replace("’", "'").replace("œ", "oe").casefold()
    text = _PUNCT.sub(" ", text)
    return " ".join(text.split())


def strip_accents(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


def edit_distance(a: str, b: str) -> int:
    """Optimal-string-alignment distance: insert, delete, substitute or swap neighbours."""
    d = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) + 1):
        d[i][0] = i
    for j in range(len(b) + 1):
        d[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            cost = a[i - 1] != b[j - 1]
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[len(a)][len(b)]


def grade_text(response: str, accepted: list[str], allow_typo: bool) -> GradeResult:
    given = normalize(response)
    if not given:
        return GradeResult(False)
    targets = [normalize(a) for a in accepted]
    if given in targets:
        return GradeResult(True)
    if strip_accents(given) in {strip_accents(t) for t in targets}:
        return GradeResult(True, "Pay attention to the accents.")
    if allow_typo:
        for t in targets:
            # One edit is a typo for short answers; allow two for long sentences.
            budget = 1 if len(t) < 20 else 2
            if edit_distance(strip_accents(given), strip_accents(t)) <= budget:
                return GradeResult(True, "You have a typo.")
    return GradeResult(False)


def grade(exercise_type: str, solution: dict[str, Any], response: dict[str, Any]) -> GradeResult:
    if exercise_type == "multiple_choice":
        return GradeResult(response.get("option_id") == solution["option_id"])
    if exercise_type == "translate":
        return grade_text(str(response.get("text", "")), solution["answers"], allow_typo=False)
    if exercise_type == "type_answer":
        return grade_text(str(response.get("text", "")), solution["answers"], allow_typo=True)
    if exercise_type == "fill_blank":
        return GradeResult(normalize(str(response.get("text", ""))) == normalize(solution["answer"]))
    if exercise_type == "match_pairs":
        given = {str(left): right for left, right in response.get("pairs", [])}
        return GradeResult(given == {k: v for k, v in solution["pairs"].items()})
    raise ValueError(f"unknown exercise type {exercise_type!r}")
