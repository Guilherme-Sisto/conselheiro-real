"use client";
import { useEffect, useMemo, useState } from "react";

function weekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  const wk = String(weekNo).padStart(2, "0");
  return `${date.getUTCFullYear()}-W${wk}`;
}

export default function PetBadges() {
  const wk = useMemo(() => weekKey(), []);
  const [hasWeekly, setHasWeekly] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const val = localStorage.getItem(`cr:badge:weekly:${wk}`);
        setHasWeekly(!!val);
      } catch {
        setHasWeekly(false);
      }
    };
    load();
    const onUpdate = () => load();
    window.addEventListener('cr:badges:update' as any, onUpdate);
    window.addEventListener('storage', onUpdate as any);
    window.addEventListener('visibilitychange', onUpdate);
    return () => {
      window.removeEventListener('cr:badges:update' as any, onUpdate);
      window.removeEventListener('storage', onUpdate as any);
      window.removeEventListener('visibilitychange', onUpdate);
    };
  }, [wk]);

  if (!hasWeekly) return null;

  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-900 shadow-sm border border-amber-200">
        <span>🏆</span>
        <span className="text-xs font-medium">Troféu semanal</span>
      </div>
    </div>
  );
}
