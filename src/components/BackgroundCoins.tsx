"use client";
import { useEffect, useRef, useState } from "react";

type Props = {
  densityDesktop?: number;
  densityMobile?: number;
};

export default function BackgroundCoins({ densityDesktop = 32, densityMobile = 12 }: Props) {
  const [isMobile, setIsMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const reduceMotionRef = useRef(false);
  const particlesRef = useRef<Array<{
    x: number; y: number; r: number; vx: number; vy: number; face: string; rim: string; alpha: number; spin: number; angle: number;
  }>>([]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const set = () => setIsMobile(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  const density = isMobile ? densityMobile : densityDesktop;

  // Canvas setup and animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const resize = () => {
      const { innerWidth: w, innerHeight: h } = window;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // re-seed particles to span full screen
      const count = density;
      const palette = ["#FFC107", "#FFB300", "#FFD54F", "#F9A825", "#FBC02D"]; // gold tones
      const darken = (hex: string, amt: number) => {
        const n = hex.replace('#','');
        const num = parseInt(n,16);
        let r = (num>>16)&255, g = (num>>8)&255, b = num&255;
        r = Math.max(0, Math.min(255, r - amt));
        g = Math.max(0, Math.min(255, g - amt));
        b = Math.max(0, Math.min(255, b - amt));
        return `#${((1<<24) + (r<<16) + (g<<8) + b).toString(16).slice(1)}`;
      };
      particlesRef.current = Array.from({ length: count }).map(() => {
        const base = palette[Math.floor(Math.random() * palette.length)];
        const rim = darken(base, 40);
        return {
        x: Math.random() * w,
        y: Math.random() * h - h, // parte acima para já estar caindo
        r: 6 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 0.22, // drift um pouco menor
        vy: (reduceMotionRef.current ? 25 : 40) + Math.random() * (reduceMotionRef.current ? 35 : 60), // px/s
        face: base,
        rim,
        alpha: (reduceMotionRef.current ? 0.4 : 0.5) + Math.random() * (reduceMotionRef.current ? 0.3 : 0.45),
        spin: (Math.random() * 1.5 + 0.5) * (Math.random() < 0.5 ? -1 : 1),
        angle: Math.random() * Math.PI,
        };
      });
    };
    resize();

    let last = performance.now();
    const tick = (t: number) => {
      if (paused) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, (t - last) / 1000); // clamp a 50ms
      last = t;
      const { innerWidth: w, innerHeight: h } = window;
      ctx.clearRect(0, 0, w, h); // canvas transparente para deixar o plano de fundo visível

      for (const p of particlesRef.current) {
        // update
        const driftAmp = reduceMotionRef.current ? 16 : 50;
        p.x += p.vx * (28 + driftAmp * Math.sin(p.angle)) * dt; // drift oscilante mais calmo
        p.y += p.vy * dt;
        p.angle += p.spin * dt * 0.6;
        // recycle
        if (p.y - p.r > h) {
          p.y = -p.r - Math.random() * 60;
          p.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        const tilt = 1.0; // evitar elipse perceptível
        ctx.rotate(p.angle * 0.3);
        ctx.scale(1, tilt);
        ctx.globalAlpha = p.alpha;
        const g = ctx.createRadialGradient(-p.r * 0.35, -p.r * 0.35, p.r * 0.2, 0, 0, p.r);
        g.addColorStop(0, '#fff9db');
        g.addColorStop(0.4, p.face);
        g.addColorStop(1, p.face);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = Math.max(1, p.r * 0.22);
        ctx.strokeStyle = p.rim;
        ctx.stroke();
        ctx.globalAlpha = p.alpha * 0.35;
        ctx.beginPath();
        ctx.arc(-p.r * 0.25, -p.r * 0.25, p.r * 0.55, -0.6, 1.0);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = Math.max(0.5, p.r * 0.12);
        ctx.stroke();

        // cifrão central (branco com leve sombra)
        ctx.globalAlpha = Math.min(1, p.alpha * 1.0);
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 1;
        ctx.font = `${Math.max(10, p.r * 1.25)}px ui-sans-serif, system-ui, -apple-system`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('$', 0, p.r * 0.05);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [density, paused]);

  // Pause animations only when tab is hidden; respect reduced motion by softening params (not pausing)
  useEffect(() => {
    const onVisibility = () => setPaused(document.visibilityState !== "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = media.matches;
    const onMotion = () => { reduceMotionRef.current = media.matches; };
    media.addEventListener("change", onMotion);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <div className={`pointer-events-none fixed inset-0 z-0`} suppressHydrationWarning>
      <div
        aria-hidden
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${isMobile ? '/planodefundomobile.png' : '/planodefundosite.png'})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          filter: 'saturate(1) brightness(1)',
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block w-full h-full" aria-hidden />
    </div>
  );
}
