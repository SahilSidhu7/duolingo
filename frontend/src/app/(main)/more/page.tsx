import Link from "next/link";
import { Mascot } from "@/components/ui/Mascot";

const SOON = [
  { title: "Super Duolingo", body: "Unlimited hearts, no ads and personalized review." },
  { title: "Speaking & pronunciation", body: "Speech recognition exercises." },
  { title: "Friends", body: "Follow friends, send high-fives and join friend quests." },
  { title: "Guidebook", body: "Grammar tips and key phrases for every unit." },
  { title: "More languages", body: "Spanish, German, Japanese and more." },
];

export default function MorePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[28px] font-black text-ink-strong">More</h1>
      <div className="flex items-center gap-4 rounded-2xl border-2 border-line p-5">
        <Mascot mood="wave" size={90} />
        <p className="text-muted">These features are on the roadmap. Stay tuned!</p>
      </div>
      {SOON.map((s) => (
        <div key={s.title} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-line p-5">
          <div>
            <h2 className="text-lg font-black text-ink-strong">{s.title}</h2>
            <p className="text-muted">{s.body}</p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-lg bg-surface-2 px-3 py-1 text-xs font-black uppercase tracking-wider text-faint">Coming soon</span>
        </div>
      ))}
      <Link href="/settings/" className="text-center font-extrabold uppercase text-blue">
        Settings
      </Link>
    </div>
  );
}
