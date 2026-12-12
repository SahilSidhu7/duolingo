import type { AnswerResult, Attempt, Exercise, ExerciseResponse, LessonSummary } from "@/lib/types";

/**
 * Lesson state machine.
 *
 *   loading → answering ⇄ checking → feedback → answering … → finishing → summary → (streak) → done
 *
 * A wrongly answered exercise is moved to the back of the queue, so the lesson only
 * ends once every exercise has been answered correctly (as the server also enforces).
 */
export type Phase = "loading" | "error" | "answering" | "checking" | "feedback" | "finishing" | "summary" | "streak";

export type LessonState = {
  phase: Phase;
  attempt: Attempt | null;
  queue: Exercise[];
  turn: number; // increments per shown exercise, used as a React key to reset inputs
  total: number;
  solved: number;
  response: ExerciseResponse | null;
  feedback: AnswerResult | null;
  hearts: number;
  combo: number;
  missed: number[]; // exercise ids answered wrongly at least once
  outOfHearts: boolean;
  summary: LessonSummary | null;
  error: string | null;
  startedAt: number;
};

export type LessonAction =
  | { type: "loaded"; attempt: Attempt }
  | { type: "failed"; message: string }
  | { type: "respond"; response: ExerciseResponse | null }
  | { type: "checking" }
  | { type: "checked"; result: AnswerResult }
  | { type: "checkFailed" }
  | { type: "continue" }
  | { type: "refilled"; hearts: number }
  | { type: "synced"; hearts: number }
  | { type: "finished"; summary: LessonSummary }
  | { type: "showStreak" };

export const initialState: LessonState = {
  phase: "loading",
  attempt: null,
  queue: [],
  turn: 0,
  total: 0,
  solved: 0,
  response: null,
  feedback: null,
  hearts: 5,
  combo: 0,
  missed: [],
  outOfHearts: false,
  summary: null,
  error: null,
  startedAt: 0,
};

export function lessonReducer(state: LessonState, action: LessonAction): LessonState {
  switch (action.type) {
    case "loaded":
      return {
        ...initialState,
        phase: "answering",
        attempt: action.attempt,
        queue: action.attempt.exercises,
        total: action.attempt.exercises.length,
        hearts: action.attempt.hearts,
        startedAt: Date.now(),
      };
    case "failed":
      return { ...state, phase: "error", error: action.message };
    case "respond":
      return state.phase === "answering" ? { ...state, response: action.response } : state;
    case "checking":
      return { ...state, phase: "checking" };
    case "checked": {
      const r = action.result;
      return {
        ...state,
        phase: "feedback",
        feedback: r,
        hearts: r.hearts,
        combo: r.correct ? state.combo + 1 : 0,
        missed: r.correct ? state.missed : [...state.missed, state.queue[0].id],
        solved: r.correct ? state.solved + 1 : state.solved,
      };
    }
    case "checkFailed":
      return { ...state, phase: "answering" };
    case "continue": {
      if (state.phase !== "feedback" || !state.feedback) return state;
      const [current, ...rest] = state.queue;
      const queue = state.feedback.correct ? rest : [...rest, current];
      return {
        ...state,
        queue,
        turn: state.turn + 1,
        response: null,
        feedback: null,
        outOfHearts: state.feedback.out_of_hearts,
        phase: queue.length === 0 ? "finishing" : "answering",
      };
    }
    case "refilled":
      return { ...state, hearts: action.hearts, outOfHearts: false };
    case "synced":
      // The server disagreed with the instant local grade: trust its heart count.
      return { ...state, hearts: action.hearts, outOfHearts: state.outOfHearts || action.hearts <= 0 };
    case "finished":
      return { ...state, phase: "summary", summary: action.summary };
    case "showStreak":
      return { ...state, phase: "streak" };
  }
}
