"use client";

import { Button } from "@/components/ui/Button";
import { GemIcon, HeartIcon } from "@/components/ui/Icons";
import { Mascot } from "@/components/ui/Mascot";
import { Modal } from "@/components/ui/Modal";

export function QuitModal({ open, onStay, onQuit }: { open: boolean; onStay: () => void; onQuit: () => void }) {
  return (
    <Modal open={open} onClose={onStay} sheet>
      <div className="flex flex-col items-center gap-4">
        <Mascot mood="sad" size={110} />
        <h2 className="text-2xl font-black text-ink-strong">Wait, don&apos;t leave yet!</h2>
        <p className="text-muted">If you stop now, this lesson&apos;s progress won&apos;t be saved.</p>
        <Button variant="secondary" full size="lg" onClick={onStay} autoFocus>
          Keep learning
        </Button>
        <button onClick={onQuit} className="font-extrabold uppercase tracking-wide text-red">
          End session
        </button>
      </div>
    </Modal>
  );
}

export function OutOfHeartsModal({
  open,
  gems,
  cost,
  busy,
  onRefill,
  onPractice,
  onQuit,
}: {
  open: boolean;
  gems: number;
  cost: number;
  busy: boolean;
  onRefill: () => void;
  onPractice: () => void;
  onQuit: () => void;
}) {
  return (
    <Modal open={open} sheet>
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <Mascot mood="sad" size={110} />
          <HeartIcon size={44} empty className="absolute -right-4 bottom-2" />
        </div>
        <h2 className="text-2xl font-black text-ink-strong">You ran out of hearts!</h2>
        <p className="text-muted">Refill your hearts to keep going, or practice to earn some back.</p>
        <Button variant="secondary" full size="lg" onClick={onRefill} disabled={busy || gems < cost}>
          Refill hearts <GemIcon size={20} /> {cost}
        </Button>
        {gems < cost && <p className="-mt-2 text-sm text-red">You need {cost - gems} more gems.</p>}
        <Button variant="outline" full onClick={onPractice}>
          Practice to earn hearts
        </Button>
        <button onClick={onQuit} className="font-extrabold uppercase tracking-wide text-faint">
          No thanks
        </button>
      </div>
    </Modal>
  );
}
