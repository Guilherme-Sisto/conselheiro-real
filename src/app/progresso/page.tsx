"use client";
import { useEffect, useMemo, useState } from "react";
import LevelPet from "@/components/LevelPet";
import PetBadges from "@/components/PetBadges";

// Simple incremental-style progress with exponential costs and prestige.
// Data is persisted in localStorage to avoid server complexity for now.
// Keys are namespaced to avoid collisions.

const LS = {
  level: "cr:prog:level",
  xp: "cr:prog:xp",
  prestige: "cr:prog:prestige",
  best: "cr:prog:best",
  achievements: "cr:prog:achievements", // JSON string of unlocked ids
};

// Balance parameters (can be tuned later)
const BASE_COST = 10; // cost for level 1
const GROWTH = 1.55; // exponential growth factor per level
const PRESTIGE_MULT_BASE = 1.25; // each prestige increases multiplier

// Achievements config
const ACHIEVEMENTS = [
  { id: "lvl_5", title: "Nível 5", desc: "Alcance o nível 5.", type: "level", value: 5 },
  { id: "lvl_10", title: "Nível 10", desc: "Alcance o nível 10.", type: "level", value: 10 },
  { id: "lvl_25", title: "Nível 25", desc: "Alcance o nível 25.", type: "level", value: 25 },
  { id: "prestige_1", title: "Prestígio I", desc: "Faça seu primeiro prestígio.", type: "prestige", value: 1 },
  { id: "prestige_3", title: "Prestígio III", desc: "Alcance 3 prestígios.", type: "prestige", value: 3 },
  { id: "best_100", title: "Marco 100", desc: "Maior nível histórico 100.", type: "best", value: 100 },
];

function loadNumber(key: string, def = 0) {
  if (typeof window === "undefined") return def;
  const raw = localStorage.getItem(key);
  const n = Number(raw);
  return Number.isFinite(n) ? n : def;
}

function loadSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

export default function ProgressoPage() {
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [prestige, setPrestige] = useState(0);
  const [best, setBest] = useState(1);
  const [ach, setAch] = useState<Set<string>>(new Set());
  const [petName, setPetName] = useState<string>("");
  const [editing, setEditing] = useState<boolean>(false);

  // load
  useEffect(() => {
    setLevel(Math.max(1, loadNumber(LS.level, 1)));
    setXp(Math.max(0, loadNumber(LS.xp, 0)));
    setPrestige(Math.max(0, loadNumber(LS.prestige, 0)));
    setBest(Math.max(1, loadNumber(LS.best, 1)));
    setAch(loadSet(LS.achievements));
    try {
      const saved = localStorage.getItem('cr:prog:petName') || "";
      setPetName(saved);
      setEditing(!saved);
    } catch {}
  }, []);

  // derived
  const prestigeMult = useMemo(() => {
    return Math.pow(PRESTIGE_MULT_BASE, prestige);
  }, [prestige]);

  const nextCost = useMemo(() => {
    // cost for next level
    return Math.floor(BASE_COST * Math.pow(GROWTH, level - 1));
  }, [level]);

  const progress = useMemo(() => {
    return Math.min(1, xp / nextCost);
  }, [xp, nextCost]);

  // Level tiers/status
  const tier = useMemo(() => {
    const l = level;
    if (l <= 10) return { name: "Iniciante", min: 1, max: 10 };
    if (l <= 25) return { name: "Economista", min: 11, max: 25 };
    if (l <= 50) return { name: "Empresário", min: 26, max: 50 };
    if (l <= 75) return { name: "Investidor", min: 51, max: 75 };
    if (l <= 100) return { name: "Especialista", min: 76, max: 100 };
    if (l <= 150) return { name: "Milionário", min: 101, max: 150 };
    return { name: "Lenda", min: 151, max: Infinity };
  }, [level]);

  const nextTierAt = useMemo(() => {
    if (tier.max === Infinity) return null;
    return tier.max + 1;
  }, [tier]);

  // IMPORTANT: Do not overwrite XP/Level here. XPDaemon is the authority.
  // We can persist achievements in the future when they are visible.

  // simple tick: earn passive XP per click (we can later bind this to real actions)
  const earn = (amount = 1) => {
    const gain = Math.max(1, Math.floor(amount * prestigeMult));
    setXp((prev) => prev + gain);
  };

  const tryLevelUp = () => {
    if (xp < nextCost) return;
    setXp((prev) => prev - nextCost);
    setLevel((lv) => {
      const newLv = lv + 1;
      if (newLv > best) setBest(newLv);
      // achievements check
      const toUnlock = ACHIEVEMENTS.filter((a) => a.type === "level" && a.value <= newLv);
      if (toUnlock.length) {
        setAch((prev) => {
          const s = new Set(prev);
          toUnlock.forEach((a) => s.add(a.id));
          return s;
        });
      }
      return newLv;
    });
  };

  const doPrestige = () => {
    if (level < 10) return; // require some progress before prestige
    setPrestige((p) => {
      const np = p + 1;
      // unlock achievement by prestige count
      const toUnlock = ACHIEVEMENTS.filter((a) => a.type === "prestige" && a.value <= np);
      if (toUnlock.length) {
        setAch((prev) => {
          const s = new Set(prev);
          toUnlock.forEach((a) => s.add(a.id));
          return s;
        });
      }
      return np;
    });
    // reset run preserving prestige
    setLevel(1);
    setXp(0);
  };

  // check best-based achievements
  useEffect(() => {
    const toUnlock = ACHIEVEMENTS.filter((a) => a.type === "best" && a.value <= best);
    if (toUnlock.length) {
      setAch((prev) => {
        const s = new Set(prev);
        toUnlock.forEach((a) => s.add(a.id));
        return s;
      });
    }
  }, [best]);

  return (
    <div className="relative min-h-dvh">
      {/* Background layer: mobile and desktop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        {/* Mobile */}
        <div className="absolute inset-0 md:hidden" style={{ backgroundImage: 'url(/planodefundomobile.png)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        {/* Desktop */}
        <div className="absolute inset-0 hidden md:block" style={{ backgroundImage: 'url(/planodefundosite.png)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        {/* Subtle vignette for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-white/30" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-green-800 drop-shadow">Seu Progresso</h1>
        {/* Pet name inline edit (only input when editing or empty) */}
        <div className="relative z-20 mx-auto mt-3 flex max-w-md items-center justify-center">
          {(editing || !petName) && (
            <div className="w-full">
              <label className="block text-sm font-medium text-stone-800 drop-shadow">Nome do seu mascote</label>
              <input
                value={petName}
                onChange={(e)=> setPetName(e.target.value)}
                onKeyDown={(e)=>{
                  if (e.key === 'Enter') { try { localStorage.setItem('cr:prog:petName', petName); } catch {}; setEditing(false); }
                  if (e.key === 'Escape') { setEditing(false); }
                }}
                onBlur={()=>{ try { localStorage.setItem('cr:prog:petName', petName); } catch {}; setEditing(false); }}
                placeholder="Ex.: Bit, Rico, Moedinha..."
                autoFocus
                className="mt-1 w-full rounded-md border px-3 py-2 bg-white/90 text-black placeholder-stone-500 shadow-sm backdrop-blur focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          )}
        </div>
        {/* Central attraction: pet livre, com escala maior no desktop */}
        <div className="relative z-10 mt-4 flex justify-center">
          <div className="w-full md:scale-110 lg:scale-125 [transform-origin:center]">
            {petName && !editing && (
              <div className="mb-2 flex items-center justify-center gap-2">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-lime-400 to-emerald-600 bg-clip-text text-center text-2xl font-extrabold tracking-wide text-transparent"
                  style={{ WebkitTextStroke: '1.2px rgba(255,255,255,0.95)', textShadow: '0 2px 8px rgba(16,185,129,0.55), 0 0 2px rgba(0,0,0,0.35), 0 0 12px rgba(255,255,255,0.75)' }}
                >
                  {petName}
                </div>
                <button
                  className="rounded p-1 text-stone-600 hover:text-stone-800"
                  onClick={() => setEditing(true)}
                  aria-label="Editar nome"
                  title="Editar nome"
                >✎</button>
              </div>
            )}
            <div className="flex flex-col items-center gap-3">
              <LevelPet size={420} stacked />
              <PetBadges />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
