"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Flag, FlameIcon, GemIcon, HeartIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/Toast";
import { useCourses, useMe, useRefillHearts, useSwitchCourse } from "@/hooks/queries";
import { ApiError } from "@/lib/api";
import { useCountdown } from "@/hooks/useCountdown";

type Panel = "course" | "streak" | "gems" | "hearts" | null;

/** Streak / gems / hearts / course flag, each with a hover-or-tap popover. */
export function TopStats({ className }: { className?: string }) {
  const { data: me } = useMe();
  const [open, setOpen] = useState<Panel>(null);
  const ref = useRef<HTMLDivElement>(null);
  // Touch taps also fire mouseenter; remember the real pointer so a tap toggles
  // the panel instead of hover-opening it and then click-closing it.
  const pointer = useRef<string>("mouse");

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!me) return <div className={clsx("h-12", className)} />;

  // Panels are anchored to the whole bar, not to their icon: the left icons open
  // left-aligned and the right icons right-aligned, so a panel never hangs past
  // the bar's edge (where the page column would clip it).
  const item = (key: Exclude<Panel, null>, content: React.ReactNode, label: string, side: "left" | "right") => (
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(key)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(null)}
    >
      <button
        aria-label={label}
        aria-expanded={open === key}
        onPointerDown={(e) => (pointer.current = e.pointerType)}
        onClick={() => setOpen(pointer.current === "mouse" ? key : open === key ? null : key)}
        className="flex h-11 items-center gap-2 rounded-xl px-2 text-[17px] font-extrabold hover:bg-surface-2"
      >
        {content}
      </button>
      {open === key && (
        // Phones: a full-width sheet under the top bar, so no panel hangs off-screen.
        <div
          className={clsx(
            "fixed inset-x-3 top-14 z-30 pt-2 md:absolute md:inset-x-auto md:top-full md:w-[340px] md:max-w-full",
            side === "left" ? "md:left-0" : "md:right-0",
          )}
        >
          <div className="rounded-2xl border-2 border-line bg-bg p-5 shadow-xl">
            {key === "course" && <CoursePanel />}
            {key === "streak" && <StreakPanel />}
            {key === "gems" && <GemsPanel />}
            {key === "hearts" && <HeartsPanel />}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={ref} className={clsx("relative flex items-center justify-between gap-1", className)}>
      {item("course", <Flag code={me.active_course?.flag ?? "fr"} size={32} />, "Courses", "left")}
      {item(
        "streak",
        <>
          <FlameIcon size={26} active={me.streak.active_today} />
          <span className={me.streak.active_today ? "text-orange" : "text-faint"}>{me.streak.count}</span>
        </>,
        "Streak",
        "left",
      )}
      {item(
        "gems",
        <>
          <GemIcon size={26} />
          <span className="text-blue">{me.gems}</span>
        </>,
        "Gems",
        "right",
      )}
      {item(
        "hearts",
        <>
          <HeartIcon size={26} />
          <span className="text-red">{me.hearts.count}</span>
        </>,
        "Hearts",
        "right",
      )}
    </div>
  );
}

function CoursePanel() {
  const { data: courses } = useCourses();
  const switchCourse = useSwitchCourse();
  return (
    <div className="text-left">
      <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">My courses</p>
      <div className="flex flex-col gap-2">
        {courses?.map((c) => (
          <button
            key={c.id}
            onClick={() => !c.active && switchCourse.mutate(c.id)}
            className={clsx(
              "flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-left",
              c.active ? "border-sel-line bg-sel-bg text-sel-ink" : "border-line hover:bg-surface-2",
            )}
          >
            <Flag code={c.flag} size={36} />
            <div>
              <p className="font-extrabold">{c.title}</p>
              <p className="text-xs text-muted">
                {c.from_lang === "en" ? "for English speakers" : "pour les francophones"}
                {!c.enrolled && " · Add course"}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function StreakPanel() {
  const { data: me } = useMe();
  if (!me) return null;
  const s = me.streak;
  return (
    <div className="flex items-center gap-4 text-left">
      <FlameIcon size={64} active={s.active_today} />
      <div>
        <p className="text-xl font-black text-ink-strong">{s.count} day streak</p>
        <p className="text-sm text-muted">
          {s.active_today ? "You've extended your streak today. See you tomorrow!" : "Do a lesson today to extend your streak!"}
        </p>
        <p className="mt-2 text-xs font-bold text-muted">
          Longest: {s.longest} days · Freezes: {s.freezes}
        </p>
      </div>
    </div>
  );
}

function GemsPanel() {
  const { data: me } = useMe();
  return (
    <div className="flex items-center gap-4 text-left">
      <GemIcon size={56} />
      <div>
        <p className="text-xl font-black text-ink-strong">{me?.gems} Gems</p>
        <p className="text-sm text-muted">You earn gems by completing lessons and opening chests.</p>
        <Link href="/shop/" className="mt-2 inline-block text-sm font-extrabold uppercase text-blue">
          Go to shop
        </Link>
      </div>
    </div>
  );
}

function HeartsPanel() {
  const { data: me } = useMe();
  const refill = useRefillHearts();
  const toast = useToast();
  const countdown = useCountdown(me?.hearts.next_heart_at ?? null, me?.day_offset);
  if (!me) return null;
  const h = me.hearts;
  const full = h.count >= h.max;
  return (
    <div className="text-center">
      <p className="text-xl font-black text-ink-strong">Hearts</p>
      <div className="my-3 flex justify-center gap-1">
        {Array.from({ length: h.max }, (_, i) => (
          <HeartIcon key={i} size={36} empty={i >= h.count} />
        ))}
      </div>
      <p className="mb-4 text-sm text-muted">
        {full ? "You have full hearts. Keep on learning!" : `Next heart in ${countdown}`}
      </p>
      {!full && (
        <Button
          variant="secondary"
          full
          disabled={me.gems < h.refill_cost || refill.isPending}
          onClick={() =>
            refill.mutate(undefined, {
              onError: (e) => toast({ title: "Couldn't refill", body: e instanceof ApiError ? e.message : undefined, tone: "error" }),
            })
          }
        >
          Refill <GemIcon size={18} /> {h.refill_cost}
        </Button>
      )}
      {!full && (
        <Link href="/practice/" className="mt-2 block text-sm font-extrabold uppercase text-blue">
          Practice to earn hearts
        </Link>
      )}
    </div>
  );
}
