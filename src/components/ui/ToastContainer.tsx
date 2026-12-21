"use client";

import React from "react";
import { useStore } from "@/context/StoreContext";

export function ToastContainer() {
  const { toasts } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => {
        const style =
          t.type === "success"
            ? "bg-emerald-800 text-white"
            : t.type === "error"
            ? "bg-rose-700 text-white"
            : "bg-obsidian text-white";
        return (
          <div
            key={t.id}
            className={`animate-in-soft pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-xs font-medium shadow-lg ${style}`}
          >
            {t.text}
          </div>
        );
      })}
    </div>
  );
}
