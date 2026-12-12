import type { Exercise, ExerciseResponse } from "@/lib/types";

/** Contract shared by every exercise component. */
export type ExerciseProps<T extends Exercise["type"]> = {
  exercise: Extract<Exercise, { type: T }>;
  /** True once the answer was checked: inputs freeze while the feedback bar shows. */
  locked: boolean;
  /** Report the learner's current draft answer (null = nothing to check yet). */
  onChange: (response: ExerciseResponse | null) => void;
  /** For exercises that finish themselves (match pairs) instead of using "Check". */
  onAutoSubmit: (response: ExerciseResponse) => void;
};
