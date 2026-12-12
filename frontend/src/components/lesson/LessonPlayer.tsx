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
import { gradeLocally } from "@/lib/grading";
import { sounds } from "@/lib/sound";
import type { ExerciseResponse, LessonSummary } from "@/lib/types";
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
  // Answers are graded instantly in the browser, then recorded on the server one at a
  // time through this chain, so the server always sees them in order.
  const sync = useRef<Promise<unknown>>(Promise.resolve());
  // Started as soon as the last exercise is solved, so the summary is usually ready
  // by the time the learner presses Continue.
  const completion = useRef<Promise<LessonSummary> | null>(null);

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

  const record = useCallback(
    (attemptId: number, exerciseId: number, response: ExerciseResponse, localCorrect: boolean) => {
      const send = async () => {
        for (let tries = 0; ; tries++) {
          try {
            return await api.answer(attemptId, exerciseId, response);
          } catch (e) {
            // Retry network blips; a real API error (4xx) won't fix itself.
            if (tries >= 2 || (e instanceof ApiError && e.status < 500)) throw e;
            await new Promise((r) => setTimeout(r, 600 * (tries + 1)));
          }
        }
      };
      sync.current = sync.current.then(send).then(
        (server) => {
          if (server.correct !== localCorrect) dispatch({ type: "synced", hearts: server.hearts });
        },
        (e) => {
          dispatch({ type: "failed", message: e instanceof ApiError ? e.message : "Couldn't save your answers" });
          throw e;
        },
      );
      sync.current.catch(() => {}); // surfaced through the "failed" phase above
    },
    [],
  );

  const submit = useCallback(
    (response: ExerciseResponse) => {
      if (!state.attempt || !exercise || state.phase !== "answering") return;
      const local = gradeLocally(exercise, response);
      const lessonMode = state.attempt.mode === "lesson";
      const hearts = lessonMode && !local.correct ? Math.max(0, state.hearts - 1) : state.hearts;
      (local.correct ? sounds.correct : sounds.wrong)();
      dispatch({
        type: "checked",
        result: { ...local, hearts, next_heart_at: null, out_of_hearts: lessonMode && hearts <= 0 },
      });
      const attemptId = state.attempt.attempt_id;
      record(attemptId, exercise.id, response, local.correct);
      if (local.correct && state.queue.length === 1) {
        completion.current = sync.current.then(() => api.complete(attemptId));
        completion.current.catch(() => {}); // handled when the summary is shown
      }
    },
    [state.attempt, state.phase, state.hearts, state.queue.length, exercise, record],
  );

  const check = useCallback(() => state.response && submit(state.response), [state.response, submit]);
  const skip = useCallback(() => exercise && submit(skipResponse(exercise)), [exercise, submit]);
  const onContinue = useCallback(() => dispatch({ type: "continue" }), []);

  // Every exercise solved → ask the server to award XP and streak.
  useEffect(() => {
    if (state.phase !== "finishing" || !state.attempt) return;
    const attemptId = state.attempt.attempt_id;
    (completion.current ?? sync.current.then(() => api.complete(attemptId)))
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
      const attemptId = state.attempt.attempt_id;
      // Let pending answers land first so hearts are right, but don't block navigation.
      void sync.current
        .catch(() => {})
        .then(() => api.quit(attemptId))
        .catch(() => {})
        .finally(invalidate);
    } else {
      invalidate();
    }
    router.push(to);
  };

  const refill = async () => {
    setRefilling(true);
    try {
      await sync.current; // the server must have recorded the lost hearts before refilling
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
