"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type RicoHeroProps = {
  variant?: "compact" | "immersive";
  className?: string;
  align?: "left" | "right";
};

export default function RicoHero({ variant = "compact", className = "", align = "right" }: RicoHeroProps) {
  const size = variant === "compact" ? 180 : 320;
  // Generate coin visuals only on the client to avoid SSR hydration mismatches
  const [coins, setCoins] = useState<Array<{ left: number; delay: number; duration: number; scale: number }>>([]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const count = 0; // desativado para evitar "linha" na área do herói
    // deterministic per mount but not during SSR
    const arr = Array.from({ length: count }).map((_, i) => {
      const left = Math.random() * 90 + 5; // 5%..95%
      const delay = (i % 7) * 0.4 + (i % 3) * 0.15; // stagger
      const duration = 3.2 + (i % 5) * 0.45;
      const scale = 0.7 + (i % 4) * 0.12;
      return { left, delay, duration, scale };
    });
    setCoins(arr);
  }, [variant]);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  return (
    <div ref={wrapRef} className={`relative ${className}`} style={{ minHeight: variant === "compact" ? 200 : 320 }}
      suppressHydrationWarning
      onMouseMove={(e)=>{
        if (!wrapRef.current) return;
        const rect = wrapRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width/2; const cy = rect.top + rect.height/2;
        const dx = (e.clientX - cx) / rect.width; // -0.5..0.5
        const dy = (e.clientY - cy) / rect.height;
        const mult = 10; // tilt mais impactante no desktop
        wrapRef.current.style.setProperty('--tiltX', String(dy * mult));
        wrapRef.current.style.setProperty('--tiltY', String(dx * -mult));
      }}
      onMouseLeave={()=>{
        if (!wrapRef.current) return;
        wrapRef.current.style.setProperty('--tiltX', '0');
        wrapRef.current.style.setProperty('--tiltY', '0');
      }}
    >
      {/* moedas do herói desativadas para não confundir com o background */}

      <div className={`relative z-10 mx-auto flex max-w-5xl items-center gap-4 p-2 ${align === "right" ? "flex-row-reverse" : ""}`}>
        <div className="relative">
          <Image
            src="/rico.png"
            alt="Rico"
            width={size}
            height={size}
            className="select-none object-contain drop-shadow-xl animate-bob"
            style={{ transform: 'rotateX(var(--tiltX,0deg)) rotateY(var(--tiltY,0deg))' }}
            priority
          />
          <div className="pointer-events-none absolute inset-x-6 -bottom-2 h-3 rounded-full bg-green-900/10 blur-sm" />
        </div>
        <div className="flex-1">
          <div className={`cr-speech ${align === "right" ? "cr-tail-right" : "cr-tail-left"} rounded-xl border border-green-200 bg-green-50 p-4 md:p-5 text-green-900 shadow-inner`}> 
            <svg width="26" height="26" viewBox="0 0 26 26" className={`cr-tail-svg ${align === "right" ? 'cr-tail-pos-right' : 'cr-tail-pos-left'}`} aria-hidden>
              <path d="M2 24 C6 14, 10 10, 22 6" fill="#ecfdf5" stroke="#e5e7eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 24 C6 14, 10 10, 22 6" fill="none" stroke="#ecfdf5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="text-base md:text-lg font-semibold">Conselho do Rico</div>
            <div className="mt-1 text-base md:text-lg font-medium leading-relaxed">
              Pequenas vitórias diárias geram consistência. Registrar agora mantém seu streak ativo!
            </div>
          </div>
          {variant === "immersive" && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <a href="/transacoes" className="rounded-md border border-green-600 bg-green-600 px-3 py-2 text-sm text-white hover:bg-green-700 shadow-sm">Registrar transação</a>
              <a href="/categorias" className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 hover:bg-green-50 shadow-sm">Gerir categorias</a>
              <a href="/" className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 hover:bg-green-50 shadow-sm">Resumo do mês</a>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes coinFall {
          0% { transform: translateY(-10px) var(--tw-transform); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(120%) var(--tw-transform); opacity: 0; }
        }
        @keyframes coinSpin {
          0% { filter: brightness(1); }
          50% { filter: brightness(1.2); }
          100% { filter: brightness(1); }
        }
        @keyframes bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        .animate-bob { animation: bob 3.2s ease-in-out infinite; }
        .cr-speech { position: relative; background-image: linear-gradient(180deg, rgba(236,253,245,0.9), rgba(232,252,243,0.9)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.6), 0 6px 20px rgba(16, 185, 129, 0.08); }
        .cr-speech::after { content: ""; position: absolute; inset: 0; border-radius: 0.75rem; box-shadow: 0 0 0 1px rgba(16,185,129,0.25), 0 0 20px rgba(16,185,129,0.15) inset; pointer-events: none; }
        .cr-speech { animation: crPulse 4s ease-in-out infinite; }
        @keyframes crPulse { 0%, 100% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.6), 0 6px 20px rgba(16,185,129,0.08); } 50% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.75), 0 10px 28px rgba(16,185,129,0.14); } }
        .cr-tail-svg { position: absolute; display: block; }
        .cr-tail-pos-right { right: -12px; top: 60%; transform: translateY(-50%) rotate(20deg); }
        .cr-tail-pos-left { left: -12px; top: 60%; transform: translateY(-50%) scaleX(-1) rotate(20deg); }
      `}</style>
    </div>
  );
}
