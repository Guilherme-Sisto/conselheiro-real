"use client";
import { useEffect, useMemo, useState } from "react";

function dateKey(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isYesterday(today: Date, otherISO: string) {
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  return dateKey(y) === otherISO;
}

export default function Streak({ userId }: { userId: string }) {
  const [streak, setStreak] = useState(0);
  const [lastDay, setLastDay] = useState<string | null>(null);

  const goal = 7;
  const progressPct = useMemo(() => Math.min(100, Math.round((streak / goal) * 100)), [streak]);

  useEffect(() => {
    const s = Number(localStorage.getItem(`cr:streak:${userId}`) || 0);
    const ld = localStorage.getItem(`cr:lastAction:${userId}`);
    setStreak(Number.isFinite(s) ? s : 0);
    setLastDay(ld);
  }, [userId]);

  // Recompute on visibility change (in case another page updated streak)
  useEffect(() => {
    const handler = () => {
      const s = Number(localStorage.getItem(`cr:streak:${userId}`) || 0);
      setStreak(Number.isFinite(s) ? s : 0);
      setLastDay(localStorage.getItem(`cr:lastAction:${userId}`));
    };
    window.addEventListener("visibilitychange", handler);
    window.addEventListener("storage", handler as any);
    return () => {
      window.removeEventListener("visibilitychange", handler);
      window.removeEventListener("storage", handler as any);
    };
  }, [userId]);

  const todayISO = dateKey();
  const onCatchUp = () => {
    // Helper for UX demo: if user não registrou hoje, sugere registrar agora
    window.location.href = "/transacoes";
  };

  const message = useMemo(() => {
    if (!lastDay) return "Comece hoje seu streak com uma primeira anotação!";
    if (lastDay === todayISO) return "Excelente! Você está mantendo o foco diário.";
    if (isYesterday(new Date(), lastDay)) return "Quase lá! Registre hoje para seguir no ritmo.";
    return "Vamos retomar? Um registro hoje recomeça seu streak.";
  }, [lastDay, todayISO]);

  return (
    <div className="mt-5 rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-stone-600">Streak diário</div>
          <div className="mt-1 text-2xl font-bold text-stone-900">{streak} dia(s)</div>
        </div>
        <button onClick={onCatchUp} className="rounded-md border px-3 py-1 text-sm bg-white text-stone-800 hover:bg-stone-50">Registrar agora</button>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded bg-stone-200">
        <div className="h-full bg-green-600" style={{ width: `${progressPct}%` }} />
      </div>
      <div className="mt-2 text-sm text-stone-600">Meta semanal: {streak}/{goal}. {message}</div>
    </div>
  );
}
