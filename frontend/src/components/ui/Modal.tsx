"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";

export function Modal({
  open,
  onClose,
  children,
  sheet = false,
}: {
  open: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  /** Bottom sheet on mobile (the lesson "quit" dialog style). */
  sheet?: boolean;
}) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={"fixed inset-0 z-50 flex justify-center bg-black/50 " + (sheet ? "items-end sm:items-center" : "items-center p-4")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal
            onClick={(e) => e.stopPropagation()}
            initial={sheet ? { y: 80, opacity: 0 } : { scale: 0.85, opacity: 0 }}
            animate={sheet ? { y: 0, opacity: 1 } : { scale: 1, opacity: 1 }}
            exit={sheet ? { y: 80, opacity: 0 } : { scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={
              "w-full bg-bg p-6 text-center " + (sheet ? "max-w-xl rounded-t-3xl sm:rounded-3xl" : "max-w-md rounded-3xl")
            }
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
