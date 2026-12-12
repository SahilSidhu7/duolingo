"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useState } from "react";

type Toast = { id: number; title: string; body?: string; icon?: React.ReactNode; tone?: "default" | "success" | "error" };

const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export const useToast = () => useContext(ToastCtx);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = nextId++;
    setToasts((all) => [...all, { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ y: -40, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className={
                "pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border-2 border-b-4 bg-bg px-4 py-3 shadow-lg " +
                (t.tone === "error" ? "border-red" : t.tone === "success" ? "border-green" : "border-line")
              }
            >
              {t.icon && <div className="shrink-0">{t.icon}</div>}
              <div>
                <p className="font-extrabold text-ink-strong">{t.title}</p>
                {t.body && <p className="text-sm text-muted">{t.body}</p>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
