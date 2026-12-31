import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GROUP_COLORS, GROUP_NAMES, TILES, formatMoney, type TileDef } from '@shared/board';
import { petById } from '@shared/shop';
import type { Ownership, PlayerState } from '@shared/types';
import { pct, pieceSpot, tileRect, TOTAL, CORNER } from './layout';
import { SpecialIcon, Villa3D, Building3D, Hotel3D } from './TileArt';
import { Landmark } from './Landmarks';
import { PieceView } from '../components/Piece';

export interface TileFx {
  id: number;
  tile: number;
  kind: 'buy' | 'build' | 'toll' | 'sell' | 'land';
  color?: string;
}

const SPECIAL_ICON: Record<number, string> = { 5: 'jeju', 15: 'plane', 25: 'busan', 28: 'ship', 32: 'shuttle', 39: 'seoul' };

function tileBg(t: TileDef) {
  switch (t.kind) {
    case 'start':
      return 'linear-gradient(135deg,#dcfce7,#86efac)';
    case 'island':
      return 'linear-gradient(180deg,#e0f2fe 0%,#bae6fd 55%,#38bdf8 100%)';
    case 'space':
      return 'radial-gradient(circle at 30% 30%,#4338ca,#1e1b4b 70%)';
    case 'fundReceive':
      return 'linear-gradient(135deg,#fee2e2,#fca5a5)';
    case 'fundPay':
      return 'linear-gradient(135deg,#f3e8ff,#d8b4fe)';
    case 'key':
      return 'linear-gradient(160deg,#fef9c3,#fde047)';
    case 'special':
      return 'linear-gradient(160deg,#fff7ed,#fed7aa)';
    default:
      return 'linear-gradient(160deg,#fffdf7,#f1efe7)';
  }
}

/** 시간대 조명 (게임 진행도 0~1) */
function lighting(progress: number) {
  if (progress < 0.18) return { color: 'rgba(251,207,232,.16)', night: false };
  if (progress < 0.6) return { color: 'rgba(255,255,255,0)', night: false };
  if (progress < 0.82) return { color: 'rgba(251,146,60,.2)', night: false };
  return { color: 'rgba(30,27,75,.3)', night: true };
}

const Tile = memo(function Tile({
  t,
  o,
  owner,
  onClick,
  selectable,
  highlight,
  pressed,
  mono,
  fund,
  lite,
}: {
  t: TileDef;
  o?: Ownership;
  owner?: PlayerState;
  onClick: () => void;
  selectable: boolean;
  highlight: boolean;
  pressed: boolean;
  /** 같은 색 그룹을 한 사람이 모두 가짐 */
  mono: boolean;
  fund: number;
  lite: boolean;
}) {
  const r = tileRect(t.index);
  const isCorner = r.side === 'corner';
  const band = t.kind === 'city' ? GROUP_COLORS[t.group!] : t.kind === 'special' ? '#f59e0b' : null;
  const BAND = '24%';
  const bandStyle: React.CSSProperties =
    r.side === 'bottom'
      ? { top: 0, left: 0, right: 0, height: BAND }
      : r.side === 'top'
        ? { bottom: 0, left: 0, right: 0, height: BAND }
        : r.side === 'left'
          ? { right: 0, top: 0, bottom: 0, width: BAND }
          : { left: 0, top: 0, bottom: 0, width: BAND };
  const contentStyle: React.CSSProperties =
    r.side === 'bottom'
      ? { top: BAND, left: 0, right: 0, bottom: 0 }
      : r.side === 'top'
        ? { top: 0, left: 0, right: 0, bottom: BAND }
        : r.side === 'left'
          ? { left: 0, top: 0, bottom: 0, right: BAND }
          : r.side === 'right'
            ? { right: 0, top: 0, bottom: 0, left: BAND }
            : { inset: 0 };
  const horizontal = r.side === 'left' || r.side === 'right';
  const ring = owner ? `inset 0 0 0 2.5px ${owner.color}` : highlight ? 'inset 0 0 0 3px #fde047' : '';
  const bevel = 'inset 0 1px 0 rgba(255,255,255,.85), inset 0 -2px 0 rgba(0,0,0,.12), 0 2px 0 rgba(0,0,0,.35), 0 3px 6px rgba(0,0,0,.35)';

  return (
    <div
      className="absolute"
      style={{ left: pct(r.x), top: pct(r.y), width: pct(r.w), height: pct(r.h), padding: '0.22%' }}
    >
      <button
        onClick={onClick}
        title={t.kind === 'city' ? `${t.name} (${t.region})` : t.name}
        className={`relative h-full w-full overflow-hidden rounded-[6%] text-ink-950 transition-[transform,filter,box-shadow] duration-150 hover:z-20 hover:brightness-110 ${selectable ? 'z-10 animate-pulse cursor-pointer ring-4 ring-cyan-300' : ''}`}
        style={{
          background: tileBg(t),
          boxShadow: [ring, bevel].filter(Boolean).join(', '),
          transform: pressed ? 'translateY(2px) scale(0.95)' : undefined,
          filter: pressed ? 'brightness(.9)' : undefined,
        }}
      >
        {band && (
          <div
            className="absolute flex items-center justify-center"
            style={{
              ...bandStyle,
              background: `linear-gradient(${horizontal ? '90deg' : '180deg'}, ${band}, ${band}cc)`,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)',
            }}
          >
            {mono && owner && (
              <span className="text-[0.85em] drop-shadow" title={`${owner.name}님이 ${GROUP_NAMES[t.group!]} 그룹 독점`}>
                👑
              </span>
            )}
            {o && t.kind === 'special' && <span className="text-[0.85em]">⭐</span>}
          </div>
        )}
        {/* 독점: 주인 색으로 은은하게 빛남 */}
        {mono && owner && <div className={`pointer-events-none absolute inset-0 ${lite ? '' : 'board-mono'}`} style={{ boxShadow: `inset 0 0 0.9em ${owner.color}, inset 0 0 0 2px ${owner.color}` }} />}
        <div className="absolute flex flex-col items-center justify-center px-[3%] text-center leading-tight" style={contentStyle}>
          {isCorner ? (
            <CornerContent t={t} fund={fund} lite={lite} />
          ) : t.kind === 'key' ? (
            <>
              <SpecialIcon kind="key" size={22} />
              <div className="mt-0.5 font-display text-[0.85em] text-amber-900">황금열쇠</div>
              {!lite && <div className="board-glint pointer-events-none absolute inset-0" />}
            </>
          ) : t.kind === 'fundPay' ? (
            <>
              <SpecialIcon kind="fundPay" size={22} />
              <div className="font-display text-[0.8em] text-purple-900">기금 납부</div>
              <div className="text-[0.7em] font-bold">15만</div>
            </>
          ) : t.kind === 'special' ? (
            <>
              <div className={lite ? '' : 'board-bob'}>
                <SpecialIcon kind={SPECIAL_ICON[t.index]} size={22} />
              </div>
              <div className="font-display text-[0.8em]">{t.name.replace(' 여객기', '').replace(' 엘리자베스호', 'E호')}</div>
              <div className="text-[0.68em] font-bold text-orange-800">{formatMoney(t.price!)}</div>
            </>
          ) : (
            <>
              <Landmark city={t.name} size="2.35em" />
              <div className="mt-[1px] font-display text-[0.84em] tracking-tight" style={{ wordBreak: 'keep-all' }}>
                {t.name === '부에노스아이레스' ? '부에노스' : t.name}
              </div>
              <div className="text-[0.66em] font-bold text-indigo-900">{formatMoney(t.price!)}</div>
            </>
          )}
        </div>
        {owner && (
          <div
            className="absolute right-[4%] top-[4%] h-[0.95em] w-[0.95em] rounded-full border-2 border-white shadow"
            style={{ background: owner.color }}
            title={`${owner.name} 소유`}
          />
        )}
      </button>
    </div>
  );
});

/** 모서리 칸: 살아 움직이는 특수 칸 */
function CornerContent({ t, fund, lite }: { t: TileDef; fund: number; lite: boolean }) {
  if (t.kind === 'island')
    return (
      <>
        <div className={lite ? '' : 'board-sway'}>
          <SpecialIcon kind="island" size={34} />
        </div>
        <div className="mt-0.5 font-display text-[1.15em]">{t.name}</div>
        {!lite && (
          <div className="pointer-events-none absolute bottom-0 left-0 h-[22%] w-full overflow-hidden opacity-80">
            <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="board-wave h-full w-[200%]">
              <path d="M0 10 Q12 2 25 10 T50 10 T75 10 T100 10 T125 10 T150 10 T175 10 T200 10 V20 H0Z" fill="#0ea5e9" />
              <path d="M0 14 Q12 8 25 14 T50 14 T75 14 T100 14 T125 14 T150 14 T175 14 T200 14 V20 H0Z" fill="#0284c7" />
            </svg>
          </div>
        )}
      </>
    );
  if (t.kind === 'space')
    return (
      <>
        <div className={lite ? '' : 'board-bob'}>
          <SpecialIcon kind="space" size={34} />
        </div>
        <div className="mt-0.5 font-display text-[1.15em] text-white">{t.name}</div>
        {!lite &&
          [
            [12, 18],
            [80, 12],
            [70, 78],
            [20, 70],
            [50, 8],
          ].map(([x, y], i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute h-[3px] w-[3px] rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%` }}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.6 + i * 0.4, repeat: Infinity }}
            />
          ))}
      </>
    );
  if (t.kind === 'fundReceive') {
    const coins = Math.min(6, Math.ceil(fund / 150));
    return (
      <>
        <div className="relative">
          <SpecialIcon kind="fundReceive" size={30} />
        </div>
        <div className="mt-0.5 font-display text-[0.95em] leading-tight">
          사회복지기금
          <br />
          수령처
        </div>
        <div className="mt-[2px] flex items-end gap-[1px]">
          {Array.from({ length: coins }).map((_, i) => (
            <motion.span
              key={i}
              initial={{ y: -8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="block h-[0.55em] w-[0.75em] rounded-[50%] border border-amber-700 bg-gradient-to-b from-yellow-200 to-amber-400"
              style={{ marginBottom: (i % 3) * 2 }}
            />
          ))}
        </div>
        <div className="text-[0.75em] font-black text-rose-800">{fund > 0 ? `${formatMoney(fund)}원` : '비어 있음'}</div>
      </>
    );
  }
  return (
    <>
      <div className={lite ? '' : 'board-bob'}>
        <SpecialIcon kind={t.kind} size={34} />
      </div>
      <div className="mt-0.5 font-display text-[1.15em]">{t.name}</div>
      {t.kind === 'start' && <div className="text-[0.75em] font-bold text-emerald-900">월급 20만</div>}
    </>
  );
}

/** 중앙 판: 세계지도 + 흘러가는 구름 + 가끔 지나가는 비행기 */
const CenterArt = memo(function CenterArt({ night, lite }: { night: boolean; lite: boolean }) {
  return (
    <>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <defs>
          <radialGradient id="ocean" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor={night ? '#1e3a8a' : '#2563eb'} />
            <stop offset="60%" stopColor={night ? '#172554' : '#1d4ed8'} />
            <stop offset="100%" stopColor={night ? '#0b1033' : '#1e3a8a'} />
          </radialGradient>
          <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0 L0 0 0 10" fill="none" stroke="#93c5fd" strokeWidth=".15" opacity=".5" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#ocean)" />
        <rect width="100" height="100" fill="url(#grid)" />
        <g fill={night ? '#166534' : '#22c55e'} stroke={night ? '#14532d' : '#15803d'} strokeWidth=".5" opacity=".85">
          <path d="M10 22 q8 -9 21 -5 q7 4 2 10 q-4 3 -7 9 q-3 6 -9 3 q-2 -6 -6 -8 q-4 -4 -1 -9z" />
          <path d="M27 50 q7 -2 9 5 q2 8 -3 16 q-3 6 -6 8 q-2 -8 -2 -14 q-2 -8 2 -15z" />
          <path d="M47 21 q6 -4 13 -2 q2 4 -2 6 q-5 2 -9 2 q-3 -2 -2 -6z" />
          <path d="M46 35 q9 -4 15 2 q4 6 0 14 q-3 8 -8 11 q-5 -6 -6 -12 q-4 -7 -1 -15z" />
          <path d="M61 17 q13 -7 26 0 q4 6 -2 12 q-6 4 -12 2 q-4 6 -9 4 q-4 -6 -2 -10 q-3 -4 -1 -8z" />
          <path d="M75 61 q7 -3 11 0 q2 4 -2 7 q-6 2 -9 -1 q-2 -3 0 -6z" />
        </g>
        {night && (
          <g fill="#fde047">
            {[
              [18, 25],
              [24, 30],
              [52, 24],
              [56, 22],
              [70, 22],
              [80, 24],
              [33, 60],
              [55, 44],
              [80, 64],
              [66, 28],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r=".7" opacity=".9" />
            ))}
          </g>
        )}
        <path d="M5 50 Q50 40 95 50" stroke="#fde68a" strokeWidth=".25" strokeDasharray="1.5 1.5" fill="none" opacity=".6" />
      </svg>
      {!lite && (
        <>
          {[
            { top: '14%', w: '30%', dur: 46, delay: -10 },
            { top: '46%', w: '22%', dur: 60, delay: -35 },
            { top: '72%', w: '26%', dur: 52, delay: -20 },
          ].map((c, i) => (
            <div key={i} className="board-cloud pointer-events-none absolute left-0" style={{ top: c.top, width: c.w, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
              <div className="h-[1.6em] w-full rounded-full bg-white/25 blur-[6px]" />
            </div>
          ))}
          <motion.div
            className="pointer-events-none absolute text-[1.6em]"
            initial={{ left: '-10%', top: '70%', rotate: -18 }}
            animate={{ left: ['-10%', '110%'], top: ['70%', '22%'] }}
            transition={{ duration: 9, repeat: Infinity, repeatDelay: 14, ease: 'linear' }}
            style={{ filter: 'drop-shadow(0 4px 3px rgba(0,0,0,.4))' }}
          >
            <svg viewBox="0 0 64 64" width="1.4em" height="1.4em">
              <path d="M6 34 L40 30 Q54 28 58 32 Q54 36 40 34Z" fill="#f8fafc" stroke="#1e1b2e" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M26 31 L36 16 L40 16 L36 31Z M26 34 L36 48 L40 48 L36 34Z M8 33 L6 24 L10 24 L14 32Z" fill="#ef4444" stroke="#1e1b2e" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </motion.div>
        </>
      )}
    </>
  );
});

export interface PieceAnim {
  pos: number;
  step: number;
  mode: 'walk' | 'fly' | 'jump' | 'back' | 'none';
}

/** 건물이 서는 위치 (칸 안쪽 색 띠 위, % 좌표) */
function buildSpot(tile: number, k: number, n: number) {
  const r = tileRect(tile);
  const along = (k - (n - 1) / 2) * 0.28; // 여러 채면 나란히
  let x = r.x + r.w / 2;
  let y = r.y + r.h / 2;
  if (r.side === 'bottom') y = r.y + r.h * 0.2;
  if (r.side === 'top') y = r.y + r.h * 0.86;
  if (r.side === 'left') x = r.x + r.w * 0.86;
  if (r.side === 'right') x = r.x + r.w * 0.14;
  if (r.side === 'bottom' || r.side === 'top') x += along;
  else y += along;
  return { left: (x / TOTAL) * 100, top: (y / TOTAL) * 100 };
}

export function Board({
  props,
  players,
  anim,
  currentId,
  tilt,
  onTileClick,
  selectable,
  fx,
  center,
  shake,
  lastLanded,
  emotes,
  progress = 0,
  fund = 0,
  lite = false,
  focus = null,
  particles = true,
  shadows = true,
  idle = true,
}: {
  props: Record<string, Ownership>;
  players: PlayerState[];
  anim: Record<string, PieceAnim>;
  currentId: string;
  tilt: number;
  onTileClick: (i: number) => void;
  selectable?: (i: number) => boolean;
  fx: TileFx[];
  center: ReactNode;
  shake: number;
  lastLanded: number | null;
  /** 말 머리 위 감정 표현 말풍선 */
  emotes?: Record<string, { emoji: string; id: number }>;
  /** 게임 진행도 0~1 (시간대 조명) */
  progress?: number;
  /** 사회복지기금 적립액 */
  fund?: number;
  /** 연출 줄이기 */
  lite?: boolean;
  /** 카메라: 이 칸 쪽으로 살짝 다가감 */
  focus?: { tile: number; zoom: number } | null;
  /** 파티클 (빛 자국·도착 반짝이) */
  particles?: boolean;
  /** 그림자·광택·조명 합성 */
  shadows?: boolean;
  /** 상시 애니메이션 (펫 통통·차례 화살표) */
  idle?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState(600);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pieceSize = Math.max(22, Math.min(50, px / 15));
  const alive = players.filter((p) => !p.bankrupt);
  const byTile = new Map<number, PlayerState[]>();
  for (const p of alive) {
    const pos = anim[p.id]?.pos ?? p.pos;
    if (!byTile.has(pos)) byTile.set(pos, []);
    byTile.get(pos)!.push(p);
  }
  const light = lighting(progress);

  // 같은 색 그룹을 한 사람이 모두 가졌는지
  const mono = useMemo(() => {
    const out: Record<number, string> = {};
    for (let g = 0; g < 4; g++) {
      const cities = TILES.filter((t) => t.kind === 'city' && t.group === g);
      const first = props[String(cities[0].index)]?.owner;
      if (first && cities.every((t) => props[String(t.index)]?.owner === first)) out[g] = first;
    }
    return out;
  }, [props]);

  // 말이 지나간 칸: 살짝 눌리고 빛 자국이 남는다
  const [pressed, setPressed] = useState<Record<number, number>>({});
  const [trail, setTrail] = useState<{ id: number; tile: number; color: string }[]>([]);
  const prevPos = useRef<Record<string, number>>({});
  const tid = useRef(0);
  useEffect(() => {
    for (const p of alive) {
      const a = anim[p.id];
      const pos = a?.pos ?? p.pos;
      const before = prevPos.current[p.id];
      prevPos.current[p.id] = pos;
      if (before === undefined || before === pos || !a || (a.mode !== 'walk' && a.mode !== 'back')) continue;
      const id = ++tid.current;
      setPressed((m) => ({ ...m, [pos]: id }));
      setTimeout(() => setPressed((m) => (m[pos] === id ? Object.fromEntries(Object.entries(m).filter(([k]) => Number(k) !== pos)) : m)), 180);
      if (particles) {
        setTrail((t) => [...t.slice(-24), { id, tile: pos, color: p.color }]);
        setTimeout(() => setTrail((t) => t.filter((x) => x.id !== id)), 1300);
      }
    }
  });

  // 도착한 칸에 반짝이 터짐
  const [land, setLand] = useState<{ id: number; tile: number } | null>(null);
  useEffect(() => {
    if (lastLanded == null || !particles) return;
    const id = ++tid.current;
    setLand({ id, tile: lastLanded });
    const t = setTimeout(() => setLand((l) => (l?.id === id ? null : l)), 900);
    return () => clearTimeout(t);
  }, [lastLanded, particles]);

  const inner = (CORNER / TOTAL) * 100;
  const center3 = (tile: number) => {
    const r = tileRect(tile);
    return { left: ((r.x + r.w / 2) / TOTAL) * 100, top: ((r.y + r.h / 2) / TOTAL) * 100 };
  };
  const bSize = Math.max(14, pieceSize * 0.62);

  return (
    <div ref={wrapRef} className="relative mx-auto aspect-square w-full" style={{ perspective: '1600px', fontSize: Math.max(6.5, px / 66) }}>
      <div
        className="absolute inset-0"
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform .7s cubic-bezier(.3,.7,.3,1), transform-origin .7s cubic-bezier(.3,.7,.3,1)',
          transformOrigin: focus && !lite ? `${center3(focus.tile).left}% ${center3(focus.tile).top}%` : '50% 50%',
          transform: focus && !lite ? `scale(${focus.zoom})` : 'scale(1)',
        }}
      >
      <motion.div
        key={shake}
        animate={shake ? { x: [0, -10, 9, -7, 5, 0], y: [0, 5, -6, 4, -2, 0] } : {}}
        transition={{ duration: 0.5 }}
        className="absolute inset-0"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div
          className="absolute inset-0 transition-transform duration-700"
          style={{
            transform: `rotateX(${tilt}deg)`,
            transformOrigin: '50% 60%',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* 판: 나무 테두리 + 두께 + 그림자 */}
          <div
            className="absolute inset-[-1.2%] rounded-[2.2%]"
            style={{
              background:
                'repeating-linear-gradient(93deg, rgba(0,0,0,.06) 0 2px, transparent 2px 9px), repeating-linear-gradient(87deg, rgba(255,255,255,.05) 0 1px, transparent 1px 13px), linear-gradient(135deg,#9a5b2b,#6b3a17 55%,#7c4520)',
              boxShadow: tilt
                ? `0 6px 0 #4a2710, 0 12px 0 #3b1f0c, 0 14px 0 #2a1608${shadows ? ', 0 46px 70px rgba(0,0,0,.7)' : ''}`
                : shadows
                  ? '0 24px 60px rgba(0,0,0,.65)'
                  : '0 6px 0 #2a1608',
              border: '2px solid #2a1608',
            }}
          />
          {/* 금색 안쪽 테 */}
          <div className="absolute inset-[-0.35%] rounded-[1.4%]" style={{ boxShadow: 'inset 0 0 0 2px #e9c46a, 0 0 0 1px #2a1608', background: '#3b2412' }} />
          {/* 중앙 판 */}
          <div
            className="absolute overflow-hidden rounded-[1%]"
            style={{
              left: `${inner + 0.3}%`,
              top: `${inner + 0.3}%`,
              right: `${inner + 0.3}%`,
              bottom: `${inner + 0.3}%`,
              boxShadow: 'inset 0 0 0 2px #e9c46a, inset 0 0 40px rgba(0,0,0,.55)',
            }}
          >
            <CenterArt night={light.night} lite={lite} />
          </div>
          {TILES.map((t) => {
            const o = props[String(t.index)];
            const owner = o ? players.find((p) => p.id === o.owner) : undefined;
            return (
              <Tile
                key={t.index}
                t={t}
                o={o}
                owner={owner}
                onClick={() => onTileClick(t.index)}
                selectable={!!selectable?.(t.index)}
                highlight={lastLanded === t.index}
                pressed={pressed[t.index] != null}
                mono={t.kind === 'city' && !!owner && mono[t.group!] === owner.id}
                fund={t.kind === 'fundReceive' ? fund : 0}
                lite={lite}
              />
            );
          })}

          {/* 판 광택 */}
          {shadows && <div className="pointer-events-none absolute inset-0 rounded-[1.4%]" style={{ background: 'linear-gradient(125deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,0) 35%, rgba(255,255,255,0) 70%, rgba(255,255,255,.06) 100%)' }} />}

          {/* 지나간 길의 빛 자국 */}
          <AnimatePresence>
            {trail.map((tr) => {
              const c = center3(tr.tile);
              return (
                <motion.div
                  key={tr.id}
                  className="pointer-events-none absolute z-[32] rounded-full"
                  style={{ left: `${c.left}%`, top: `${c.top}%`, width: '2.4%', height: '2.4%', translate: '-50% -50%', background: tr.color, boxShadow: `0 0 12px 4px ${tr.color}` }}
                  initial={{ opacity: 0.9, scale: 1.2 }}
                  animate={{ opacity: 0, scale: 0.4 }}
                  transition={{ duration: 1.25 }}
                />
              );
            })}
          </AnimatePresence>

          {/* 도착 반짝이 */}
          <AnimatePresence>
            {land && (
              <motion.div key={land.id} className="pointer-events-none absolute z-[33]" style={{ left: `${center3(land.tile).left}%`, top: `${center3(land.tile).top}%` }}>
                <motion.div
                  className="absolute rounded-full border-2 border-yellow-200"
                  style={{ width: '4em', height: '4em', left: '-2em', top: '-2em' }}
                  initial={{ scale: 0.2, opacity: 1 }}
                  animate={{ scale: 1.6, opacity: 0 }}
                  transition={{ duration: 0.7 }}
                />
                {Array.from({ length: 8 }).map((_, i) => {
                  const a = (i / 8) * Math.PI * 2;
                  return (
                    <motion.span
                      key={i}
                      className="absolute block h-[0.45em] w-[0.45em] rounded-full bg-yellow-200"
                      style={{ left: '-0.22em', top: '-0.22em', boxShadow: '0 0 6px #fde047' }}
                      initial={{ x: 0, y: 0, opacity: 1 }}
                      animate={{ x: Math.cos(a) * 34, y: Math.sin(a) * 34, opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                    />
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* 칸 효과 */}
          <AnimatePresence>
            {fx.map((f) => {
              const r = tileRect(f.tile);
              return (
                <motion.div
                  key={f.id}
                  className="pointer-events-none absolute z-30 grid place-items-center"
                  style={{ left: pct(r.x), top: pct(r.y), width: pct(r.w), height: pct(r.h) }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.div
                    className="absolute inset-0 rounded"
                    style={{ boxShadow: `0 0 0 4px ${f.color ?? '#fde047'}, 0 0 30px ${f.color ?? '#fde047'}` }}
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: [1.4, 1, 1.05, 1], opacity: [0, 1, 1, 0.6] }}
                    transition={{ duration: 0.7 }}
                  />
                  {f.kind === 'buy' && (
                    <motion.div
                      initial={{ scale: 3, rotate: -25, opacity: 0 }}
                      animate={{ scale: 1, rotate: -12, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                      className="rounded border-2 px-1 font-display text-[1.1em] shadow-lg"
                      style={{ borderColor: f.color, color: f.color, background: 'rgba(255,255,255,.92)' }}
                    >
                      SOLD
                    </motion.div>
                  )}
                  {f.kind === 'toll' && (
                    <motion.div initial={{ scale: 0.3 }} animate={{ scale: [0.3, 1.3, 1] }} className="text-[1.8em]">
                      💸
                    </motion.div>
                  )}
                  {f.kind === 'sell' && (
                    <motion.div initial={{ y: 0 }} animate={{ y: -18, opacity: [1, 1, 0] }} transition={{ duration: 1 }} className="text-[1.6em]">
                      🏷️
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* 시간대 조명 (말·건물보다 아래) */}
          {light.color !== 'rgba(255,255,255,0)' && (
            <div
              className="pointer-events-none absolute inset-[-1.2%] z-[34] rounded-[2.2%] transition-colors duration-[3000ms]"
              style={shadows ? { backgroundColor: light.color, mixBlendMode: 'multiply' } : { backgroundColor: light.color.replace(/,([\d.]+)\)$/, (_, a) => `,${(Number(a) * 0.55).toFixed(2)})`) }}
            />
          )}

          {/* 칸 위에 서 있는 입체 건물 */}
          {Object.entries(props).flatMap(([k, o]) => {
            const tile = Number(k);
            const t = TILES[tile];
            if (t.kind !== 'city' || (!o.villas && !o.building && !o.hotel)) return [];
            const owner = players.find((p) => p.id === o.owner);
            const color = owner?.color ?? '#94a3b8';
            const items: { key: string; el: ReactNode }[] = o.hotel
              ? [{ key: 'h', el: <Hotel3D color={color} size={bSize * 1.25} lit={light.night} /> }]
              : o.building
                ? [{ key: 'b', el: <Building3D color={color} size={bSize * 1.15} lit={light.night} /> }]
                : Array.from({ length: o.villas }, (_, i) => ({ key: `v${i}`, el: <Villa3D color={color} size={bSize * 0.9} lit={light.night} /> }));
            return items.map((it, i) => {
              const s = buildSpot(tile, i, items.length);
              return (
                <div key={`${tile}-${it.key}`} className="pointer-events-none absolute z-[36]" style={{ left: `${s.left}%`, top: `${s.top}%`, transformStyle: 'preserve-3d' }}>
                  <div style={{ transform: `translate(-50%, -88%) rotateX(${-tilt}deg)`, transformOrigin: '50% 100%' }}>
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                      style={{ transformOrigin: '50% 100%', filter: shadows ? 'drop-shadow(0 2px 2px rgba(0,0,0,.45))' : undefined }}
                    >
                      {it.el}
                    </motion.div>
                  </div>
                </div>
              );
            });
          })}

          {/* 펫: 말 옆·뒤에서 통통 뛰며 살짝 늦게 따라온다 (파산한 플레이어는 alive에서 빠지므로 함께 사라짐) */}
          {alive.map((p) => {
            const pet = petById(p.pet);
            if (!pet) return null;
            const a = anim[p.id] ?? { pos: p.pos, step: 0, mode: 'none' as const };
            const group = byTile.get(a.pos) ?? [p];
            const slot = group.findIndex((x) => x.id === p.id);
            const spot = pieceSpot(a.pos, slot, group.length);
            const isCur = p.id === currentId;
            const dur = a.mode === 'fly' ? 0.85 : a.mode === 'jump' ? 0.45 : a.mode === 'none' ? 0.3 : 0.16;
            // 말이 칸을 옮길 때마다 살짝 늦게 출발 → 말 뒤를 쫓아오는 느낌
            const delay = a.mode === 'walk' || a.mode === 'back' ? 0.16 : a.mode === 'fly' ? 0.2 : a.mode === 'jump' ? 0.18 : 0.05;
            const petSize = Math.max(15, Math.round(pieceSize * 0.5));
            const offX = pieceSize * 0.5 + petSize * 0.42; // 말 그림과 겹치지 않게 옆으로
            const boardPx = Math.max(1, px);
            const side = slot % 2 === 0 ? 1 : -1; // 같은 칸에 여러 명이면 서로 바깥쪽으로 비켜서게
            const petLeft = spot.left + side * ((offX / boardPx) * 100);
            const petTop = spot.top + ((petSize * 0.16) / boardPx) * 100;
            return (
              <motion.div
                key={`pet-${p.id}`}
                className="pointer-events-none absolute"
                style={{ zIndex: isCur ? 48 : 38, transformStyle: 'preserve-3d' }}
                aria-hidden
                initial={false}
                animate={{ left: `${petLeft}%`, top: `${petTop}%` }}
                transition={{ duration: dur + 0.1, delay, ease: a.mode === 'fly' ? [0.45, 0, 0.2, 1] : 'easeOut' }}
              >
                <div style={{ transform: `translate(-50%, -50%) rotateX(${-tilt}deg)`, transformOrigin: '50% 60%' }}>
                  <motion.div
                    className="grid place-items-center rounded-full"
                    style={{
                      width: petSize,
                      height: petSize,
                      fontSize: petSize * 0.72,
                      lineHeight: 1,
                      background: 'radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.7) 55%, rgba(255,255,255,0) 78%)',
                      filter: shadows ? 'drop-shadow(0 2px 2px rgba(0,0,0,.55))' : undefined,
                    }}
                    animate={idle ? { y: [0, -petSize * 0.32, 0], rotate: [-7, 7, -7] } : { y: 0, rotate: 0 }}
                    transition={idle ? { duration: 0.75, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                  >
                    <span style={{ display: 'block' }}>{pet.emoji}</span>
                  </motion.div>
                </div>
              </motion.div>
            );
          })}

          {/* 말 */}
          {alive.map((p) => {
            const a = anim[p.id] ?? { pos: p.pos, step: 0, mode: 'none' as const };
            const group = byTile.get(a.pos) ?? [p];
            const slot = group.findIndex((x) => x.id === p.id);
            const spot = pieceSpot(a.pos, slot, group.length);
            const isCur = p.id === currentId;
            const dur = a.mode === 'fly' ? 0.85 : a.mode === 'jump' ? 0.45 : a.mode === 'none' ? 0.3 : 0.16;
            return (
              <motion.div
                key={p.id}
                className="pointer-events-none absolute"
                style={{ zIndex: emotes?.[p.id] ? 58 : isCur ? 50 : 40, transformStyle: 'preserve-3d' }}
                initial={false}
                animate={{ left: `${spot.left}%`, top: `${spot.top}%` }}
                transition={{ duration: dur, ease: a.mode === 'fly' ? [0.45, 0, 0.2, 1] : 'easeOut' }}
              >
                {/* 바닥 그림자 */}
                {shadows && <div
                  className="absolute rounded-[50%]"
                  style={{ width: pieceSize * 0.8, height: pieceSize * 0.26, left: -pieceSize * 0.4, top: -pieceSize * 0.13, background: `radial-gradient(ellipse, ${p.color}99, transparent 70%)` }}
                />}
                <div style={{ transform: `translate(-50%, -78%) rotateX(${-tilt}deg)${emotes?.[p.id] ? ' translateZ(40px)' : ''}`, transformOrigin: '50% 100%' }}>
                  <motion.div
                    key={a.step}
                    initial={{ y: 0 }}
                    animate={a.mode === 'fly' ? { y: [0, -pieceSize * 1.6, 0], scale: [1, 1.35, 1] } : a.mode === 'none' ? {} : { y: [0, -pieceSize * 0.45, 0], scaleY: [1, 1.08, 0.9, 1] }}
                    transition={{ duration: dur, ease: 'easeOut' }}
                    style={{ transformOrigin: '50% 100%' }}
                  >
                    {isCur && (
                      <motion.div
                        className="absolute left-1/2 -top-[38%] -translate-x-1/2 text-[1.3em]"
                        animate={idle ? { y: [0, -5, 0] } : { y: 0 }}
                        transition={idle ? { repeat: Infinity, duration: 0.9 } : { duration: 0.2 }}
                        style={{ color: p.color, filter: shadows ? 'drop-shadow(0 2px 2px rgba(0,0,0,.6))' : undefined, textShadow: shadows ? undefined : '0 1px 0 #000' }}
                      >
                        ▼
                      </motion.div>
                    )}
                    <PieceView piece={p.piece} size={pieceSize} color={p.color} />
                  </motion.div>
                  <AnimatePresence>
                    {emotes?.[p.id] && (
                      <motion.div
                        key={emotes[p.id].id}
                        initial={{ y: 6, scale: 0.3, opacity: 0 }}
                        animate={{ y: -pieceSize * 0.55, scale: 1, opacity: 1 }}
                        exit={{ y: -pieceSize * 0.9, opacity: 0, scale: 0.8 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                        className="absolute bottom-full left-1/2 grid -translate-x-1/2 place-items-center rounded-2xl border-2 bg-white shadow-xl"
                        style={{ width: pieceSize * 0.95, height: pieceSize * 0.95, fontSize: pieceSize * 0.6, borderColor: p.color }}
                      >
                        {emotes[p.id].emoji}
                        <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 bg-white" style={{ borderColor: p.color }} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
      </div>

      {/* 중앙 UI (회전하지 않는 오버레이) */}
      <div className="pointer-events-none absolute z-[60] flex items-center justify-center" style={{ left: `${inner + 1.5}%`, right: `${inner + 1.5}%`, top: `${inner + (tilt ? 0 : 1.5)}%`, bottom: `${inner + (tilt ? 4 : 1.5)}%` }}>
        <div className="pointer-events-auto w-full max-w-[100%]">{center}</div>
      </div>
    </div>
  );
}
