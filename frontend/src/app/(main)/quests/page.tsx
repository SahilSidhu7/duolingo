"use client";

import { QuestList } from "@/components/layout/RightRail";
import { Mascot } from "@/components/ui/Mascot";

export default function QuestsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between rounded-2xl bg-purple p-6 text-white">
        <div>
          <h1 className="text-[26px] font-black">Daily Quests</h1>
          <p className="opacity-90">Complete quests every day to stay on track. They reset at midnight.</p>
        </div>
        <Mascot mood="cheer" size={100} />
      </div>
      <div className="rounded-2xl border-2 border-line p-6">
        <QuestList />
      </div>
      <div className="rounded-2xl border-2 border-line p-6 opacity-70">
        <h2 className="font-black text-ink-strong">Friends Quests</h2>
        <p className="text-muted">Team up with a friend to complete quests together. Coming soon!</p>
      </div>
    </div>
  );
}
