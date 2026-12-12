"use client";

import { LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";
import { MascotSays } from "@/components/ui/Mascot";
import { speak } from "@/lib/speech";
import { sounds } from "@/lib/sound";
import { Prompt, SpeakButton } from "./shared";
import type { ExerciseProps } from "./types";

/** Tap-the-words translation with a word bank. */
export function Translate({ exercise, locked, onChange }: ExerciseProps<"translate">) {
  const { text, tiles } = exercise.payload;
  const [chosen, setChosen] = useState<number[]>([]);

  useEffect(() => {
    if (exercise.tts_text) speak(exercise.tts_text, exercise.tts_lang);
  }, [exercise.tts_text, exercise.tts_lang]);

  const update = (next: number[]) => {
    setChosen(next);
    const words = next.map((id) => tiles.find((t) => t.id === id)!.text);
    onChange(words.length ? { text: words.join(" ") } : null);
  };

  const add = (id: number) => {
    if (locked || chosen.includes(id)) return;
    sounds.tap();
    update([...chosen, id]);
  };
  const remove = (id: number) => !locked && update(chosen.filter((c) => c !== id));

  const tile = (id: number, onClick: () => void) => (
    <motion.button
      layoutId={`tile-${id}`}
      key={id}
      disabled={locked}
      onClick={onClick}
      className="tile rounded-xl bg-bg px-4 py-2 text-lg text-ink-strong"
      transition={{ type: "spring", stiffness: 500, damping: 35 }}
    >
      {tiles.find((t) => t.id === id)!.text}
    </motion.button>
  );

  return (
    <div>
      <Prompt>{exercise.prompt}</Prompt>
      <div className="mb-6">
        <MascotSays>
          <span className="flex items-center gap-3 text-lg">
            <SpeakButton text={exercise.tts_text} lang={exercise.tts_lang} size="sm" />
            {text}
          </span>
        </MascotSays>
      </div>
      <LayoutGroup>
        {/* Answer lines */}
        <div
          className="mb-8 flex min-h-[124px] flex-wrap content-start gap-2 py-2"
          style={{
            backgroundImage: "linear-gradient(to bottom, transparent 58px, var(--line) 58px, var(--line) 60px, transparent 60px)",
            backgroundSize: "100% 62px",
          }}
        >
          {chosen.map((id) => tile(id, () => remove(id)))}
        </div>
        {/* Word bank: chosen tiles leave a grey slot behind */}
        <div className="flex flex-wrap justify-center gap-2">
          {tiles.map((t) =>
            chosen.includes(t.id) ? (
              <span key={t.id} className="rounded-xl bg-line px-4 py-2 text-lg text-transparent" style={{ marginBottom: 2 }}>
                {t.text}
              </span>
            ) : (
              tile(t.id, () => add(t.id))
            ),
          )}
        </div>
      </LayoutGroup>
    </div>
  );
}
