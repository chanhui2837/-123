import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, animate } from 'framer-motion';
import { CARDS, GROUP_COLORS, GROUP_NAMES, QUICK_CHATS, TILES, formatMoney, SPACE_FEE, isProperty } from '@shared/board';
import { buildCostFor, skillOf, canBuildNow, effectiveToll, liquidationValue, ownedTiles, propertyValue, tollFor, totalAssets } from '@shared/engine';
import type { CardCounts, ChatEntry, GameState, LogEntry, Ownership, PlayerState, Trade, TradeTerms } from '@shared/types';
import { Avatar, Modal } from '../components/ui';
import { CoinChip, PetChip, SkillBadge, StatusChips } from './Items';
import { Landmark } from './Landmarks';
import { PieceView } from '../components/Piece';
import { sound } from '../sound';

export const LV: Record<string, string> = { easy: '초급', normal: '중급', hard: '고급' };

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    const ctl = animate(from, value, {
      duration: 0.6,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatMoney(Math.round(v));
      },
    });
    return () => ctl.stop();
  }, [value]);
  return (
    <span ref={ref} className={className}>
      {formatMoney(value)}
    </span>
  );
}

export interface MoneyFloat {
  id: number;
  pid: string;
  delta: number;
  label: string;
}

export function PlayerCard({
  p,
  st,
  cash,
  isCurrent,
  isMe,
  floats,
  compact,
  onClick,
}: {
  p: PlayerState;
  st: GameState;
  cash: number;
  isCurrent: boolean;
  isMe: boolean;
  floats: MoneyFloat[];
  compact?: boolean;
  onClick: () => void;
}) {
  const assets = totalAssets(st, p.id) - p.cash + cash;
  const tiles = ownedTiles(st, p.id).length;
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!isCurrent || st.status !== 'playing') return;
    const limit = (st.settings.turnTimeoutSec ?? 60) * 1000;
    const tick = () => setLeft(Math.max(0, Math.min(1, 1 - (Date.now() - st.turnStartedAt) / limit)));
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [isCurrent, st.turnStartedAt, st.settings.turnTimeoutSec, st.status]);

  return (
    <motion.button
      layout
      onClick={onClick}
      className={`relative shrink-0 overflow-visible rounded-2xl border text-left transition ${compact ? 'w-[164px] p-2' : 'w-full p-3'} ${
        isCurrent ? 'border-gold-300/80 bg-ink-800 shadow-glow' : 'border-white/10 bg-ink-900/80'
      } ${p.bankrupt ? 'opacity-40 grayscale' : ''}`}
      animate={isCurrent ? { scale: 1.02 } : { scale: 1 }}
    >
      <div className="absolute inset-y-2 left-0 w-1.5 rounded-r-full" style={{ background: p.color }} />
      <div className="flex items-center gap-2.5 pl-1.5">
        <div className="relative">
          <Avatar src={p.avatar} name={p.name} size={compact ? 32 : 42} ring={p.color} />
          {!p.isBot && <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-ink-900 ${p.connected ? 'bg-emerald-400' : 'bg-gray-500'}`} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className={`truncate font-bold ${compact ? 'text-xs' : 'text-sm'}`}>{p.name}</span>
            {isMe && <span className="rounded bg-gold-500 px-1 text-[9px] font-black text-ink-950">나</span>}
            {p.isBot && <span className="rounded bg-violet-500/30 px-1 text-[9px] text-violet-200">🤖{LV[p.botLevel ?? 'normal']}</span>}
          </div>
          <div className={`font-display tracking-wide text-gold-300 ${compact ? 'text-base' : 'text-xl'}`}>
            <AnimatedNumber value={cash} />
          </div>
        </div>
        {!compact && (
          <div className="shrink-0">
            <PieceView piece={p.piece} size={36} />
          </div>
        )}
      </div>
      {!compact && (
        <div className="mt-1.5 flex flex-wrap gap-1 pl-1.5 text-[10px]">
          <span className="rounded bg-white/10 px-1.5 py-0.5">총자산 {formatMoney(assets)}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5">🏠 {tiles}</span>
          {p.islandTurns > 0 && <span className="rounded bg-sky-500/30 px-1.5 py-0.5">🏝️ 무인도 {p.islandTurns}</span>}
          {p.spaceTravel && <span className="rounded bg-indigo-500/40 px-1.5 py-0.5">🚀 우주여행</span>}
          {p.waiverCards > 0 && <span className="rounded bg-amber-500/30 px-1.5 py-0.5">🎟️ 우대권 {p.waiverCards}</span>}
          {p.escapeCards > 0 && <span className="rounded bg-emerald-500/30 px-1.5 py-0.5">📻 무전기</span>}
          <SkillBadge st={st} p={p} />
          <PetChip p={p} />
          <CoinChip p={p} />
          <StatusChips st={st} p={p} />
          {p.loan && <span className="rounded bg-rose-500/30 px-1.5 py-0.5">💳 대출 {formatMoney(p.loan.amount)} ({p.loan.dueRound}R까지)</span>}
          {!p.isBot && !p.connected && !p.bankrupt && <span className="rounded bg-gray-500/40 px-1.5 py-0.5">연결 끊김</span>}
          {p.bankrupt && <span className="rounded bg-rose-600/60 px-1.5 py-0.5">파산</span>}
        </div>
      )}
      {compact && (st.settings.special || p.pet) && (
        <div className="mt-1 flex flex-wrap gap-0.5 pl-1.5 text-[9px]">
          <PetChip p={p} compact />
          <StatusChips st={st} p={p} compact />
        </div>
      )}
      {isCurrent && st.status === 'playing' && (
        <div className="absolute inset-x-3 bottom-1 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${left * 100}%`, background: left < 0.25 ? '#f43f5e' : '#fcd34d' }} />
        </div>
      )}
      <div className="pointer-events-none absolute right-2 top-1/2 z-30 flex flex-col items-end">
        <AnimatePresence>
          {floats.map((f) => (
            <motion.div
              key={f.id}
              initial={{ y: 10, opacity: 0, scale: 0.6 }}
              animate={{ y: -26, opacity: 1, scale: 1 }}
              exit={{ y: -44, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className={`whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-black shadow-lg ${f.delta >= 0 ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
            >
              {f.delta >= 0 ? '+' : ''}
              {formatMoney(f.delta)} <span className="text-[10px] font-medium opacity-80">{f.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.button>
  );
}

// ------------------------------------------------------------
// 칸 정보 + 건설·매각
// ------------------------------------------------------------
const KIND_LABEL = { villa: '별장', building: '빌딩', hotel: '호텔' } as const;

export function BuildButtons({ tile, st, meId, onBuild }: { tile: number; st: GameState; meId: string; onBuild: (tile: number, kind: 'villa' | 'building' | 'hotel') => void }) {
  const o = st.props[String(tile)];
  const me = st.players.find((p) => p.id === meId)!;
  if (!o) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {(['villa', 'building', 'hotel'] as const).map((k) => {
        const cost = buildCostFor(st, me, tile, o, k);
        if (cost == null) return null;
        const after: Ownership = { ...o, villas: k === 'villa' ? o.villas + 1 : 0, building: k === 'building', hotel: k === 'hotel' };
        return (
          <button
            key={k}
            className="btn-primary flex-col gap-0 px-3 py-1.5 text-xs"
            disabled={cost > me.cash}
            onClick={() => {
              sound.play('click');
              onBuild(tile, k);
            }}
          >
            <span className="text-sm">
              {k === 'villa' ? '🏡' : k === 'building' ? '🏢' : '🏨'} {KIND_LABEL[k]}
              {k === 'villa' ? ` ${o.villas + 1}채째` : ''}
            </span>
            <span className="font-medium">
              {formatMoney(cost)} · 통행료 → {formatMoney(tollFor(tile, after))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function TileInfo({
  tile,
  st,
  meId,
  onClose,
  onSell,
  onBuild,
  canSell,
}: {
  tile: number | null;
  st: GameState;
  meId: string;
  onClose: () => void;
  onSell: (tile: number, part: 'all' | 'villa' | 'building' | 'hotel') => void;
  onBuild: (tile: number, kind: 'villa' | 'building' | 'hotel') => void;
  canSell: boolean;
}) {
  if (tile == null) return <Modal open={false}>{null}</Modal>;
  const t = TILES[tile];
  const o = st.props[String(tile)];
  const owner = o ? st.players.find((p) => p.id === o.owner) : undefined;
  const mine = o?.owner === meId;
  const buildable = mine && t.kind === 'city' && canBuildNow(st, meId);
  const row = (label: string, cost: string, toll: number, active: boolean) => (
    <tr className={`border-b border-white/10 ${active ? 'bg-gold-500/15 font-bold' : ''}`}>
      <td className="px-1 py-1.5 text-white/70">{label}</td>
      <td className="px-1 py-1.5 text-right">{cost}</td>
      <td className="px-1 py-1.5 text-right text-gold-200">{formatMoney(toll)}</td>
    </tr>
  );
  return (
    <Modal open onClose={onClose} title={t.name}>
      <div className="space-y-3">
        {t.kind === 'city' ? (
          <div className="flex items-center gap-3 rounded-xl p-2" style={{ background: `linear-gradient(135deg, ${GROUP_COLORS[t.group!]}33, transparent)` }}>
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-white/90 shadow-inner">
              <Landmark city={t.name} size={52} />
            </div>
            <div className="text-sm text-white/60">
              {t.region} · {GROUP_NAMES[t.group!]}
            </div>
          </div>
        ) : (
          t.region && <div className="text-sm text-white/50">{t.region}</div>
        )}
        {t.kind === 'city' && <div className="h-2 rounded-full" style={{ background: GROUP_COLORS[t.group!] }} />}
        {isProperty(t) && (
          <>
            <div className="flex items-center justify-between rounded-xl bg-white/5 p-3">
              <span>소유자</span>
              <span className="font-bold" style={{ color: owner?.color }}>
                {owner ? owner.name : `없음 · 가격 ${formatMoney(t.price!)}`}
              </span>
            </div>
            {o && (
              <div className="flex items-center justify-between rounded-xl bg-gold-500/15 p-3">
                <span>지금 통행료</span>
                <span className="font-display text-2xl text-gold-300">{formatMoney(effectiveToll(st, tile, o))}</span>
              </div>
            )}
            {t.kind === 'city' ? (
              <table className="w-full text-sm">
                <thead className="text-xs text-white/40">
                  <tr>
                    <th className="px-1 text-left">상태</th>
                    <th className="px-1 text-right">건축비</th>
                    <th className="px-1 text-right">통행료</th>
                  </tr>
                </thead>
                <tbody>
                  {row('대지 (건물 없음)', `땅값 ${formatMoney(t.price!)}`, t.landToll!, !!o && !o.villas && !o.building && !o.hotel)}
                  {row('별장 1채', formatMoney(t.villaCost!), t.villa1Toll!, o?.villas === 1)}
                  {row('별장 2채', formatMoney(t.villaCost! * 2), t.villa2Toll!, o?.villas === 2)}
                  {row('빌딩', formatMoney(t.buildingCost!), t.buildingToll!, !!o?.building)}
                  {row('호텔', formatMoney(t.hotelCost!), t.hotelToll!, !!o?.hotel)}
                </tbody>
              </table>
            ) : (
              <div className="rounded-xl bg-white/5 p-3 text-sm text-white/70">
                건물을 지을 수 없는 증서예요. 통행료 <b className="text-gold-300">{formatMoney(t.toll!)}</b>
                {tile === 32 && ' · 우주여행 탑승료 20만도 이 증서 주인이 받아요'}
                {st.settings.halves && ' · 후반전부터 받음'}
              </div>
            )}
            {buildable && (
              <div className="space-y-2 rounded-xl border border-gold-400/40 bg-gold-500/10 p-3">
                <div className="text-sm font-bold text-gold-200">🏗️ 건설 (주사위 굴리기 전)</div>
                <BuildButtons tile={tile} st={st} meId={meId} onBuild={onBuild} />
                <div className="text-[11px] text-white/50">한 땅에는 별장(1~2채)·빌딩·호텔 중 한 가지만 있어요. 더 큰 건물로 바꾸면 차액만 냅니다.</div>
              </div>
            )}
            {mine && t.kind === 'city' && !buildable && st.settings.halves && st.round < 2 && <div className="text-xs text-white/50">전반전에는 건물을 지을 수 없어요.</div>}
            {mine && canSell && (
              <div className="space-y-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3">
                <div className="text-sm font-bold text-rose-200">은행에 팔기 (산 값 그대로)</div>
                <div className="flex flex-wrap gap-2">
                  {o!.villas > 0 && (
                    <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => onSell(tile, 'villa')}>
                      별장 1채 +{formatMoney(t.villaCost!)}
                    </button>
                  )}
                  {o!.building && (
                    <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => onSell(tile, 'building')}>
                      빌딩 +{formatMoney(t.buildingCost!)}
                    </button>
                  )}
                  {o!.hotel && (
                    <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => onSell(tile, 'hotel')}>
                      호텔 +{formatMoney(t.hotelCost!)}
                    </button>
                  )}
                  <button className="btn-red px-3 py-1.5 text-sm" onClick={() => onSell(tile, 'all')}>
                    증서 통째로 +{formatMoney(propertyValue(tile, o))}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {t.kind === 'key' && <p className="text-white/70">황금열쇠를 한 장 뽑아요. 쓴 카드는 덱 맨 아래로 돌아갑니다. (총 {CARDS.length}장)</p>}
        {t.kind === 'island' && <p className="text-white/70">3턴 동안 갇혀요. 매 차례 주사위를 굴려 더블이 나오면 탈출하고, 한 번 더 굴려 이동합니다. 무전기가 있으면 바로 탈출!</p>}
        {t.kind === 'space' && <p className="text-white/70">도착하면 컬럼비아호 주인에게 탑승료 {formatMoney(SPACE_FEE)}원을 내고(주인 없으면 무료), 다음 차례에 원하는 칸으로 날아갑니다.</p>}
        {t.kind === 'fundReceive' && <p className="text-white/70">모인 사회복지기금 {formatMoney(st.fund)}원을 모두 받습니다.</p>}
        {t.kind === 'fundPay' && <p className="text-white/70">사회복지기금 15만원을 냅니다. 모인 돈은 수령처에 도착한 사람이 가져가요.</p>}
        {t.kind === 'start' && <p className="text-white/70">출발지를 지나거나 도착할 때마다 월급 20만원을 받습니다.</p>}
      </div>
    </Modal>
  );
}

/** 내 땅 전체 건설 화면 */
export function BuildModal({ open, onClose, st, meId, onBuild }: { open: boolean; onClose: () => void; st: GameState; meId: string; onBuild: (tile: number, kind: 'villa' | 'building' | 'hotel') => void }) {
  const me = st.players.find((p) => p.id === meId);
  const cities = ownedTiles(st, meId).filter((t) => TILES[t].kind === 'city');
  return (
    <Modal open={open} onClose={onClose} title="🏗️ 건물 짓기" wide>
      <div className="mb-3 text-sm text-white/60">
        보유 현금 <b className="text-gold-300">{formatMoney(me?.cash ?? 0)}</b> · 주사위를 굴리기 전에 내 땅 어디에나 지을 수 있어요.
      </div>
      {cities.length === 0 && <div className="py-6 text-center text-white/40">건물을 지을 수 있는 내 도시가 없어요.</div>}
      <div className="space-y-2">
        {cities.map((t) => {
          const o = st.props[String(t)];
          return (
            <div key={t} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/5 p-3">
              <span className="h-4 w-4 rounded" style={{ background: GROUP_COLORS[TILES[t].group!] }} />
              <div className="min-w-[110px]">
                <div className="font-bold">{TILES[t].name}</div>
                <div className="text-xs text-white/50">
                  {o.hotel ? '호텔' : o.building ? '빌딩' : o.villas ? `별장 ${o.villas}채` : '건물 없음'} · 통행료 {formatMoney(tollFor(t, o))}
                </div>
              </div>
              <div className="flex-1">
                {o.hotel ? <span className="text-xs text-white/40">최고 단계(호텔)예요</span> : <BuildButtons tile={t} st={st} meId={meId} onBuild={onBuild} />}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------
// 거래
// ------------------------------------------------------------
const EMPTY_CARDS: CardCounts = { waiver: 0, escape: 0 };

export function TradeModal({
  open,
  onClose,
  st,
  meId,
  initial,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  st: GameState;
  meId: string;
  initial?: { to: string; terms?: TradeTerms; counterOf?: string };
  onSubmit: (to: string, terms: TradeTerms, counterOf?: string) => Promise<boolean>;
}) {
  const others = st.players.filter((p) => !p.bankrupt && p.id !== meId);
  const me = st.players.find((p) => p.id === meId)!;
  const blank: TradeTerms = { offerCash: 0, offerTiles: [], requestCash: 0, requestTiles: [], offerCards: { ...EMPTY_CARDS }, requestCards: { ...EMPTY_CARDS } };
  const [to, setTo] = useState(initial?.to ?? others[0]?.id ?? '');
  const [terms, setTerms] = useState<TradeTerms>(blank);
  useEffect(() => {
    if (open) {
      setTo(initial?.to ?? others[0]?.id ?? '');
      setTerms({ ...blank, ...(initial?.terms ?? {}), offerCards: { ...EMPTY_CARDS, ...(initial?.terms?.offerCards ?? {}) }, requestCards: { ...EMPTY_CARDS, ...(initial?.terms?.requestCards ?? {}) } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const target = st.players.find((p) => p.id === to);
  const myTiles = ownedTiles(st, meId);
  const theirTiles = target ? ownedTiles(st, target.id) : [];
  const toggle = (key: 'offerTiles' | 'requestTiles', t: number) =>
    setTerms((x) => ({ ...x, [key]: x[key].includes(t) ? x[key].filter((y) => y !== t) : [...x[key], t] }));
  const value = (tiles: number[]) => tiles.reduce((s, t) => s + propertyValue(t, st.props[String(t)]), 0);
  const cardV = (c?: CardCounts) => (c?.waiver ?? 0) * 300 + (c?.escape ?? 0) * 200;
  const giveV = terms.offerCash + value(terms.offerTiles) + cardV(terms.offerCards);
  const getV = terms.requestCash + value(terms.requestTiles) + cardV(terms.requestCards);

  const tileChip = (t: number, sel: boolean, onClick: () => void) => {
    const o = st.props[String(t)];
    const tile = TILES[t];
    return (
      <button key={t} onClick={onClick} className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs transition ${sel ? 'border-gold-400 bg-gold-500/20' : 'border-white/10 bg-white/5'}`}>
        <span className="h-3 w-3 rounded-sm" style={{ background: tile.kind === 'city' ? GROUP_COLORS[tile.group!] : '#f59e0b' }} />
        <span className="font-bold">{tile.name}</span>
        <span className="text-white/50">
          {o?.villas ? `🏡${o.villas}` : ''}
          {o?.building ? '🏢' : ''}
          {o?.hotel ? '🏨' : ''} {formatMoney(propertyValue(t, o))}
        </span>
      </button>
    );
  };

  /** 금액 입력: 만원 단위(소수점 한 자리 = 천원) */
  const cashInput = (key: 'offerCash' | 'requestCash', max: number) => (
    <div className="flex items-center gap-2">
      <input type="range" min={0} max={Math.max(0, max)} step={10} value={Math.min(terms[key], max)} onChange={(e) => setTerms({ ...terms, [key]: Number(e.target.value) })} className="flex-1" />
      <input
        className="input w-24 px-2 py-1 text-right text-sm"
        type="number"
        min={0}
        step={0.1}
        value={terms[key] / 10}
        onChange={(e) => setTerms({ ...terms, [key]: Math.max(0, Math.min(max, Math.round((Number(e.target.value) || 0) * 10))) })}
      />
      <span className="text-xs text-white/50">만원</span>
    </div>
  );

  const cardPick = (side: 'offerCards' | 'requestCards', owner: GameState['players'][number] | undefined) => {
    if (!owner || (owner.waiverCards === 0 && owner.escapeCards === 0)) return null;
    const c = terms[side] ?? EMPTY_CARDS;
    return (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {owner.waiverCards > 0 && (
          <button
            className={`rounded-lg border px-2 py-1 text-xs ${c.waiver ? 'border-gold-400 bg-gold-500/20' : 'border-white/10 bg-white/5'}`}
            onClick={() => setTerms({ ...terms, [side]: { ...c, waiver: (c.waiver + 1) % (owner.waiverCards + 1) } })}
          >
            🎟️ 우대권 {c.waiver}/{owner.waiverCards}
          </button>
        )}
        {owner.escapeCards > 0 && (
          <button
            className={`rounded-lg border px-2 py-1 text-xs ${c.escape ? 'border-gold-400 bg-gold-500/20' : 'border-white/10 bg-white/5'}`}
            onClick={() => setTerms({ ...terms, [side]: { ...c, escape: c.escape ? 0 : 1 } })}
          >
            📻 무전기 {c.escape ? '포함' : '제외'}
          </button>
        )}
      </div>
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={initial?.counterOf ? '조건 수정해서 다시 제안' : '거래 제안'} wide>
      {others.length === 0 ? (
        <div className="py-6 text-center text-white/50">거래할 수 있는 상대가 없습니다.</div>
      ) : (
        <div className="space-y-4">
          {!initial?.counterOf && (
            <div className="flex flex-wrap gap-2">
              {others.map((p) => (
                <button
                  key={p.id}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${to === p.id ? 'border-gold-400 bg-gold-500/15' : 'border-white/10 bg-white/5'}`}
                  onClick={() => {
                    setTo(p.id);
                    setTerms((x) => ({ ...x, requestTiles: [], requestCash: 0, requestCards: { ...EMPTY_CARDS } }));
                  }}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                  <span className="font-bold">{p.name}</span>
                  <span className="text-xs text-white/50">{formatMoney(p.cash)}</span>
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/5 p-3">
              <div className="mb-2 font-bold text-rose-200">내가 주는 것</div>
              <div className="mb-1 text-xs text-white/50">현금 (보유 {formatMoney(me.cash)})</div>
              {cashInput('offerCash', me.cash)}
              <div className="mb-1 mt-3 text-xs text-white/50">내 증서</div>
              <div className="flex flex-wrap gap-1.5">
                {myTiles.length === 0 && <span className="text-xs text-white/30">없음</span>}
                {myTiles.map((t) => tileChip(t, terms.offerTiles.includes(t), () => toggle('offerTiles', t)))}
              </div>
              {cardPick('offerCards', me)}
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/5 p-3">
              <div className="mb-2 font-bold text-emerald-200">{target?.name ?? '상대'}에게 받는 것</div>
              <div className="mb-1 text-xs text-white/50">현금 (보유 {formatMoney(target?.cash ?? 0)})</div>
              {cashInput('requestCash', target?.cash ?? 0)}
              <div className="mb-1 mt-3 text-xs text-white/50">상대 증서</div>
              <div className="flex flex-wrap gap-1.5">
                {theirTiles.length === 0 && <span className="text-xs text-white/30">없음</span>}
                {theirTiles.map((t) => tileChip(t, terms.requestTiles.includes(t), () => toggle('requestTiles', t)))}
              </div>
              {cardPick('requestCards', target)}
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2 text-sm">
            <span>
              주는 가치 <b className="text-rose-300">{formatMoney(giveV)}</b>
            </span>
            <span>⇄</span>
            <span>
              받는 가치 <b className="text-emerald-300">{formatMoney(getV)}</b>
            </span>
          </div>
          <button
            className="btn-primary w-full py-3"
            disabled={!to || (giveV === 0 && getV === 0)}
            onClick={async () => {
              if (await onSubmit(to, terms, initial?.counterOf)) onClose();
            }}
          >
            🤝 {initial?.counterOf ? '수정 제안 보내기' : '거래 제안 보내기'}
          </button>
        </div>
      )}
    </Modal>
  );
}

export function TradeCard({ tr, st, meId, onRespond, onCancel, onCounter }: { tr: Trade; st: GameState; meId: string; onRespond: (accept: boolean) => void; onCancel: () => void; onCounter: () => void }) {
  const from = st.players.find((p) => p.id === tr.from);
  const to = st.players.find((p) => p.id === tr.to);
  const list = (cash: number, tiles: number[], cards?: CardCounts) => (
    <div className="flex flex-wrap gap-1">
      {cash > 0 && <span className="rounded bg-gold-500/20 px-1.5 py-0.5 text-xs font-bold text-gold-200">{formatMoney(cash)}</span>}
      {tiles.map((t) => (
        <span key={t} className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
          {TILES[t].name}
        </span>
      ))}
      {!!cards?.waiver && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-xs">🎟️×{cards.waiver}</span>}
      {!!cards?.escape && <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-xs">📻</span>}
      {!cash && !tiles.length && !cards?.waiver && !cards?.escape && <span className="text-xs text-white/30">없음</span>}
    </div>
  );
  const statusText: Record<string, string> = { accepted: '✅ 성립', rejected: '❌ 거절', cancelled: '취소됨', countered: '🔁 수정 제안됨', invalid: '⚠️ 무효' };
  return (
    <div className={`rounded-xl border p-2.5 ${tr.status === 'pending' ? 'border-gold-400/40 bg-gold-500/10' : 'border-white/10 bg-white/5 opacity-80'}`}>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span>
          <b style={{ color: from?.color }}>{from?.name}</b> → <b style={{ color: to?.color }}>{to?.name}</b>
          {tr.note ? <span className="ml-1 text-white/40">({tr.note})</span> : null}
        </span>
        {tr.status !== 'pending' && <span className="text-white/60">{statusText[tr.status]}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] text-white/40">{from?.name} 제공</div>
          {list(tr.offerCash, tr.offerTiles, tr.offerCards)}
        </div>
        <div>
          <div className="text-[10px] text-white/40">{to?.name} 제공</div>
          {list(tr.requestCash, tr.requestTiles, tr.requestCards)}
        </div>
      </div>
      {tr.status === 'pending' && tr.to === meId && (
        <div className="mt-2 flex gap-1.5">
          <button className="btn-green flex-1 px-2 py-1.5 text-xs" onClick={() => onRespond(true)}>
            수락
          </button>
          <button className="btn-blue flex-1 px-2 py-1.5 text-xs" onClick={onCounter}>
            조건 수정
          </button>
          <button className="btn-red flex-1 px-2 py-1.5 text-xs" onClick={() => onRespond(false)}>
            거절
          </button>
        </div>
      )}
      {tr.status === 'pending' && tr.from === meId && (
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-white/50">응답 기다리는 중…</span>
          <button className="btn-ghost px-2 py-1 text-xs" onClick={onCancel}>
            제안 취소
          </button>
        </div>
      )}
    </div>
  );
}


const LOG_COLOR: Record<LogEntry['kind'], string> = {
  info: 'text-white/75',
  money: 'text-emerald-200',
  buy: 'text-sky-200',
  build: 'text-amber-200',
  toll: 'text-rose-200',
  card: 'text-yellow-200',
  turn: 'text-white/45',
  trade: 'text-fuchsia-200',
  danger: 'text-rose-300 font-bold',
  system: 'text-gold-300 font-bold',
  skill: 'text-fuchsia-300 font-bold',
  item: 'text-violet-200 font-semibold',
  pet: 'text-emerald-200 font-semibold',
};

export function SideTabs({
  st,
  meId,
  chat,
  onChat,
  onNewTrade,
  onRespond,
  onCancel,
  onCounter,
  onPlayer,
}: {
  st: GameState;
  meId: string;
  chat: ChatEntry[];
  onChat: (text: string, quick?: boolean) => void;
  onNewTrade: () => void;
  onRespond: (id: string, accept: boolean) => void;
  onCancel: (id: string) => void;
  onCounter: (tr: Trade) => void;
  onPlayer: (id: string) => void;
}) {
  const [tab, setTab] = useState<'log' | 'chat' | 'trade' | 'rank'>('log');
  const [text, setText] = useState('');
  const [seenChat, setSeenChat] = useState(chat.length);
  const logRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [st.log.length, tab]);
  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
    if (tab === 'chat') setSeenChat(chat.length);
  }, [chat.length, tab]);
  const pendingForMe = st.trades.filter((t) => t.status === 'pending' && t.to === meId).length;
  const unread = tab === 'chat' ? 0 : chat.length - seenChat;
  const ranking = useMemo(() => st.players.slice().sort((a, b) => totalAssets(st, b.id) - totalAssets(st, a.id)), [st]);
  const maxAssets = Math.max(1, ...ranking.map((p) => totalAssets(st, p.id)));

  return (
    <div className="panel flex h-full min-h-[320px] flex-col overflow-hidden">
      <div className="grid grid-cols-4 border-b border-white/10 text-sm">
        {(
          [
            ['log', '📜 로그'],
            ['chat', '💬 채팅'],
            ['trade', '🤝 거래'],
            ['rank', '🏆 순위'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            className={`relative py-2.5 font-bold transition ${tab === k ? 'bg-white/10 text-gold-300' : 'text-white/50 hover:text-white'}`}
            onClick={() => {
              setTab(k);
              sound.play('click');
            }}
          >
            {l}
            {k === 'chat' && unread > 0 && <span className="absolute right-1 top-1 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{unread}</span>}
            {k === 'trade' && pendingForMe > 0 && <span className="absolute right-1 top-1 rounded-full bg-gold-500 px-1.5 text-[10px] text-ink-950">{pendingForMe}</span>}
          </button>
        ))}
      </div>
      {tab === 'log' && (
        <div ref={logRef} className="scroll-thin flex-1 space-y-1 overflow-y-auto p-3 text-[13px] leading-snug">
          {st.log.map((l, i) => (
            <div key={i} className={`${LOG_COLOR[l.kind]} ${l.kind === 'turn' ? 'mt-1.5 border-t border-white/5 pt-1.5' : ''}`}>
              <span className="mr-1.5 text-[10px] text-white/25">{new Date(l.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              {l.player && <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: st.players.find((p) => p.id === l.player)?.color }} />}
              {l.text}
            </div>
          ))}
        </div>
      )}
      {tab === 'chat' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div ref={chatRef} className="scroll-thin flex-1 space-y-1.5 overflow-y-auto p-3">
            {chat.length === 0 && <div className="py-6 text-center text-sm text-white/30">아직 대화가 없어요</div>}
            {chat.map((c, i) => {
              const p = st.players.find((x) => x.id === c.player);
              const mine = c.player === meId;
              return (
                <div key={i} className={`flex ${mine ? 'justify-end' : ''}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-sm ${mine ? 'bg-gold-500/25' : 'bg-white/10'}`}>
                    {!mine && (
                      <div className="text-[10px] font-bold" style={{ color: p?.color }}>
                        {c.name}
                      </div>
                    )}
                    {c.text}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-1 overflow-x-auto border-t border-white/10 px-2 py-1.5">
            {QUICK_CHATS.map((q) => (
              <button key={q} className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20" onClick={() => onChat(q, true)}>
                {q}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2 border-t border-white/10 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              onChat(text);
              setText('');
            }}
          >
            <input className="input py-2 text-sm" maxLength={120} value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지 입력…" />
            <button className="btn-primary px-3 py-2 text-sm">전송</button>
          </form>
        </div>
      )}
      {tab === 'trade' && (
        <div className="scroll-thin flex-1 space-y-2 overflow-y-auto p-3">
          <button className="btn-primary w-full py-2 text-sm" disabled={st.status !== 'playing' || !!st.players.find((p) => p.id === meId)?.bankrupt} onClick={onNewTrade}>
            + 새 거래 제안
          </button>
          {st.trades.length === 0 && <div className="py-4 text-center text-sm text-white/30">거래 내역이 없어요</div>}
          {st.trades
            .slice()
            .reverse()
            .map((tr) => (
              <TradeCard key={tr.id} tr={tr} st={st} meId={meId} onRespond={(a) => onRespond(tr.id, a)} onCancel={() => onCancel(tr.id)} onCounter={() => onCounter(tr)} />
            ))}
        </div>
      )}
      {tab === 'rank' && (
        <div className="scroll-thin flex-1 space-y-2.5 overflow-y-auto p-3">
          {ranking.map((p, i) => {
            const a = totalAssets(st, p.id);
            const tiles = ownedTiles(st, p.id);
            return (
              <button key={p.id} className="w-full rounded-xl bg-white/5 p-2.5 text-left hover:bg-white/10" onClick={() => onPlayer(p.id)}>
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl text-white/60">{i + 1}</span>
                  <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                  <span className={`flex-1 font-bold ${p.bankrupt ? 'line-through opacity-50' : ''}`}>{p.name}</span>
                  <span className="font-bold text-gold-300">{formatMoney(a)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div className="h-full rounded-full" style={{ background: p.color }} animate={{ width: `${(a / maxAssets) * 100}%` }} />
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {tiles.map((t) => (
                    <span key={t} className="rounded px-1 text-[10px] text-ink-950" style={{ background: TILES[t].kind === 'city' ? GROUP_COLORS[TILES[t].group!] : '#fbbf24' }}>
                      {TILES[t].name}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
          <div className="rounded-lg bg-black/20 p-2 text-xs text-white/50">총자산 = 현금 + 땅값 + 건물값 − 대출</div>
        </div>
      )}
    </div>
  );
}

export function PlayerDetail({ pid, st, onClose, onTile }: { pid: string | null; st: GameState; onClose: () => void; onTile: (t: number) => void }) {
  const p = pid ? st.players.find((x) => x.id === pid) : undefined;
  return (
    <Modal open={!!p} onClose={onClose} title={p?.name}>
      {p && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <PieceView piece={p.piece} size={64} color={p.color} />
            <div>
              <div className="text-sm text-white/50">현금</div>
              <div className="font-display text-3xl text-gold-300">{formatMoney(p.cash)}</div>
              <div className="text-sm text-white/60">총자산 {formatMoney(totalAssets(st, p.id))} · 매각 가능 {formatMoney(liquidationValue(st, p.id))}</div>
            </div>
          </div>
          {skillOf(st, p) && (
            <div className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/10 p-3 text-sm">
              <div className="font-bold text-fuchsia-200">✨ 스킬: {skillOf(st, p)!.name}</div>
              <div className="text-white/70">{skillOf(st, p)!.desc}</div>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span className="rounded bg-white/10 px-2 py-1">우대권 {p.waiverCards}</span>
            <span className="rounded bg-white/10 px-2 py-1">무전기 {p.escapeCards}</span>
            <PetChip p={p} />
            <StatusChips st={st} p={p} />
            {p.loan && <span className="rounded bg-rose-500/30 px-2 py-1">대출 {formatMoney(p.loan.amount)} · {p.loan.dueRound}라운드까지</span>}
            {p.islandTurns > 0 && <span className="rounded bg-sky-500/30 px-2 py-1">무인도 {p.islandTurns}턴</span>}
            {p.isBot && <span className="rounded bg-violet-500/30 px-2 py-1">AI {LV[p.botLevel ?? 'normal']}</span>}
          </div>
          <div className="space-y-1.5">
            {ownedTiles(st, p.id).length === 0 && <div className="text-sm text-white/40">보유 부동산 없음</div>}
            {ownedTiles(st, p.id).map((t) => {
              const o = st.props[String(t)];
              return (
                <button key={t} className="flex w-full items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10" onClick={() => onTile(t)}>
                  <span className="h-3 w-3 rounded-sm" style={{ background: TILES[t].kind === 'city' ? GROUP_COLORS[TILES[t].group!] : '#f59e0b' }} />
                  <span className="flex-1 text-left font-bold">{TILES[t].name}</span>
                  <span className="text-xs text-white/50">
                    {o.villas ? `🏡${o.villas} ` : ''}
                    {o.building ? '🏢 ' : ''}
                    {o.hotel ? '🏨 ' : ''}
                  </span>
                  <span className="text-xs text-gold-300">통행료 {formatMoney(effectiveToll(st, t, o))}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function GoldenCard({ cardId, onClose }: { cardId: number | null; onClose: () => void }) {
  const c = cardId != null ? CARDS[cardId] : null;
  return (
    <AnimatePresence>
      {c && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            initial={{ rotateY: 180, scale: 0.4, y: 80 }}
            animate={{ rotateY: 0, scale: 1, y: 0 }}
            exit={{ scale: 0.6, opacity: 0, y: -40 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className="relative w-full max-w-[280px] overflow-hidden rounded-3xl border-4 border-amber-300 p-6 text-center text-ink-950 shadow-[0_0_60px_rgba(251,191,36,.6)]"
            style={{ background: 'linear-gradient(160deg,#fef3c7,#fcd34d 60%,#f59e0b)' }}
          >
            <div className="shimmer absolute inset-0" />
            <div className="text-5xl">🔑</div>
            <div className="mt-1 text-xs font-black tracking-widest text-amber-800">황금열쇠</div>
            <div className="mt-2 font-display text-3xl">{c.title}</div>
            <div className="mt-3 text-sm font-medium leading-relaxed">{c.text}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
