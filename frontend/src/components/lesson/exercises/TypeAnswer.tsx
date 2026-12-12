"use client";

import { useEffect, useRef, useState } from "react";
import { MascotSays } from "@/components/ui/Mascot";
import { speak } from "@/lib/speech";
import { Prompt, SpeakButton } from "./shared";
import type { ExerciseProps } from "./types";

const ACCENTS: Record<string, string[]> = {
  fr: ["é", "è", "ê", "à", "â", "ç", "î", "ô", "û", "ù", "ë", "œ"],
};

export function TypeAnswer({ exercise, locked, onChange }: ExerciseProps<"type_answer">) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  // Offer an accent keyboard when the answer must be typed in French.
  const answerLang = exercise.payload.answer_lang;
  const accents = ACCENTS[answerLang] ?? [];

  useEffect(() => {
    ref.current?.focus();
    if (exercise.tts_text) speak(exercise.tts_text, exercise.tts_lang);
  }, [exercise.tts_text, exercise.tts_lang]);

  const set = (v: string) => {
    setValue(v);
    onChange(v.trim() ? { text: v } : null);
  };

  return (
    <div>
      <Prompt>{exercise.prompt}</Prompt>
      <div className="mb-6">
        <MascotSays>
          <span className="flex items-center gap-3 text-lg">
            <SpeakButton text={exercise.tts_text} lang={exercise.tts_lang} size="sm" />
            {exercise.payload.text}
          </span>
        </MascotSays>
      </div>
      <textarea
        ref={ref}
        value={value}
        disabled={locked}
        lang={answerLang}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder="Type your answer"
        rows={4}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        className="w-full resize-none rounded-2xl border-2 border-line bg-surface-2 p-4 text-lg text-ink-strong outline-none placeholder:text-faint focus:border-sel-line"
      />
      {accents.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {accents.map((a) => (
            <button
              key={a}
              type="button"
              disabled={locked}
              onClick={() => {
                set(value + a);
                ref.current?.focus();
              }}
              className="tile h-10 w-10 rounded-xl text-lg text-ink-strong"
            >
              {a}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
