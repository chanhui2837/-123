import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';

/** 게임 진행도(0~1)에 따라 낮 → 노을 → 밤으로 바뀌는 하늘 */
const SKIES = [
  { at: 0, top: '#1e3a8a', mid: '#2563eb', glow: 'rgba(125,211,252,.30)', name: '아침' },
  { at: 0.4, top: '#1e1b4b', mid: '#3b82f6', glow: 'rgba(253,224,71,.22)', name: '낮' },
  { at: 0.7, top: '#4c1d95', mid: '#f97316', glow: 'rgba(251,146,60,.35)', name: '노을' },
  { at: 1, top: '#020617', mid: '#1e1b4b', glow: 'rgba(129,140,248,.28)', name: '밤' },
];

function skyAt(p: number) {
  let a = SKIES[0];
  let b = SKIES[SKIES.length - 1];
  for (let i = 0; i < SKIES.length - 1; i++) {
    if (p >= SKIES[i].at && p <= SKIES[i + 1].at) {
      a = SKIES[i];
      b = SKIES[i + 1];
      break;
    }
  }
  return p - a.at < b.at - p ? a : b;
}

export function skyName(progress: number) {
  return skyAt(progress).name;
}

/** 보드 뒤에 깔리는 분위기 층: 하늘색, 별, 흘러가는 구름, 막판 붉은 빛 */
export function Ambience({ progress, tension, idle = true, shadows = true }: { progress: number; tension: boolean; idle?: boolean; shadows?: boolean }) {
  const sky = skyAt(progress);
  const night = progress > 0.75;
  const stars = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 53.3) % 60, s: 1 + (i % 3), d: 2 + (i % 5) })), []);
  return (
    <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute inset-0"
        animate={{ background: `radial-gradient(ellipse at 50% 35%, ${sky.glow}, transparent 60%), linear-gradient(180deg, ${sky.top} 0%, ${sky.mid}44 55%, #0b0a1e 100%)` }}
        transition={{ duration: 4 }}
      />
      {/* 별 (밤에만) */}
      <motion.div className="absolute inset-0" animate={{ opacity: night ? 1 : progress > 0.6 ? 0.35 : 0 }} transition={{ duration: 3 }}>
        {stars.map((st, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white"
            style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s, height: st.s }}
            animate={idle ? { opacity: [0.2, 1, 0.2] } : { opacity: 0.7 }}
            transition={idle ? { duration: st.d, repeat: Infinity, delay: i * 0.13 } : { duration: 0.3 }}
          />
        ))}
      </motion.div>
      {/* 구름 (낮에) */}
      {!night &&
        idle &&
        [0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className={`absolute rounded-full ${shadows ? 'bg-white/10 blur-2xl' : 'bg-white/5'}`}
            style={{ top: `${10 + i * 22}%`, width: 260 + i * 80, height: 70 + i * 20 }}
            initial={{ x: '-30vw' }}
            animate={{ x: '120vw' }}
            transition={{ duration: 70 + i * 25, repeat: Infinity, ease: 'linear', delay: -i * 22 }}
          />
        ))}
      {/* 막판·위기: 가장자리가 붉게 맥박 */}
      {tension && (
        <motion.div
          className="absolute inset-0"
          style={{ boxShadow: 'inset 0 0 160px 40px rgba(220,38,38,.45)' }}
          animate={idle ? { opacity: [0.35, 0.85, 0.35] } : { opacity: 0.6 }}
          transition={idle ? { duration: 1.1, repeat: Infinity } : { duration: 0.3 }}
        />
      )}
    </div>
  );
}

/** 동전·불꽃 파티클 (잭팟 통행료, 호텔 완공 등 결정적 순간) */
export function Burst({ kind, onDone }: { kind: 'coins' | 'firework'; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    c.width = innerWidth;
    c.height = innerHeight;
    type P = { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number; r: number };
    const parts: P[] = [];
    if (kind === 'coins') {
      for (let i = 0; i < 140; i++)
        parts.push({ x: Math.random() * c.width, y: -Math.random() * c.height * 0.6, vx: (Math.random() - 0.5) * 2, vy: 4 + Math.random() * 6, life: 1, c: i % 5 ? '#facc15' : '#fde68a', s: 8 + Math.random() * 8, r: Math.random() * 6 });
    } else {
      const colors = ['#f472b6', '#facc15', '#60a5fa', '#34d399', '#f97316', '#c084fc'];
      for (let b = 0; b < 4; b++) {
        const cx = c.width * (0.25 + Math.random() * 0.5);
        const cy = c.height * (0.2 + Math.random() * 0.35);
        const col = colors[b % colors.length];
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          const sp = 3 + Math.random() * 4;
          parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + b * 0.25, c: col, s: 3, r: 0 });
        }
      }
    }
    let raf = 0;
    const start = performance.now();
    const loop = (t: number) => {
      const el = (t - start) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        if (kind === 'firework') {
          p.vy += 0.06;
          p.vx *= 0.985;
          p.life -= 0.012;
          if (p.life <= 0) continue;
          ctx.globalAlpha = Math.min(1, p.life);
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.vy += 0.15;
          p.r += 0.2;
          ctx.globalAlpha = Math.max(0, 1 - el / 2.4);
          ctx.fillStyle = p.c;
          ctx.strokeStyle = '#a16207';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.s * Math.abs(Math.cos(p.r)) + 1, p.s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      if (el < 2.4) raf = requestAnimationFrame(loop);
      else onDone();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, onDone]);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[66]" />;
}
