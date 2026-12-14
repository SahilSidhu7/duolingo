"use client";

import clsx from "clsx";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PageSpinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useAdvanceDay, useMe, useResetProgress, useUpdateSettings } from "@/hooks/queries";

const GOALS = [
  { xp: 10, label: "Casual" },
  { xp: 20, label: "Regular" },
  { xp: 30, label: "Serious" },
  { xp: 50, label: "Intense" },
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-3">
      <span className="text-lg text-ink-strong">{label}</span>
      <button
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={clsx("relative h-8 w-14 rounded-full transition-colors", on ? "bg-blue" : "bg-line")}
      >
        <span className={clsx("absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all", on ? "left-7" : "left-1")} />
      </button>
    </label>
  );
}

export default function SettingsPage() {
  const { data: me } = useMe();
  const update = useUpdateSettings();
  const advance = useAdvanceDay();
  const reset = useResetProgress();
  const toast = useToast();
  // null = untouched, show the saved name.
  const [draft, setDraft] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!me) return <PageSpinner />;
  const name = draft ?? me.display_name;
  const setName = setDraft;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[28px] font-black text-ink-strong">Settings</h1>

      <section className="rounded-2xl border-2 border-line p-5">
        <h2 className="mb-3 text-xl font-black text-ink-strong">Profile</h2>
        <label className="mb-1 block text-sm font-extrabold uppercase text-muted">Name</label>
        <div className="flex gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            className="min-w-0 flex-1 rounded-xl border-2 border-line bg-surface-2 px-4 py-2 text-lg text-ink-strong outline-none focus:border-sel-line"
          />
          <Button
            variant="secondary"
            disabled={!name.trim() || name === me.display_name}
            onClick={() =>
              update.mutate(
                { display_name: name },
                { onSuccess: () => { setDraft(null); toast({ title: "Saved!", tone: "success" }); } },
              )
            }
          >
            Save
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-line p-5">
        <h2 className="mb-1 text-xl font-black text-ink-strong">Daily goal</h2>
        <p className="mb-4 text-muted">How much XP do you want to earn each day?</p>
        <div className="flex flex-col gap-2">
          {GOALS.map((g) => (
            <button
              key={g.xp}
              onClick={() => update.mutate({ daily_goal_xp: g.xp })}
              className={clsx(
                "tile flex items-center justify-between rounded-2xl px-5 py-3 text-lg",
                me.daily_goal.goal === g.xp ? "border-sel-line bg-sel-bg text-sel-ink" : "text-ink-strong",
              )}
            >
              <span className="font-extrabold">{g.label}</span>
              <span className="text-muted">{g.xp} XP per day</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border-2 border-line p-5">
        <h2 className="mb-1 text-xl font-black text-ink-strong">Preferences</h2>
        <Toggle label="Sound effects" on={me.settings.sound_effects} onChange={(v) => update.mutate({ sound_effects: v })} />
        <Toggle label="Dark mode" on={me.settings.dark_mode} onChange={(v) => update.mutate({ dark_mode: v })} />
        <Toggle
          label="Motivational messages"
          on={me.settings.motivational_messages}
          onChange={(v) => update.mutate({ motivational_messages: v })}
        />
      </section>

      <section className="rounded-2xl border-2 border-dashed border-line p-5">
        <h2 className="mb-1 text-xl font-black text-ink-strong">Time travel (demo tools)</h2>
        <p className="mb-4 text-muted">
          Simulate the passing of days to test streaks, daily goals and heart regeneration. Simulated date:{" "}
          <span className="whitespace-nowrap font-extrabold text-ink-strong">{me.today}</span>
          {me.day_offset > 0 && ` (+${me.day_offset} day${me.day_offset > 1 ? "s" : ""})`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={advance.isPending}
            onClick={() =>
              advance.mutate(undefined, {
                onSuccess: (m) => toast({ title: `It's now ${m.today}`, body: `Streak: ${m.streak.count} · Hearts: ${m.hearts.count}` }),
              })
            }
          >
            Simulate next day
          </Button>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            Reset progress
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-line p-5 opacity-70">
        <h2 className="text-xl font-black text-ink-strong">Account, notifications & privacy</h2>
        <p className="text-muted">Coming soon</p>
      </section>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)}>
        <h2 className="mb-2 text-2xl font-black text-ink-strong">Reset all progress?</h2>
        <p className="mb-6 text-muted">The demo learner goes back to its starting state: a 6-day streak and a few levels done.</p>
        <Button
          variant="danger"
          full
          onClick={() =>
            reset.mutate(undefined, {
              onSuccess: () => {
                setConfirmReset(false);
                toast({ title: "Progress reset", tone: "success" });
              },
            })
          }
        >
          Reset
        </Button>
        <button className="mt-3 font-extrabold uppercase text-muted" onClick={() => setConfirmReset(false)}>
          Cancel
        </button>
      </Modal>
    </div>
  );
}
