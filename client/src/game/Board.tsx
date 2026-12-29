import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GROUP_COLORS, TILES, formatMoney, type TileDef } from '@shared/board';
import { petById } from '@shared/shop';
import type { Ownership, PlayerState } from '@shared/types';
import { pct, pieceSpot, tileRect, TOTAL, CORNER } from './layout';
import { SpecialIcon, Villa, Building, Hotel } from './TileArt';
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
      return 'linear-gradient(135deg,#e0f2fe,#7dd3fc)';
    case 'space':
      return 'linear-gradient(135deg,#312e81,#1e1b4b)';
    case 'fundReceive':
      return 'linear-gradient(135deg,#fee2e2,#fca5a5)';
    case 'fundPay':
      return 'linear-gradient(135deg,#f3e8ff,#d8b4fe)';
    case 'key':
      return 'linear-gradient(160deg,#fef9c3,#fde047)';
    case 'special':
      return 'linear-gradient(160deg,#fff7ed,#fed7aa)';
    default:
      return 'linear-gradient(160deg,#ffffff,#eef0f8)';
  }
}

const Tile = memo(function Tile({
  t,
  o,
  owner,
  onClick,
  selectable,
  highlight,
}: {
  t: TileDef;
  o?: Ownership;
  owner?: PlayerState;
  onClick: () => void;
  selectable: boolean;
  highlight: boolean;
}) {
  const r = tileRect(t.index);
  const isCorner = r.side === 'corner';
  const band = t.kind === 'city' ? GROUP_COLORS[t.group!] : t.kind === 'special' ? '#f59e0b' : null;
  const vertical = r.side === 'left' || r.side === 'right';
  // 색 띠는 보드 안쪽에 위치
  const bandStyle: React.CSSProperties =
    r.side === 'bottom'
      ? { top: 0, left: 0, right: 0, height: '26%' }
      : r.side === 'top'
        ? { bottom: 0, left: 0, right: 0, height: '26%' }
        : r.side === 'left'
          ? { right: 0, top: 0, bottom: 0, width: '26%' }
          : { left: 0, top: 0, bottom: 0, width: '26%' };
  const contentStyle: React.CSSProperties =
    r.side === 'bottom'
      ? { top: '26%', left: 0, right: 0, bottom: 0 }
      : r.side === 'top'
        ? { top: 0, left: 0, right: 0, bottom: '26%' }
        : r.side === 'left'
          ? { left: 0, top: 0, bottom: 0, right: '26%' }
          : r.side === 'right'
            ? { right: 0, top: 0, bottom: 0, left: '26%' }
            : { inset: 0 };

  return (
    <button
      onClick={onClick}
      className={`absolute overflow-hidden text-ink-950 transition-[filter,box-shadow] duration-200 hover:z-20 hover:brightness-110 ${selectable ? 'z-10 animate-pulse cursor-pointer ring-4 ring-cyan-300' : ''}`}
      style={{
        left: pct(r.x),
        top: pct(r.y),
        width: pct(r.w),
        height: pct(r.h),
        background: tileBg(t),
        border: '1px solid rgba(30,27,46,.35)',
        boxShadow: owner ? `inset 0 0 0 3px ${owner.color}` : highlight ? 'inset 0 0 0 3px #fde047' : undefined,
      }}
    >
      {band && (
        <div className="absolute flex items-center justify-center gap-[2%]" style={{ ...bandStyle, background: band, flexDirection: vertical ? 'column' : 'row' }}>
          {o && t.kind === 'city' && (
            <>
              {Array.from({ length: o.villas }).map((_, i) => (
                <motion.span key={`v${i}`} initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
                  <Villa color={owner?.color ?? '#fff'} size={11} />
                </motion.span>
              ))}
              {o.building && (
                <motion.span initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
                  <Building color={owner?.color ?? '#fff'} size={13} />
                </motion.span>
              )}
              {o.hotel && (
                <motion.span initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
                  <Hotel color={owner?.color ?? '#fff'} size={14} />
                </motion.span>
              )}
            </>
          )}
          {o && t.kind === 'special' && <span className="text-[0.9em]">⭐</span>}
        </div>
      )}
      <div className="absolute flex flex-col items-center justify-center px-[3%] text-center leading-tight" style={contentStyle}>
        {isCorner ? (
          <>
            <SpecialIcon kind={t.kind} size={34} />
            <div className={`mt-0.5 font-display text-[1.15em] ${t.kind === 'space' ? 'text-white' : ''}`}>{t.name}</div>
            {t.kind === 'start' && <div className="text-[0.75em] font-bold text-emerald-900">월급 20만</div>}
          </>
        ) : t.kind === 'key' ? (
          <>
            <SpecialIcon kind="key" size={22} />
            <div className="mt-0.5 font-display text-[0.85em] text-amber-900">황금열쇠</div>
          </>
        ) : t.kind === 'fundPay' ? (
          <>
            <SpecialIcon kind="fundPay" size={22} />
            <div className="font-display text-[0.8em] text-purple-900">기금 납부</div>
            <div className="text-[0.7em] font-bold">15만</div>
          </>
        ) : t.kind === 'special' ? (
          <>
            <SpecialIcon kind={SPECIAL_ICON[t.index]} size={22} />
            <div className="font-display text-[0.82em]">{t.name.replace(' 여객기', '').replace(' 엘리자베스호', 'E호')}</div>
            <div className="text-[0.7em] font-bold text-orange-800">{formatMoney(t.price!)}</div>
          </>
        ) : (
          <>
            <div className="font-display text-[0.92em] tracking-tight" style={{ wordBreak: 'keep-all' }}>
              {t.name === '부에노스아이레스' ? '부에노스' : t.name}
            </div>
            <div className="text-[0.62em] text-black/45">{t.region}</div>
            <div className="mt-[1px] text-[0.72em] font-bold text-indigo-900">{formatMoney(t.price!)}</div>
          </>
        )}
      </div>
      {owner && (
        <div className="absolute right-[3%] top-[3%] h-[0.9em] w-[0.9em] rounded-full border border-ink-950/50" style={{ background: owner.color }} title={`${owner.name} 소유`} />
      )}
    </button>
  );
});

export interface PieceAnim {
  pos: number;
  step: number;
  mode: 'walk' | 'fly' | 'jump' | 'back' | 'none';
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

  const inner = (CORNER / TOTAL) * 100;

  return (
    <div ref={wrapRef} className="relative mx-auto aspect-square w-full" style={{ perspective: '1600px', fontSize: Math.max(6.5, px / 66) }}>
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
          {/* 보드 바탕 (두께감) */}
          <div
            className="absolute inset-0 rounded-[1.4%]"
            style={{
              background: 'linear-gradient(135deg,#1e3a8a,#0f766e)',
              boxShadow: tilt ? '0 10px 0 #0b1b4d, 0 18px 0 #08143a, 0 40px 60px rgba(0,0,0,.65)' : '0 20px 50px rgba(0,0,0,.6)',
              border: '3px solid #0b0a1a',
            }}
          />
          {/* 중앙 판 */}
          <div
            className="absolute overflow-hidden"
            style={{
              left: `${inner}%`,
              top: `${inner}%`,
              right: `${inner}%`,
              bottom: `${inner}%`,
              background: 'radial-gradient(circle at 50% 45%, #1d4ed8 0%, #1e3a8a 45%, #172554 100%)',
              boxShadow: 'inset 0 0 40px rgba(0,0,0,.5)',
            }}
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-25">
              <circle cx="50" cy="50" r="34" fill="none" stroke="#93c5fd" strokeWidth=".6" />
              <ellipse cx="50" cy="50" rx="34" ry="12" fill="none" stroke="#93c5fd" strokeWidth=".5" />
              <ellipse cx="50" cy="50" rx="12" ry="34" fill="none" stroke="#93c5fd" strokeWidth=".5" />
              <path d="M30 38 q8 -6 14 0 t14 2 M26 56 q10 4 18 -2 t18 4 M40 70 q6 -4 12 0" fill="none" stroke="#86efac" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M16 50 h68 M50 16 v68" stroke="#93c5fd" strokeWidth=".3" />
            </svg>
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
              />
            );
          })}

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
                  {f.kind === 'build' && (
                    <motion.div initial={{ y: -20, scale: 0.4 }} animate={{ y: [-20, 0, -6, 0], scale: 1 }} transition={{ duration: 0.6 }} className="text-[1.8em]">
                      🔨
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
                      filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.55))',
                    }}
                    animate={{ y: [0, -petSize * 0.32, 0], rotate: [-7, 7, -7] }}
                    transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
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
                <div style={{ transform: `translate(-50%, -78%) rotateX(${-tilt}deg)${emotes?.[p.id] ? ' translateZ(40px)' : ''}`, transformOrigin: '50% 100%' }}>
                  <motion.div
                    key={a.step}
                    initial={{ y: 0 }}
                    animate={a.mode === 'fly' ? { y: [0, -pieceSize * 1.6, 0], scale: [1, 1.35, 1] } : a.mode === 'none' ? {} : { y: [0, -pieceSize * 0.45, 0] }}
                    transition={{ duration: dur, ease: 'easeOut' }}
                  >
                    {isCur && (
                      <motion.div
                        className="absolute left-1/2 -top-[38%] -translate-x-1/2 text-[1.3em]"
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.9 }}
                        style={{ color: p.color, filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.6))' }}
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

      {/* 중앙 UI (회전하지 않는 오버레이) */}
      <div className="pointer-events-none absolute z-[60] flex items-center justify-center" style={{ left: `${inner + 1.5}%`, right: `${inner + 1.5}%`, top: `${inner + (tilt ? 0 : 1.5)}%`, bottom: `${inner + (tilt ? 4 : 1.5)}%` }}>
        <div className="pointer-events-auto w-full max-w-[100%]">{center}</div>
      </div>
    </div>
  );
}
