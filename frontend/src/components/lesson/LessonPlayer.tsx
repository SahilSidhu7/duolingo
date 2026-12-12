"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Mascot";
import { PageSpinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useInvalidateProgress, useMe } from "@/hooks/queries";
import { api, ApiError } from "@/lib/api";
import { sounds } from "@/lib/sound";
import type { ExerciseResponse } from "@/lib/types";
import { LessonComplete, StreakExtended } from "./EndScreens";
import { ExerciseView, skipResponse } from "./exercises";
import { LessonFooter } from "./LessonFooter";
import { LessonHeader } from "./LessonHeader";
import { OutOfHeartsModal, QuitModal } from "./LessonModals";
import { initialState, lessonReducer } from "./reducer";

type Source = { kind: "skill"; skillId: number } | { kind: "practice" };

export function LessonPlayer({ source }: { source: Source }) {
  const router = useRouter();
  const toast = useToast();
  const invalidate = useInvalidateProgress();
  const { data: me, refetch: refetchMe } = useMe();
  const [state, dispatch] = useReducer(lessonReducer, initialState);
  const [quitOpen, setQuitOpen] = useState(false);
  const [refilling, setRefilling] = useState(false);
  const started = useRef(false);

  const practice = source.kind === "practice";
  const exercise = state.queue[0];

  // Start the attempt once.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const req = source.kind === "practice" ? api.startPractice() : api.startSkill(source.skillId);
    req
      .then((attempt) => dispatch({ type: "loaded", attempt }))
      .catch((e) => dispatch({ type: "failed", message: e instanceof ApiError ? e.message : "Something went wrong" }));
  }, [source]);

  const submit = useCallback(
    async (response: ExerciseResponse) => {
      if (!state.attempt || !exercise) return;
      dispatch({ type: "checking" });
      try {
        const result = await api.answer(state.attempt.attempt_id, exercise.id, response);
        (result.correct ? sounds.correct : sounds.wrong)();
        dispatch({ type: "checked", result });
      } catch (e) {
        toast({ title: "Couldn't check answer", body: e instanceof ApiError ? e.message : undefined, tone: "error" });
        dispatch({ type: "checkFailed" });
      }
    },
    [state.attempt, exercise, toast],
  );

  const check = useCallback(() => state.response && submit(state.response), [state.response, submit]);
  const skip = useCallback(() => exercise && submit(skipResponse(exercise)), [exercise, submit]);
  const onContinue = useCallback(() => dispatch({ type: "continue" }), []);

  // Every exercise solved → ask the server to award XP and streak.
  useEffect(() => {
    if (state.phase !== "finishing" || !state.attempt) return;
    api
      .complete(state.attempt.attempt_id)
      .then((summary) => {
        dispatch({ type: "finished", summary });
        invalidate();
        summary.achievements.forEach((a) =>
          toast({ title: `Achievement unlocked: ${a.title}`, body: `Level ${a.tier} · ${a.reached_threshold ?? ""}`, tone: "success" }),
        );
      })
      .catch((e) => dispatch({ type: "failed", message: e instanceof ApiError ? e.message : "Couldn't save your lesson" }));
  }, [state.phase, state.attempt, invalidate, toast]);

  // Enter = Check / Continue (the classic keyboard flow).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || quitOpen || state.outOfHearts) return;
      if (state.phase === "answering" && state.response) {
        e.preventDefault();
        check();
      } else if (state.phase === "feedback") {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.phase, state.response, state.outOfHearts, quitOpen, check, onContinue]);

  const leave = async (to = "/learn/") => {
    if (state.attempt && state.phase !== "summary" && state.phase !== "streak") {
      await api.quit(state.attempt.attempt_id).catch(() => {});
    }
    invalidate();
    router.push(to);
  };

  const refill = async () => {
    setRefilling(true);
    try {
      const updated = await api.refillHearts();
      dispatch({ type: "refilled", hearts: updated.hearts.count });
      void refetchMe();
    } catch (e) {
      toast({ title: "Couldn't refill", body: e instanceof ApiError ? e.message : undefined, tone: "error" });
    } finally {
      setRefilling(false);
    }
  };

  // ------------------------------------------------------------------ render
  if (state.phase === "loading") return <PageSpinner label="Loading lesson" />;
  if (state.phase === "error")
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <Mascot mood="sad" size={130} />
        <h1 className="text-2xl font-black text-ink-strong">{state.error}</h1>
        <Button variant="secondary" onClick={() => router.push(practice ? "/practice/" : "/learn/")}>
          Back
        </Button>
      </div>
    );
  if (state.phase === "summary" && state.summary)
    return (
      <LessonComplete
        summary={state.summary}
        practice={practice}
        onContinue={() => (state.summary!.streak.extended ? dispatch({ type: "showStreak" }) : router.push("/learn/"))}
      />
    );
  if (state.phase === "streak" && state.summary)
    return <StreakExtended count={state.summary.streak.count} onContinue={() => router.push("/learn/")} />;

  const locked = state.phase !== "answering";
  const autoSubmit = exercise?.type === "match_pairs";

  return (
    <div className="flex min-h-screen flex-col">
      <LessonHeader
        progress={state.total ? state.solved / state.total : 0}
        hearts={state.hearts}
        showHearts={!practice}
        combo={state.combo}
        onQuit={() => setQuitOpen(true)}
      />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center px-4 py-8">
        {exercise && state.missed.includes(exercise.id) && state.phase === "answering" && (
          <p className="mb-3 text-sm font-black uppercase tracking-wider text-orange">Previous mistake</p>
        )}
        <AnimatePresence mode="wait">
          {exercise && (
            <motion.div
              key={state.turn}
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -40, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ExerciseView
                exercise={exercise}
                locked={locked}
                onChange={(response) => dispatch({ type: "respond", response })}
                onAutoSubmit={submit}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <LessonFooter
        canCheck={!!state.response}
        checking={state.phase === "checking"}
        feedback={state.feedback}
        turn={state.turn}
        hideCheck={autoSubmit && !state.feedback}
        onCheck={check}
        onSkip={skip}
        onContinue={onContinue}
      />
      <QuitModal open={quitOpen} onStay={() => setQuitOpen(false)} onQuit={() => leave()} />
      <OutOfHeartsModal
        open={state.outOfHearts && !practice}
        gems={me?.gems ?? 0}
        cost={me?.hearts.refill_cost ?? 350}
        busy={refilling}
        onRefill={refill}
        onPractice={() => leave("/lesson/?practice=1")}
        onQuit={() => leave()}
      />
    </div>
  );
}
