"use client";
import { useEffect, useRef } from "react";

// Runs globally to auto level-up based on XP and persist best level.
// Uses same balance as /progresso page.
const BASE_COST = 10;
const GROWTH = 1.55;

const LS = {
  level: "cr:prog:level",
  xp: "cr:prog:xp",
  best: "cr:prog:best",
  lastUp: "cr:prog:lastLevelUpAt",
};

export default function XPDaemon() {
  const ticking = useRef(false);

  useEffect(() => {
    const tick = () => {
      if (ticking.current) return;
      ticking.current = true;
      try {
        const level = Math.max(1, Number(localStorage.getItem(LS.level) || 1));
        let xp = Math.max(0, Number(localStorage.getItem(LS.xp) || 0));
        let lv = level;
        let progressed = false;
        // while enough XP to buy next levels, auto level-up
        // hard cap 50 iterations to avoid long loops
        for (let i = 0; i < 50; i++) {
          const cost = Math.floor(BASE_COST * Math.pow(GROWTH, lv - 1));
          if (xp >= cost) {
            xp -= cost;
            lv += 1;
            progressed = true;
          } else {
            break;
          }
        }
        if (progressed) {
          const bestPrev = Math.max(1, Number(localStorage.getItem(LS.best) || 1));
          localStorage.setItem(LS.level, String(lv));
          localStorage.setItem(LS.xp, String(xp));
          if (lv > bestPrev) localStorage.setItem(LS.best, String(lv));
          localStorage.setItem(LS.lastUp, String(Date.now()));
        }
      } finally {
        ticking.current = false;
      }
    };

    // run once and also when page gets focus or storage changes
    tick();
    const onFocus = () => tick();
    window.addEventListener("focus", onFocus);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("cr:prog:")) tick();
    };
    window.addEventListener("storage", onStorage);
    const onLocalUpdate = () => tick();
    window.addEventListener("cr:prog:update" as any, onLocalUpdate);

    // periodic tick
    const id = setInterval(tick, 800);
    return () => { clearInterval(id); window.removeEventListener("focus", onFocus); window.removeEventListener("storage", onStorage); window.removeEventListener("cr:prog:update" as any, onLocalUpdate); };
  }, []);

  return null;
}
