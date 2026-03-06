"use client";
import { useEffect, useMemo, useState } from "react";

export default function Badges({ userId }: { userId: string }) {
  const [streak, setStreak] = useState(0);
  const [earned, setEarned] = useState(false);

  useEffect(() => {
    const s = Number(localStorage.getItem(`cr:streak:${userId}`) || 0);
    setStreak(Number.isFinite(s) ? s : 0);
    setEarned((Number.isFinite(s) ? s : 0) >= 7);
    const handler = () => {
      const s2 = Number(localStorage.getItem(`cr:streak:${userId}`) || 0);
      setStreak(Number.isFinite(s2) ? s2 : 0);
      setEarned((Number.isFinite(s2) ? s2 : 0) >= 7);
    };
    window.addEventListener("storage", handler as any);
    window.addEventListener("visibilitychange", handler);
    return () => {
      window.removeEventListener("storage", handler as any);
      window.removeEventListener("visibilitychange", handler);
    };
  }, [userId]);

  const items = useMemo(() => [
    { id: "streak7", label: "7 dias seguidos", desc: "Disciplina de ouro", target: 7, color: "from-yellow-300 to-yellow-500", emoji: "🏅" },
    { id: "streak14", label: "14 dias seguidos", desc: "Mestre do hábito", target: 14, color: "from-emerald-300 to-emerald-500", emoji: "🌟" },
  ], []);

  return (
    <div className="mt-5 rounded-lg border bg-white p-4 shadow-sm">
      <div className="text-stone-700 font-medium">Badges</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {items.map(b => {
          const has = streak >= b.target;
          return (
            <div key={b.id} className={`flex items-center gap-3 rounded-md border p-3 ${has ? 'bg-white border-transparent shadow [background:linear-gradient(white,white),linear-gradient(to_right,var(--grad))] [background-clip:padding-box, border-box] [border:1px_solid_transparent]' : ''}`} style={has ? ({['--grad' as any]: `var(--tw-gradient-stops)`}): undefined}>
              <div className={`grid h-11 w-11 place-items-center rounded-full ${has ? 'text-white' : 'text-stone-700'} bg-gradient-to-br ${has ? b.color : 'from-stone-200 to-stone-300'}`}>
                {has ? b.emoji : '☆'}
              </div>
              <div>
                <div className="text-sm font-medium text-stone-800">{b.label}</div>
                <div className="text-xs text-stone-600">{b.desc} • {Math.min(streak, b.target)}/{b.target}</div>
              </div>
            </div>
          );
        })}
      </div>
      {earned && (
        <div className="mt-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          Parabéns! Você conquistou uma badge. Mantenha o ritmo!
        </div>
      )}
    </div>
  );
}
