"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

const BASE_COST = 10;
const GROWTH = 1.55;

const LS = {
  level: "cr:prog:level",
  xp: "cr:prog:xp",
  lastUp: "cr:prog:lastLevelUpAt",
};

type Props = { className?: string; size?: number; stacked?: boolean };

export default function LevelPet({ className = "", size = 360, stacked = false }: Props) {
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [justLeveled, setJustLeveled] = useState(false);
  const lastSeenUp = useRef<number>(0);
  const prevLevel = useRef<number>(1);
  const lastXp = useRef<number>(0);
  const [floaters, setFloaters] = useState<Array<{ id: number; text: string; left: string; top: string }>>([]);
  const [confetti, setConfetti] = useState<Array<{ id: number; left: string; top: string; dx: number; color: string }>>([]);

  useEffect(() => {
    const read = () => {
      const lv = Math.max(1, Number(localStorage.getItem(LS.level) || 1));
      const x = Math.max(0, Number(localStorage.getItem(LS.xp) || 0));
      setLevel(lv);
      // detect XP gain to spawn floater
      const prev = lastXp.current;
      setXp(x);
      if (x > prev) {
        const gain = x - prev;
        // spawn 1 floater with the gain amount
        const id = Date.now() + Math.floor(Math.random() * 9999);
        const left = `${30 + Math.random() * 40}%`;
        const top = `${20 + Math.random() * 60}%`;
        setFloaters(f => [...f, { id, text: `+${gain} XP`, left, top }]);
        setTimeout(() => {
          setFloaters(f => f.filter(it => it.id !== id));
        }, 1200);
      }
      lastXp.current = x;
      const last = Number(localStorage.getItem(LS.lastUp) || 0);
      if (last && last !== lastSeenUp.current) {
        lastSeenUp.current = last;
        setJustLeveled(true);
        // prepare a confetti burst (stronger at 10/25/50+)
        const tierBoost = lv >= 50 ? 26 : lv >= 25 ? 22 : lv >= 10 ? 18 : 16;
        const burst = Array.from({ length: tierBoost }).map((_, i) => {
          const id = last + i;
          const left = `${40 + Math.random() * 20}%`;
          const top = `${35 + Math.random() * 20}%`;
          const dx = (Math.random() - 0.5) * 2; // drift direction
          const colors = [
            '#22c55e', '#16a34a', '#86efac', '#fde047', '#fbbf24', '#f59e0b'
          ];
          const color = colors[Math.floor(Math.random() * colors.length)];
          return { id, left, top, dx, color };
        });
        setConfetti(burst);
        setTimeout(() => { setJustLeveled(false); setConfetti([]); }, 1400);
      }
      prevLevel.current = lv;
    };
    read();
    const id = setInterval(read, 500);
    window.addEventListener("storage", read);
    window.addEventListener("cr:prog:update" as any, read);
    window.addEventListener("focus", read);
    return () => { clearInterval(id); window.removeEventListener("storage", read); window.removeEventListener("cr:prog:update" as any, read); window.removeEventListener("focus", read); };
  }, []);

  const nextCost = useMemo(() => Math.floor(BASE_COST * Math.pow(GROWTH, level - 1)), [level]);
  const progress = useMemo(() => Math.min(1, xp / nextCost), [xp, nextCost]);

  // Map current level to pet image (4 stages for now)
  const petSrc = useMemo(() => {
    if (level >= 50) return "/Moedanivel4.png";
    if (level >= 25) return "/Moedanivel3.png";
    if (level >= 10) return "/Moedanivel2.png";
    return "/Moedanivel1.png";
  }, [level]);

  const boxStyle = { height: `${size}px`, width: `${size}px` } as const;
  const wrapCls = stacked ? `mx-auto flex max-w-3xl flex-col items-center gap-4 ${className}` : `mx-auto flex max-w-2xl items-center gap-4 ${className}`;

  return (
    <div className={wrapCls}>
      <div className="relative shrink-0" style={boxStyle}>
        <Image src={petSrc} alt="Mascote de Nível" fill sizes={`${size}px`} className={`object-contain drop-shadow-xl ${justLeveled ? 'animate-bounce-fast glow-green' : 'animate-bob-slow'}`} priority />
        {/* sparkles */}
        {justLeveled && (
          <>
            <span className="sparkle" style={{ left: "12%", top: "10%" }} />
            <span className="sparkle" style={{ right: "8%", top: "18%" }} />
            <span className="sparkle" style={{ left: "20%", bottom: "12%" }} />
          </>
        )}
        {/* floaters +XP */}
        {floaters.map(f => (
          <div key={f.id} className="xp-floater" style={{ left: f.left, top: f.top }}>{f.text}</div>
        ))}
        {/* confetti burst */}
        {confetti.map(c => (
          <span key={c.id} className="confetti" style={{ left: c.left, top: c.top, ['--dx' as any]: String(c.dx), backgroundColor: c.color }} />
        ))}
      </div>
      {stacked ? (
        <div className="w-full max-w-xl">
          <div className="text-center text-2xl font-bold text-green-800">Nível {level}</div>
          <div className="mt-1 text-center text-sm text-stone-600">Próx. nível: {nextCost - Math.min(xp, nextCost)} XP</div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-stone-200">
            <div className="h-full bg-green-500 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <div className="mt-1 text-center text-xs text-stone-600">XP: {xp} / {nextCost}</div>
        </div>
      ) : (
        <div className="flex-1">
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-bold text-green-800">Nível {level}</div>
            <div className="text-sm text-stone-600">Próx. nível: {nextCost - Math.min(xp, nextCost)} XP</div>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-stone-200">
            <div className="h-full bg-green-500 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <div className="mt-1 text-xs text-stone-600">XP: {xp} / {nextCost}</div>
        </div>
      )}
      <style>{`
        @keyframes bobSlow { 0%,100%{ transform: translateY(0) } 50%{ transform: translateY(-6px) } }
        .animate-bob-slow { animation: bobSlow 3.2s ease-in-out infinite; }
        @keyframes bounceFast { 0%,100%{ transform: scale(1) } 40%{ transform: scale(1.08) } 60%{ transform: scale(0.98) } }
        .animate-bounce-fast { animation: bounceFast 0.9s ease-in-out 0s 1; }
        .glow-green { filter: drop-shadow(0 0 18px rgba(34,197,94,0.45)); }
        .sparkle { position:absolute; width:10px; height:10px; background: radial-gradient(circle, rgba(250,204,21,0.95) 0%, rgba(250,204,21,0.2) 60%, rgba(250,204,21,0) 70%); border-radius:50%; animation: sp 1.2s ease-out 1; }
        @keyframes sp { from { transform: scale(0.4); opacity: 0 } 40% { opacity: 1 } to { transform: scale(1.4); opacity: 0 } }
        @keyframes floatUp { from { transform: translateY(0); opacity: 0 } 20% { opacity: 1 } to { transform: translateY(-28px); opacity: 0 } }
        .xp-floater { position:absolute; transform: translate(-50%, -50%); color:#16a34a; font-weight:700; text-shadow:0 1px 0 #fff; animation: floatUp 1.2s ease-out forwards; }
        @keyframes conf { 0% { transform: translate(0,0) rotate(0deg); opacity: 1 } 60% { opacity: 1 } 100% { transform: translate(calc(var(--dx,1)*40px), -60px) rotate(180deg); opacity: 0 } }
        .confetti { position:absolute; width:8px; height:12px; border-radius:2px; animation: conf 1.2s ease-out forwards; box-shadow: 0 0 6px rgba(0,0,0,0.1); }
      `}</style>
    </div>
  );
}
