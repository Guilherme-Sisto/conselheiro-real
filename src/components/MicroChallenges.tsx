"use client";
import { useEffect, useMemo, useState } from "react";

function weekKey(d = new Date()) {
  // ISO week key: YYYY-Www
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  const wk = String(weekNo).padStart(2, "0");
  return `${date.getUTCFullYear()}-W${wk}`;
}

export default function MicroChallenges({ userId }: { userId: string }) {
  const wk = weekKey();
  const key = `cr:challenge:${userId}:${wk}:count`;
  const target = 10;
  const [count, setCount] = useState(0);

  useEffect(() => {
    const load = () => setCount(Number(localStorage.getItem(key) || 0));
    load();
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) load();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("visibilitychange", load);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("visibilitychange", load);
    };
  }, [key]);

  const pct = useMemo(() => Math.min(100, Math.round((count / target) * 100)), [count]);

  // Award weekly trophy when target reached
  useEffect(() => {
    if (count >= target) {
      try {
        const trophyKey = `cr:badge:weekly:${wk}`;
        if (!localStorage.getItem(trophyKey)) {
          localStorage.setItem(trophyKey, '1');
          window.dispatchEvent(new Event('cr:badges:update' as any));
        }
      } catch {}
    }
  }, [count, target, wk]);

  return (
    <div className="mt-5 rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-stone-600">Desafio da semana</div>
          <div className="text-sm text-stone-700">Registrar {target} transações nesta semana</div>
        </div>
        <div className="text-stone-800 text-sm">{count}/{target}</div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded bg-stone-200">
        <div className="h-full bg-green-600" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 text-xs text-stone-500">Dica: use o botão flutuante para registrar rapidamente.</div>
    </div>
  );
}
