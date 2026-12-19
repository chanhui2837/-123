import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TILES, SPACE_INDEX, formatMoney } from '@shared/board';
import { canUseItemNow, isLateGame, itemSlots, ownedTiles, propertyValue, skillOf, tollFor } from '@shared/engine';
import { ITEMS, type ItemDef } from '@shared/items';
import { CATEGORY_COLOR } from '@shared/skills';
import { petById } from '@shared/shop';
import type { GameAction, GameState, PlayerState } from '@shared/types';
import { Modal } from '../components/ui';

/** 플레이어 상태 아이콘 (얼음·방패·통행료 2배·쿠폰·한 번 더·아이템 수) */
export function PetChip({ p, compact }: { p: PlayerState; compact?: boolean }) {
  const pd = petById(p.pet);
  if (!pd) return null;
  return (
    <span className="rounded bg-emerald-500/30 px-1.5 py-0.5 text-emerald-100" title={`${pd.name} · ${pd.ability}: ${pd.desc}`}>
      {pd.emoji}
      {!compact && ` ${pd.name}`}
    </span>
  );
}

export function CoinChip({ p }: { p: PlayerState }) {
  if (p.isBot || !p.coins) return null;
  return (
    <span className="rounded bg-gold-500/25 px-1.5 py-0.5 text-gold-200" title="이번 게임에서 번 코인 (게임이 끝나면 받아요)">
      🪙 {p.coins}
    </span>
  );
}

export function StatusChips({ st, p, compact }: { st: GameState; p: PlayerState; compact?: boolean }) {
  if (!st.settings.special || !Array.isArray(p.items)) return null;
  const chips: [string, string, string][] = [];
  if (p.frozen > 0) chips.push(['❄️', '얼음', 'bg-sky-400/40']);
  if (p.shield) chips.push(['🛡️', '방패', 'bg-emerald-500/35']);
  if (p.tollBoost) chips.push(['💹', '통행료 2배', 'bg-yellow-500/35']);
  if (p.coupon) chips.push(['🎟️', '반값 쿠폰', 'bg-pink-500/35']);
  if (p.bonusRoll) chips.push(['⏩', '한 번 더', 'bg-orange-500/35']);
  if (p.nextDice) chips.push(['🎯', '조작 주사위', 'bg-indigo-500/40']);
  return (
    <>
      <span className="rounded bg-violet-500/30 px-1.5 py-0.5 text-violet-100" title="아이템 카드">
        🃏 {p.items.length}/{itemSlots(st, p)}
      </span>
      {chips.map(([e, label, cls]) => (
        <span key={label} className={`rounded px-1.5 py-0.5 ${cls}`} title={label}>
          {e}
          {!compact && ` ${label}`}
        </span>
      ))}
    </>
  );
}

export function SkillBadge({ st, p }: { st: GameState; p: PlayerState }) {
  const s = skillOf(st, p);
  if (!s) return null;
  return (
    <span className="rounded px-1.5 py-0.5 text-white" style={{ background: CATEGORY_COLOR[s.category] + '55' }} title={s.desc}>
      ✨ {s.name}
    </span>
  );
}

export function ItemCardView({ def, size = 'md', dim, onClick }: { def: ItemDef; size?: 'sm' | 'md'; dim?: boolean; onClick?: () => void }) {
  const w = size === 'sm' ? 'w-[58px] h-[78px]' : 'w-[72px] h-[96px]';
  return (
    <motion.button
      type="button"
      whileHover={onClick ? { y: -6, rotate: -2 } : undefined}
      whileTap={onClick ? { scale: 0.95 } : undefined}
      onClick={onClick}
      className={`relative flex ${w} shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 p-1 text-center shadow-lg transition ${dim ? 'opacity-60' : ''}`}
      style={{ background: `linear-gradient(160deg, ${def.color}, #1e1b2e 115%)`, borderColor: 'rgba(255,255,255,.45)' }}
      title={def.desc}
    >
      <span className={size === 'sm' ? 'text-2xl' : 'text-3xl'}>{def.emoji}</span>
      <span className="text-[10px] font-black leading-tight text-white drop-shadow">{def.name}</span>
      {def.attack && <span className="absolute right-1 top-0.5 text-[9px]">⚔️</span>}
    </motion.button>
  );
}

/** 보드 아래 내 아이템 카드 줄 */
export function ItemHand({ st, meId, busy, onOpen }: { st: GameState; meId: string; busy: boolean; onOpen: (i: number) => void }) {
  const me = st.players.find((p) => p.id === meId);
  if (!st.settings.special || !me || me.bankrupt || !Array.isArray(me.items)) return null;
  const slots = itemSlots(st, me);
  const usable = canUseItemNow(st, meId) && !busy;
  const usedThisTurn = me.itemUsedTurn === st.turnCounter && st.players[st.current]?.id === meId;
  return (
    <div className="panel mt-3 flex items-center gap-3 overflow-x-auto p-2.5">
      <div className="shrink-0 text-xs">
        <div className="font-bold text-violet-200">🃏 아이템 카드</div>
        <div className="text-white/50">
          {me.items.length}/{slots}장
        </div>
        <div className={`mt-0.5 text-[10px] ${usable ? 'text-emerald-300' : 'text-white/40'}`}>
          {usable ? '지금 쓸 수 있어요!' : usedThisTurn ? '이번 차례에 이미 씀' : '내 차례, 굴리기 전에 사용'}
        </div>
      </div>
      <div className="flex gap-2">
        {Array.from({ length: slots }, (_, i) => {
          const id = me.items[i];
          if (!id)
            return (
              <div key={i} className="grid h-[78px] w-[58px] shrink-0 place-items-center rounded-xl border-2 border-dashed border-white/15 text-[10px] text-white/30">
                빈칸
              </div>
            );
          return <ItemCardView key={i} def={ITEMS[id]} size="sm" dim={!usable} onClick={() => onOpen(i)} />;
        })}
      </div>
      {me.items.length === 0 && <div className="text-[11px] text-white/40">땅을 사면 아이템 카드를 받아요.</div>}
    </div>
  );
}

/** 아이템 사용 창: 대상 선택 → 사용 */
export function ItemModal({
  st,
  meId,
  index,
  busy,
  onClose,
  onUse,
  onDiscard,
}: {
  st: GameState;
  meId: string;
  index: number | null;
  busy: boolean;
  onClose: () => void;
  onUse: (a: GameAction) => Promise<boolean>;
  onDiscard: (i: number) => void;
}) {
  const me = st.players.find((p) => p.id === meId);
  const id = index != null ? me?.items?.[index] : undefined;
  const def = id ? ITEMS[id] : null;
  const [target, setTarget] = useState<string | null>(null);
  const [tile, setTile] = useState<number | null>(null);
  const [d, setD] = useState<[number, number]>([3, 4]);
  useEffect(() => {
    setTarget(null);
    setTile(null);
    setD([3, 4]);
  }, [index, id]);
  if (!me || !def || index == null) return null;

  const usable = canUseItemNow(st, meId) && !busy;
  const late = isLateGame(st);
  const opponents = st.players.filter((p) => p.id !== meId && !p.bankrupt);
  const props = Object.entries(st.props).map(([k, o]) => ({ t: Number(k), o }));
  let tiles: number[] = [];
  if (def.target === 'enemyBuilt') tiles = props.filter(({ o }) => o.owner !== meId && (o.villas || o.building || o.hotel)).map((x) => x.t);
  if (def.target === 'enemyTile') tiles = props.filter(({ o }) => o.owner !== meId).map((x) => x.t);
  if (def.target === 'ownCity') tiles = ownedTiles(st, meId).filter((t) => TILES[t].kind === 'city' && !st.props[String(t)].hotel);
  if (def.target === 'anyTile') tiles = TILES.map((_, i) => i).filter((i) => i !== SPACE_INDEX && i !== me.pos);
  tiles.sort((a, b) => a - b);

  const ready =
    def.target === 'none' || def.target === 'dice' || (def.target === 'player' ? !!target : tile != null);
  const blockedReason = !usable ? (st.players[st.current]?.id !== meId ? '내 차례에 쓸 수 있어요.' : me.itemUsedTurn === st.turnCounter ? '아이템은 한 차례에 1장만 쓸 수 있어요.' : '주사위를 굴리기 전에 쓸 수 있어요.') : def.lateOnly && !late ? '후반전(2라운드)부터 쓸 수 있어요.' : '';

  const ownerName = (t: number) => st.players.find((p) => p.id === st.props[String(t)]?.owner)?.name;
  const tileLabel = (t: number) => {
    const o = st.props[String(t)];

    if (def.id === 'takeover') return `${ownerName(t)} · ${formatMoney(propertyValue(t, o))}`;
    if (def.id === 'demolish') return `${ownerName(t)} · ${o.hotel ? '호텔' : o.building ? '빌딩' : `별장 ${o.villas}`}`;
    if (def.id === 'freeBuild') return o.building ? '빌딩→호텔' : o.villas >= 2 ? '별장→빌딩' : `별장 ${o.villas}→${o.villas + 1}`;
    if (o) return `${ownerName(t)}${o.owner !== meId ? ` · ${formatMoney(tollFor(t, o))}` : ''}`;
    return TILES[t].price ? formatMoney(TILES[t].price!) : '';
  };

  const submit = async () => {
    const a: GameAction = { type: 'USE_ITEM', index };
    if (def.target === 'player') a.target = target!;
    if (def.target === 'dice') a.dice = d;
    if (tile != null) a.tile = tile;
    if (await onUse(a)) onClose();
  };

  return (
    <Modal open onClose={onClose} title={`${def.emoji} ${def.name}`}>
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <ItemCardView def={def} />
          <div className="text-sm text-white/80">
            {def.desc}
            {def.attack && <div className="mt-1 text-[11px] text-rose-200">⚔️ 공격 카드 · 방어 스킬을 가진 말에게는 막힐 수 있어요.</div>}
            {def.lateOnly && <div className="mt-1 text-[11px] text-amber-200">후반전(건물을 지을 수 있을 때)에만 쓸 수 있어요.</div>}
          </div>
        </div>

        {def.target === 'player' && (
          <div>
            <div className="mb-1 text-xs text-white/60">대상 고르기</div>
            <div className="grid grid-cols-2 gap-1.5">
              {opponents.map((p) => (
                <button
                  key={p.id}
                  className={`rounded-xl border px-2 py-2 text-left text-xs ${target === p.id ? 'border-gold-300 bg-gold-500/20' : 'border-white/10 bg-white/5'}`}
                  onClick={() => setTarget(p.id)}
                >
                  <div className="font-bold" style={{ color: p.color }}>
                    {p.name}
                  </div>
                  <div className="text-white/50">
                    {formatMoney(p.cash)} · 🃏{p.items?.length ?? 0}
                    {p.islandTurns > 0 && ' · 🏝️'}
                    {p.frozen > 0 && ' · ❄️'}
                  </div>
                  {skillOf(st, p) && <div className="truncate text-[10px] text-fuchsia-200">✨ {skillOf(st, p)!.name}</div>}
                </button>
              ))}
            </div>
          </div>
        )}

        {tiles.length > 0 || def.target === 'none' || def.target === 'player' || def.target === 'dice' ? null : (
          <div className="rounded-xl bg-white/5 p-3 text-center text-sm text-white/50">고를 수 있는 칸이 없어요.</div>
        )}
        {tiles.length > 0 && (
          <div>
            <div className="mb-1 text-xs text-white/60">칸 고르기</div>
            <div className="scroll-thin grid max-h-[240px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {tiles.map((t) => (
                <button
                  key={t}
                  className={`rounded-lg border px-2 py-1.5 text-left text-xs ${tile === t ? 'border-gold-300 bg-gold-500/20' : 'border-white/10 bg-white/5'}`}
                  onClick={() => setTile(t)}
                >
                  <div className="truncate font-bold">{TILES[t].name}</div>
                  <div className="truncate text-[10px] text-white/50">{tileLabel(t)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {def.target === 'dice' && (
          <div className="space-y-2">
            {[0, 1].map((k) => (
              <div key={k} className="flex items-center gap-1.5">
                <span className="w-14 text-xs text-white/60">주사위 {k + 1}</span>
                {[1, 2, 3, 4, 5, 6].map((v) => (
                  <button
                    key={v}
                    className={`h-9 w-9 rounded-lg border text-lg font-black ${d[k] === v ? 'border-gold-300 bg-gold-500 text-ink-950' : 'border-white/15 bg-white/5'}`}
                    onClick={() => setD((x) => (k === 0 ? [v, x[1]] : [x[0], v]))}
                  >
                    {v}
                  </button>
                ))}
              </div>
            ))}
            <div className="text-xs text-white/60">
              합 <b>{d[0] + d[1]}</b>
              {d[0] === d[1] && ' (더블!)'} → {me.islandTurns > 0 ? (d[0] === d[1] ? '무인도 탈출' : '무인도에 그대로') : TILES[(me.pos + d[0] + d[1]) % TILES.length].name}
            </div>
          </div>
        )}

        {blockedReason && <div className="rounded-lg bg-amber-500/15 p-2 text-center text-xs text-amber-200">{blockedReason}</div>}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={!usable || !ready || !!blockedReason} onClick={submit}>
            사용하기
          </button>
          <button
            className="btn-ghost text-sm"
            disabled={busy}
            onClick={() => {
              if (confirm(`「${def.name}」 카드를 버릴까요?`)) {
                onDiscard(index);
                onClose();
              }
            }}
          >
            버리기
          </button>
        </div>
      </div>
    </Modal>
  );
}
