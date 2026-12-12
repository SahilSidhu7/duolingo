"use client";

import confetti from "canvas-confetti";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { BoltIcon, FlameIcon, TargetIcon } from "@/components/ui/Icons";
import { Mascot } from "@/components/ui/Mascot";
import { sounds } from "@/lib/sound";
import type { LessonSummary } from "@/lib/types";

function StatBox({ label, value, color, icon, delay }: { label: string; value: string; color: string; icon: React.ReactNode; delay: number }) {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: 300, damping: 22 }}
      className="w-full max-w-[150px] overflow-hidden rounded-2xl border-2"
      style={{ borderColor: color, background: color }}
    >
      <p className="py-1 text-center text-xs font-black uppercase tracking-wider text-white">{label}</p>
      <div className="flex items-center justify-center gap-2 rounded-xl bg-bg py-4 text-xl font-black" style={{ color }}>
        {icon}
        {value}
      </div>
    </motion.div>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  return `${m}:${(seconds % 60).toString().padStart(2, "0")}`;
}

export function LessonComplete({ summary, practice, onContinue }: { summary: LessonSummary; practice: boolean; onContinue: () => void }) {
  useEffect(() => {
    sounds.complete();
    const end = Date.now() + 900;
    const frame = () => {
      confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: ["#58CC02", "#FFC800", "#1CB0F6", "#FF4B4B", "#CE82FF"] });
      confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: ["#58CC02", "#FFC800", "#1CB0F6", "#FF4B4B", "#CE82FF"] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, []);

  const title = practice ? "Practice complete!" : summary.perfect ? "Perfect lesson!" : "Lesson complete!";
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 15 }}>
          <Mascot mood="cheer" size={170} />
        </motion.div>
        <h1 className="text-3xl font-black text-gold-dark sm:text-4xl">{title}</h1>
        {summary.daily_goal.reached_now && (
          <p className="rounded-xl bg-sel-bg px-4 py-2 text-sel-ink">You reached your daily goal of {summary.daily_goal.goal} XP!</p>
        )}
        {summary.skill?.completed_now && <p className="text-muted">You completed “{summary.skill.title}”. The next level is unlocked!</p>}
        <div className="flex w-full justify-center gap-3 sm:gap-4">
          <StatBox label="Total XP" value={String(summary.xp_earned)} color="#FFC800" icon={<BoltIcon size={22} />} delay={0.2} />
          <StatBox
            label={summary.accuracy >= 90 ? "Amazing" : summary.accuracy >= 70 ? "Good" : "Accuracy"}
            value={`${summary.accuracy}%`}
            color="#58CC02"
            icon={<TargetIcon size={22} />}
            delay={0.35}
          />
          <StatBox
            label={summary.duration_seconds < 120 ? "Speedy" : "Committed"}
            value={formatTime(summary.duration_seconds)}
            color="#1CB0F6"
            icon={<span>⏱</span>}
            delay={0.5}
          />
        </div>
        {summary.gems_earned > 0 && <p className="font-extrabold text-blue">+{summary.gems_earned} gems</p>}
      </div>
      <div className="border-t-2 border-line">
        <div className="mx-auto flex max-w-[1000px] justify-end px-4 py-6">
          <Button size="lg" className="w-full sm:w-auto sm:min-w-[150px]" onClick={onContinue} autoFocus>
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function StreakExtended({ count, onContinue }: { count: number; onContinue: () => void }) {
  const [shown, setShown] = useState(Math.max(0, count - 1));
  useEffect(() => {
    const t = setTimeout(() => setShown(count), 700);
    return () => clearTimeout(t);
  }, [count]);
  const today = (new Date().getDay() + 6) % 7;
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
        <motion.div
          initial={{ scale: 0.3, rotate: -10 }}
          animate={{ scale: [0.3, 1.15, 1], rotate: 0 }}
          transition={{ duration: 0.8 }}
        >
          <FlameIcon size={170} />
        </motion.div>
        <motion.p key={shown} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[96px] font-black leading-none text-orange">
          {shown}
        </motion.p>
        <p className="text-3xl font-black text-orange">day streak!</p>
        <div className="mt-4 rounded-2xl border-2 border-line p-4">
          <div className="flex gap-3">
            {DAYS.map((d, i) => {
              const daysAgo = today - i;
              const filled = daysAgo >= 0 && daysAgo < count;
              return (
                <div key={d} className="flex flex-col items-center gap-1">
                  <span className={"text-sm font-extrabold " + (i === today ? "text-orange" : "text-faint")}>{d}</span>
                  <span
                    className={"flex h-8 w-8 items-center justify-center rounded-full " + (filled ? "bg-orange text-white" : "bg-line")}
                  >
                    {filled && "✓"}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 max-w-xs text-muted">Practice each day so your streak won&apos;t reset!</p>
        </div>
      </div>
      <div className="border-t-2 border-line">
        <div className="mx-auto flex max-w-[1000px] justify-end px-4 py-6">
          <Button size="lg" className="w-full sm:w-auto sm:min-w-[150px]" onClick={onContinue} autoFocus>
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
