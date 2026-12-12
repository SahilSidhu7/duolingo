"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { GemIcon, HeartIcon, SnowflakeIcon } from "@/components/ui/Icons";
import { PageSpinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useInvalidateProgress, useShop } from "@/hooks/queries";
import { api, ApiError } from "@/lib/api";
import type { ShopItem } from "@/lib/types";

const ICONS: Record<string, React.ReactNode> = {
  heart: <HeartIcon size={64} />,
  freeze: <SnowflakeIcon size={64} />,
};

export default function ShopPage() {
  const { data } = useShop();
  const toast = useToast();
  const invalidate = useInvalidateProgress();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  if (!data) return <PageSpinner />;

  const buy = async (item: ShopItem) => {
    setBusy(item.key);
    try {
      await api.purchase(item.key);
      toast({ title: `Purchased ${item.title}!`, icon: <GemIcon size={28} />, tone: "success" });
      await qc.invalidateQueries({ queryKey: ["shop"] });
      invalidate();
    } catch (e) {
      toast({ title: "Purchase failed", body: e instanceof ApiError ? e.message : undefined, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-black text-ink-strong">Shop</h1>
        <span className="flex items-center gap-2 text-lg font-black text-blue">
          <GemIcon size={28} /> {data.gems}
        </span>
      </div>
      <p className="-mt-4 text-muted">Gems are earned in lessons and chests. Real purchases are not available in this demo.</p>
      <h2 className="border-b-2 border-line pb-2 text-xl font-black text-ink-strong">Power-ups</h2>
      {data.items.map((item) => (
        <div key={item.key} className="flex items-center gap-3 border-b-2 border-line pb-6 sm:gap-5">
          <div className="shrink-0">{ICONS[item.icon]}</div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-black text-ink-strong">{item.title}</h3>
            <p className="text-muted">{item.description}</p>
            {item.max !== undefined && (
              <p className="text-sm font-bold text-sel-ink">
                {item.owned} / {item.max} equipped
              </p>
            )}
          </div>
          <Button variant="outline" className="shrink-0 whitespace-nowrap" disabled={!item.available || busy === item.key || data.gems < item.cost} onClick={() => buy(item)}>
            {item.available ? (
              <>
                <span className="hidden sm:inline">Get for:</span> <GemIcon size={18} /> <span className="text-blue">{item.cost}</span>
              </>
            ) : (
              "Full"
            )}
          </Button>
        </div>
      ))}
      <div className="rounded-2xl border-2 border-line bg-gradient-to-br from-purple/15 to-blue/15 p-6">
        <h2 className="text-xl font-black text-ink-strong">Super Duolingo</h2>
        <p className="text-muted">Unlimited hearts, no ads, and more. Subscriptions are coming soon.</p>
      </div>
    </div>
  );
}
