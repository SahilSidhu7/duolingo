"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { useMe } from "@/hooks/queries";
import { setSoundEnabled } from "@/lib/sound";

/** Keeps theme + sound in sync with the learner's persisted settings. */
function SettingsSync() {
  const { data: me } = useMe();
  useEffect(() => {
    if (!me) return;
    const dark = me.settings.dark_mode;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("lingo-theme", dark ? "dark" : "light");
    setSoundEnabled(me.settings.sound_effects);
  }, [me]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <SettingsSync />
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
