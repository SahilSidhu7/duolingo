"""Builds course rows (courses → units → skills → lessons → exercises) from `topics`.

Generation is deterministic: each lesson gets its own seeded RNG, so rebuilding the
seed always yields identical ids and exercises.
"""

from __future__ import annotations

import json
import random
import re
from dataclasses import dataclass, field
from typing import Any

from .topics import UNITS, Item, Sentence, Topic, UnitSpec

LANG_NAMES = {
    "en": {"fr": "French", "en": "English"},
    "fr": {"fr": "français", "en": "anglais"},
}

TTS_LANG = {"fr": "fr-FR", "en": "en-US"}

UI_STRINGS = {
    "en": {
        "select_picture": "Which one of these is “{word}”?",
        "select_meaning": "Select the correct meaning",
        "translate": "Write this in {lang}",
        "match": "Tap the matching pairs",
        "fill": "Fill in the blank",
        "type": "Type this in {lang}",
        "review": "Unit review",
    },
    "fr": {
        "select_picture": "Lequel de ceux-ci est « {word} » ?",
        "select_meaning": "Sélectionne la bonne traduction",
        "translate": "Écris ceci en {lang}",
        "match": "Associe les paires",
        "fill": "Complète la phrase",
        "type": "Tape ceci en {lang}",
        "review": "Révision de l'unité",
    },
}


@dataclass(frozen=True)
class CourseSpec:
    id: int
    code: str
    learning: str  # language being taught ("target")
    source: str  # learner's language
    title: str
    flag: str


COURSES: tuple[CourseSpec, ...] = (
    CourseSpec(1, "fr-en", "fr", "en", "French", "fr"),
    CourseSpec(2, "en-fr", "en", "fr", "English", "gb"),
)

LESSONS_PER_SKILL = 3
ARTICLES = {"le", "la", "l'", "les", "un", "une", "the", "a", "an"}
_PUNCT = re.compile(r"[.,!?;:¡¿«»\"“”]")


def tokens(sentence: str) -> list[str]:
    """Split a sentence into word-bank tiles (punctuation dropped, case kept)."""
    cleaned = _PUNCT.sub(" ", sentence.replace("’", "'"))
    return [t for t in cleaned.split() if t]


def bare(word: str) -> str:
    """'le café' → 'café', "l'eau" → 'eau', 'the coffee' → 'coffee'."""
    w = word.strip()
    if w.lower().startswith("l'"):
        return w[2:]
    parts = w.split(" ", 1)
    if len(parts) == 2 and parts[0].lower() in ARTICLES:
        return parts[1]
    return w


@dataclass
class Rows:
    courses: list[dict[str, Any]] = field(default_factory=list)
    units: list[dict[str, Any]] = field(default_factory=list)
    skills: list[dict[str, Any]] = field(default_factory=list)
    lessons: list[dict[str, Any]] = field(default_factory=list)
    exercises: list[dict[str, Any]] = field(default_factory=list)


class _LessonBuilder:
    """Creates exercise dicts for one course direction."""

    def __init__(self, course: CourseSpec, rng: random.Random):
        self.c = course
        self.rng = rng
        self.ui = UI_STRINGS[course.source]
        self.names = LANG_NAMES[course.source]

    # helpers ----------------------------------------------------------------
    def t(self, obj: Item | Sentence) -> str:
        return getattr(obj, self.c.learning)

    def s(self, obj: Item | Sentence) -> str:
        return getattr(obj, self.c.source)

    def answers(self, sentence: Sentence, lang: str) -> list[str]:
        return [getattr(sentence, lang), *getattr(sentence, f"alt_{lang}")]

    def _ex(self, type_: str, prompt: str, payload: dict, solution: dict, tts: str | None = None) -> dict:
        return {
            "type": type_,
            "prompt": prompt,
            "payload": payload,
            "solution": solution,
            "tts_text": tts,
            # Voice of the language being learned (also used to read tapped words aloud).
            "tts_lang": TTS_LANG[self.c.learning],
        }

    # exercise types ----------------------------------------------------------
    def mc_picture(self, item: Item, pool: list[Item]) -> dict:
        others = [i for i in pool if i != item]
        options = [item, *self.rng.sample(others, 2)]
        self.rng.shuffle(options)
        picture = len({o.emoji for o in options}) == len(options)
        return self._ex(
            "multiple_choice",
            self.ui["select_picture"].format(word=self.s(item)),
            {
                "variant": "picture" if picture else "text",
                "options": [
                    {"id": idx, "text": self.t(o), "emoji": o.emoji if picture else None}
                    for idx, o in enumerate(options)
                ],
            },
            {"option_id": options.index(item), "display": self.t(item)},
        )

    def mc_meaning(self, sentence: Sentence, pool: list[Sentence]) -> dict:
        others = [x for x in pool if x != sentence]
        options = [sentence, *self.rng.sample(others, 2)]
        self.rng.shuffle(options)
        return self._ex(
            "multiple_choice",
            self.ui["select_meaning"],
            {
                "variant": "sentence",
                "text": self.t(sentence),
                "options": [{"id": idx, "text": self.s(o), "emoji": None} for idx, o in enumerate(options)],
            },
            {"option_id": options.index(sentence), "display": self.s(sentence)},
            tts=self.t(sentence),
        )

    def translate(self, sentence: Sentence, pool: list[Sentence], into_target: bool) -> dict:
        shown_lang = self.c.source if into_target else self.c.learning
        answer_lang = self.c.learning if into_target else self.c.source
        answer_tokens = tokens(getattr(sentence, answer_lang))
        lowered = {w.lower() for w in answer_tokens}
        distractor_pool = sorted(
            {w for x in pool if x != sentence for w in tokens(getattr(x, answer_lang)) if w.lower() not in lowered}
        )
        distractors = self.rng.sample(distractor_pool, min(len(distractor_pool), 3 if len(answer_tokens) < 5 else 4))
        tiles = answer_tokens + distractors
        self.rng.shuffle(tiles)
        return self._ex(
            "translate",
            self.ui["translate"].format(lang=self.names[answer_lang]),
            {"text": getattr(sentence, shown_lang), "tiles": [{"id": i, "text": w} for i, w in enumerate(tiles)]},
            {"answers": self.answers(sentence, answer_lang), "display": getattr(sentence, answer_lang)},
            tts=None if into_target else self.t(sentence),
        )

    def type_answer(self, sentence: Sentence, into_target: bool) -> dict:
        shown_lang = self.c.source if into_target else self.c.learning
        answer_lang = self.c.learning if into_target else self.c.source
        return self._ex(
            "type_answer",
            self.ui["type"].format(lang=self.names[answer_lang]),
            {"text": getattr(sentence, shown_lang), "answer_lang": answer_lang},
            {"answers": self.answers(sentence, answer_lang), "display": getattr(sentence, answer_lang)},
            tts=None if into_target else self.t(sentence),
        )

    def fill_blank(self, sentence: Sentence, items: list[Item], pool: list[Sentence]) -> dict:
        words = tokens(self.t(sentence))
        vocab = {bare(self.t(i)).lower(): bare(self.t(i)) for i in items}
        idx = next((k for k, w in enumerate(words) if w.lower() in vocab), None)
        if idx is None:  # fall back to the longest word in the sentence
            idx = max(range(len(words)), key=lambda k: len(words[k]))
        answer = words[idx]
        candidates = [v for k, v in vocab.items() if k != answer.lower() and " " not in v]
        if len(candidates) < 2:
            candidates = sorted({w for x in pool for w in tokens(self.t(x)) if w.lower() != answer.lower() and len(w) > 2})
        options = [answer, *self.rng.sample(candidates, 2)]
        self.rng.shuffle(options)
        # Split the original sentence around the blanked token so punctuation survives.
        full = self.t(sentence)
        pos = _find_token(full, answer, occurrence=words[:idx].count(answer))
        return self._ex(
            "fill_blank",
            self.ui["fill"],
            {
                "before": full[:pos],
                "after": full[pos + len(answer):],
                "options": options,
                "translation": self.s(sentence),
            },
            {"answer": answer, "display": full},
            tts=full,
        )

    def match(self, items: list[Item]) -> dict:
        chosen = self.rng.sample(items, min(5, len(items)))
        left = [{"id": i, "text": self.t(it), "pair": i} for i, it in enumerate(chosen)]
        right = [{"id": 100 + i, "text": self.s(it), "pair": i} for i, it in enumerate(chosen)]
        self.rng.shuffle(left)
        self.rng.shuffle(right)
        return self._ex(
            "match_pairs",
            self.ui["match"],
            {"left": left, "right": right},
            {"pairs": {str(i): 100 + i for i in range(len(chosen))}, "display": ""},
        )


def _find_token(text: str, token: str, occurrence: int) -> int:
    start = 0
    for _ in range(occurrence + 1):
        pos = re.search(rf"(?<![\w']){re.escape(token)}(?![\w'])", text[start:])
        if not pos:
            return text.find(token)
        found = start + pos.start()
        start = found + len(token)
    return found


def _skill_lesson(course: CourseSpec, topic: Topic, lesson_index: int) -> list[dict]:
    rng = random.Random(f"{course.code}:{topic.key}:{lesson_index}")
    b = _LessonBuilder(course, rng)
    items, sents = list(topic.items), list(topic.sentences)
    i, s = items, sents
    if lesson_index == 0:
        return [
            b.mc_picture(i[0], items), b.mc_picture(i[1], items), b.translate(s[0], sents, into_target=False),
            b.mc_picture(i[2], items), b.match(i[:5]), b.fill_blank(s[1], items, sents),
            b.type_answer(s[2], into_target=False), b.mc_picture(i[3], items),
        ]
    if lesson_index == 1:
        return [
            b.mc_picture(i[4], items), b.mc_picture(i[5], items), b.translate(s[3], sents, into_target=False),
            b.match(i[3:8]), b.mc_picture(i[6], items), b.fill_blank(s[4], items, sents),
            b.mc_meaning(s[5], sents), b.translate(s[3], sents, into_target=True),
        ]
    return [
        b.mc_meaning(s[0], sents), b.translate(s[1], sents, into_target=True), b.fill_blank(s[2], items, sents),
        b.match(items), b.translate(s[3], sents, into_target=False), b.mc_picture(i[7], items),
        b.type_answer(s[4], into_target=False), b.translate(s[5], sents, into_target=True),
    ]


def _review_lesson(course: CourseSpec, unit: UnitSpec) -> list[dict]:
    rng = random.Random(f"{course.code}:review:{unit.title_en}")
    b = _LessonBuilder(course, rng)
    all_items = [it for tp in unit.topics for it in tp.items]
    exercises: list[dict] = []
    for n, topic in enumerate(unit.topics):
        sents = list(topic.sentences)
        a, c = rng.sample(sents, 2)
        exercises.append(b.translate(a, sents, into_target=n % 2 == 0))
        exercises.append(b.fill_blank(c, list(topic.items), sents) if n % 2 else b.mc_meaning(c, sents))
    exercises.insert(3, b.match(all_items))
    exercises.append(b.type_answer(rng.choice(unit.topics[-1].sentences), into_target=True))
    return exercises


def build() -> Rows:
    rows = Rows()
    unit_id = skill_id = lesson_id = exercise_id = 0
    for course in COURSES:
        rows.courses.append({
            "id": course.id, "code": course.code, "learning_lang": course.learning, "from_lang": course.source,
            "title": course.title, "flag": course.flag,
            "ui_strings_json": json.dumps(UI_STRINGS[course.source], ensure_ascii=False),
        })
        title_key = f"title_{course.source}"
        for upos, unit in enumerate(UNITS, start=1):
            unit_id += 1
            rows.units.append({
                "id": unit_id, "course_id": course.id, "position": upos,
                "title": getattr(unit, title_key), "description": getattr(unit, f"desc_{course.source}"),
                "color": unit.color,
            })
            # Path layout per unit: lesson, lesson, chest, lesson, lesson, review trophy.
            layout: list[tuple[str, Topic | None]] = [
                ("lesson", unit.topics[0]), ("lesson", unit.topics[1]), ("chest", None),
                ("lesson", unit.topics[2]), ("lesson", unit.topics[3]), ("review", None),
            ]
            for spos, (kind, topic) in enumerate(layout, start=1):
                skill_id += 1
                if kind == "lesson":
                    assert topic is not None
                    lesson_sets = [_skill_lesson(course, topic, k) for k in range(LESSONS_PER_SKILL)]
                    title, icon = getattr(topic, title_key), topic.icon
                elif kind == "review":
                    lesson_sets = [_review_lesson(course, unit)]
                    title, icon = UI_STRINGS[course.source]["review"], "trophy"
                else:
                    lesson_sets = []
                    title, icon = "Chest", "chest"
                rows.skills.append({
                    "id": skill_id, "unit_id": unit_id, "position": spos, "title": title, "icon": icon,
                    "kind": kind, "lesson_count": len(lesson_sets),
                })
                for lpos, exercises in enumerate(lesson_sets, start=1):
                    lesson_id += 1
                    rows.lessons.append({"id": lesson_id, "skill_id": skill_id, "position": lpos})
                    for epos, ex in enumerate(exercises, start=1):
                        exercise_id += 1
                        rows.exercises.append({
                            "id": exercise_id, "lesson_id": lesson_id, "position": epos, "type": ex["type"],
                            "prompt": ex["prompt"],
                            "payload_json": json.dumps(ex["payload"], ensure_ascii=False),
                            "solution_json": json.dumps(ex["solution"], ensure_ascii=False),
                            "tts_text": ex["tts_text"], "tts_lang": ex["tts_lang"],
                        })
    return rows
