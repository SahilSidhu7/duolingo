"use client";

import type { Exercise, ExerciseResponse } from "@/lib/types";
import { FillBlank } from "./FillBlank";
import { MatchPairs } from "./MatchPairs";
import { MultipleChoice } from "./MultipleChoice";
import { Translate } from "./Translate";
import { TypeAnswer } from "./TypeAnswer";

type Props = {
  exercise: Exercise;
  locked: boolean;
  onChange: (r: ExerciseResponse | null) => void;
  onAutoSubmit: (r: ExerciseResponse) => void;
};

/** Renders the right component for an exercise type. */
export function ExerciseView({ exercise, ...rest }: Props) {
  switch (exercise.type) {
    case "multiple_choice":
      return <MultipleChoice exercise={exercise} {...rest} />;
    case "translate":
      return <Translate exercise={exercise} {...rest} />;
    case "match_pairs":
      return <MatchPairs exercise={exercise} {...rest} />;
    case "fill_blank":
      return <FillBlank exercise={exercise} {...rest} />;
    case "type_answer":
      return <TypeAnswer exercise={exercise} {...rest} />;
  }
}

/** A deliberately wrong response, used by the "Skip" button. */
export function skipResponse(exercise: Exercise): ExerciseResponse {
  if (exercise.type === "multiple_choice") return { option_id: -1 };
  if (exercise.type === "match_pairs") return { pairs: [] };
  return { text: "" };
}
