import type { Exercise, ExerciseResponse } from "./types";

/**
 * Instant, in-browser answer checking. This mirrors backend/src/app/services/grading.py,
 * so the feedback bar can appear the moment Check is pressed. The server still
 * re-grades every answer and is the authority on hearts, XP and completion.
 */

export type LocalGrade = { correct: boolean; note: string | null; solution: string | null };

const PUNCT = /[.,!?;:¡¿«»"“”()\-–—]/g;

export function normalize(text: string): string {
  return text
    .normalize("NFC")
    .replace(/’/g, "'")
    .replace(/œ/g, "oe")
    .toLowerCase()
    .replace(PUNCT, " ")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

export function stripAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{Mn}/gu, "");
}

/** Optimal-string-alignment distance: insert, delete, substitute or swap neighbours. */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export function gradeText(response: string, accepted: string[], allowTypo: boolean): Omit<LocalGrade, "solution"> {
  const given = normalize(response);
  if (!given) return { correct: false, note: null };
  const targets = accepted.map(normalize);
  if (targets.includes(given)) return { correct: true, note: null };
  const bare = stripAccents(given);
  if (targets.some((t) => stripAccents(t) === bare)) return { correct: true, note: "Pay attention to the accents." };
  if (allowTypo) {
    for (const t of targets) {
      const budget = t.length < 20 ? 1 : 2;
      if (editDistance(bare, stripAccents(t)) <= budget) return { correct: true, note: "You have a typo." };
    }
  }
  return { correct: false, note: null };
}

export function gradeLocally(exercise: Exercise, response: ExerciseResponse): LocalGrade {
  const s = exercise.solution;
  const solution = s.display || null;
  const text = "text" in response ? String(response.text) : "";
  switch (exercise.type) {
    case "multiple_choice":
      return { correct: "option_id" in response && response.option_id === s.option_id, note: null, solution };
    case "translate":
      return { ...gradeText(text, s.answers ?? [], false), solution };
    case "type_answer":
      return { ...gradeText(text, s.answers ?? [], true), solution };
    case "fill_blank":
      return { correct: normalize(text) === normalize(s.answer ?? ""), note: null, solution };
    case "match_pairs": {
      const expected = s.pairs ?? {};
      const given = "pairs" in response ? response.pairs : [];
      const ok =
        given.length === Object.keys(expected).length && given.every(([left, right]) => expected[String(left)] === right);
      return { correct: ok, note: null, solution };
    }
  }
}
