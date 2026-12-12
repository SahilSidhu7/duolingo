"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { CheckIcon, CloseIcon } from "@/components/ui/Icons";
import type { AnswerResult } from "@/lib/types";

const PRAISE = ["Nice!", "Great job!", "Amazing!", "Excellent!", "Correct!", "You got it!"];

/** Bottom bar: Skip/Check while answering, the green/red feedback bar after checking. */
export function LessonFooter({
  canCheck,
  checking,
  feedback,
  turn,
  hideCheck,
  onCheck,
  onSkip,
  onContinue,
}: {
  canCheck: boolean;
  checking: boolean;
  feedback: AnswerResult | null;
  turn: number;
  hideCheck: boolean;
  onCheck: () => void;
  onSkip: () => void;
  onContinue: () => void;
}) {
  const ok = feedback?.correct;
  return (
    <footer
      className={clsx(
        "relative border-t-2 transition-colors duration-200",
        !feedback && "border-line",
        feedback && (ok ? "border-transparent bg-ok-bg" : "border-transparent bg-bad-bg"),
      )}
    >
      <div className="mx-auto flex min-h-[140px] max-w-[1000px] flex-col justify-center gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <AnimatePresence mode="wait">
          {feedback ? (
            <motion.div
              key="fb"
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className="flex items-center gap-4"
            >
              <div
                className={clsx(
                  "hidden h-20 w-20 shrink-0 items-center justify-center rounded-full bg-bg sm:flex",
                  ok ? "text-green" : "text-red",
                )}
              >
                {ok ? <CheckIcon size={44} color="#58CC02" /> : <CloseIcon size={40} />}
              </div>
              <div className={ok ? "text-green-dark" : "text-red-dark"}>
                <p className="text-2xl font-black">
                  {ok ? (feedback.note ? "Good job!" : PRAISE[turn % PRAISE.length]) : "Correct solution:"}
                </p>
                {!ok && feedback.solution && <p className="text-lg">{feedback.solution}</p>}
                {ok && feedback.note && (
                  <p className="text-lg">
                    {feedback.note}
                    {feedback.solution && <span className="block text-base opacity-80">{feedback.solution}</span>}
                  </p>
                )}
              </div>
            </motion.div>
          ) : (
            <div key="skip" className="hidden sm:block">
              {!hideCheck && (
                <Button variant="outline" className="!text-faint" onClick={onSkip} disabled={checking}>
                  Skip
                </Button>
              )}
            </div>
          )}
        </AnimatePresence>
        {feedback ? (
          <Button variant={ok ? "primary" : "danger"} size="lg" className="sm:min-w-[150px]" onClick={onContinue} autoFocus>
            {ok ? "Continue" : "Got it"}
          </Button>
        ) : (
          !hideCheck && (
            <Button size="lg" className="sm:min-w-[150px]" disabled={!canCheck || checking} onClick={onCheck}>
              Check
            </Button>
          )
        )}
      </div>
    </footer>
  );
}
