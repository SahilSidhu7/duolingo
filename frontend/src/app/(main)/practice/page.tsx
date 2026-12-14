"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { HeartIcon, NavPractice } from "@/components/ui/Icons";
import { Mascot } from "@/components/ui/Mascot";
import { useMe } from "@/hooks/queries";

export default function PracticePage() {
  const { data: me } = useMe();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[28px] font-black text-ink-strong">Practice Hub</h1>
      {/* Phones stack the icon above the text so the button keeps one line. */}
      <div className="flex flex-col items-start gap-4 rounded-2xl border-2 border-line p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
        <NavPractice size={72} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-black text-ink-strong">Mistakes review</h2>
          <p className="mb-4 text-muted">
            Practice the exercises you got wrong and words from completed levels. Practice never costs hearts — and earns
            you one back!
          </p>
          <Link href="/lesson/?practice=1">
            <Button variant="secondary" className="whitespace-nowrap">
              Start practice +5 XP
            </Button>
          </Link>
        </div>
      </div>
      {me && me.hearts.count < me.hearts.max && (
        <div className="flex items-center gap-3 rounded-2xl bg-bad-bg p-4 text-red-dark">
          <HeartIcon size={32} />
          <p>
            You have {me.hearts.count} of {me.hearts.max} hearts. Each practice session restores one.
          </p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {["Listening practice", "Speaking practice"].map((t) => (
          <div key={t} className="rounded-2xl border-2 border-line p-5 opacity-70">
            <h3 className="font-black text-ink-strong">{t}</h3>
            <p className="text-sm text-muted">Coming soon</p>
          </div>
        ))}
      </div>
      <div className="flex justify-center pt-4">
        <Mascot mood="think" size={120} />
      </div>
    </div>
  );
}
