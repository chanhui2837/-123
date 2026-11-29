// AI 봇: 게임 상황을 분석해 결정을 내린다. (무작위 행동 아님)
import { BOARD_SIZE, COLUMBIA_INDEX, SPACE_FEE, SPACE_INDEX, TILES, isProperty } from '../shared/board.js';
import {
  buildCost,
  currentPlayer,
  forceTimeoutAction,
  liquidationValue,
  ownedTiles,
  ownership,
  playerById,
  propertyValue,
  tollFor,
  totalAssets,
} from '../shared/engine.js';
import type { BotLevel, GameAction, GameState, Ownership, PlayerState, Trade } from '../shared/types.js';

/** 주사위 2개 합 k(2..12)의 확률 */
export const DICE_P: number[] = (() => {
  const p = new Array(13).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) p[a + b] += 1 / 36;
  return p;
})();

function opponents(st: GameState, me: PlayerState) {
  return st.players.filter((p) => !p.bankrupt && p.id !== me.id);
}

/** 다음 굴림에서 상대 q가 tile에 도착할 확률 */
function landProb(from: number, tile: number) {
  const d = (tile - from + BOARD_SIZE) % BOARD_SIZE;
  return d >= 2 && d <= 12 ? DICE_P[d] : 0;
}

const LAP_HIT = 0.14; // 한 바퀴당 특정 칸에 멈출 대략적 확률

function remainingRounds(st: GameState) {
  return st.settings.maxRounds > 0 ? Math.max(1, st.settings.maxRounds - st.round + 1) : 15;
}

/** 이 칸이 앞으로 벌어들일 기대 통행료 */
function expectedIncome(st: GameState, me: PlayerState, tile: number, o: Ownership | undefined) {
  const opp = opponents(st, me);
  const toll = tollFor(tile, o ?? { owner: me.id, villas: 0, building: false, hotel: false, boughtTurn: 0 });
  const rounds = remainingRounds(st);
  let immediate = 0;
  for (const q of opp) immediate += landProb(q.pos, tile);
  const laps = rounds / 5.5; // 한 바퀴에 약 5.5턴
  return toll * (immediate + opp.length * LAP_HIT * laps);
}

/** 다음 굴림에서 내가 낼 수 있는 통행료의 최대값과 기대값 */
function dangerAhead(st: GameState, me: PlayerState) {
  let max = 0,
    exp = 0;
  for (let k = 2; k <= 12; k++) {
    const t = (me.pos + k) % BOARD_SIZE;
    const o = ownership(st, t);
    if (o && o.owner !== me.id) {
      const toll = tollFor(t, o);
      max = Math.max(max, toll);
      exp += DICE_P[k] * toll;
    }
  }
  return { max, exp };
}

function maxOpponentToll(st: GameState, me: PlayerState) {
  let m = 0;
  for (const [k, o] of Object.entries(st.props)) if (o.owner !== me.id) m = Math.max(m, tollFor(Number(k), o));
  return m;
}

/** 손에 남겨둘 현금 */
export function reserveFor(st: GameState, me: PlayerState, level: BotLevel) {
  if (level === 'easy') return 30;
  const maxToll = maxOpponentToll(st, me);
  if (level === 'normal') return Math.max(25, Math.round(maxToll * 0.5));
  // hard: 파산 위험 분석 — 가까운 위험 + 보드 전체 위험 + 상대들이 공격적인지
  const { max } = dangerAhead(st, me);
  const liquid = liquidationValue(st, me.id);
  const leading = totalAssets(st, me.id) >= Math.max(...opponents(st, me).map((p) => totalAssets(st, p.id)), 0);
  let r = Math.max(25, max * 0.9, maxToll * 0.45);
  r -= liquid * 0.25; // 처분 가능한 자산이 많으면 덜 보수적
  if (leading) r *= 0.8; // 앞서고 있으면 공격적
  else r *= 1.1;
  return Math.max(20, Math.round(r));
}

function tileScore(st: GameState, me: PlayerState, tile: number, level: BotLevel) {
  const t = TILES[tile];
  if (!isProperty(t)) return 0;
  if (level === 'easy') return t.price ?? 0;
  const base = expectedIncome(st, me, tile, undefined);
  // 도시는 건물 잠재력 가산
  const potential = t.kind === 'city' ? (t.hotelToll ?? 0) * 0.35 * opponents(st, me).length * LAP_HIT * (remainingRounds(st) / 5.5) : 0;
  return base + potential;
}

function decideBuy(st: GameState, me: PlayerState, level: BotLevel, tile: number): boolean {
  const price = TILES[tile].price ?? 0;
  const left = me.cash - price;
  if (left < 0) return false;
  const reserve = reserveFor(st, me, level);
  if (level === 'easy') return left >= reserve;
  if (level === 'normal') {
    if (TILES[tile].kind === 'special') return left >= reserve * 0.6;
    return left >= reserve;
  }
  // hard: 기대 가치 / 가격
  const score = tileScore(st, me, tile, level);
  const roi = score / Math.max(1, price);
  if (left >= reserve) return roi > 0.25 || st.round < 6;
  return roi > 1.2 && left >= reserve * 0.55;
}

function decideBuild(st: GameState, me: PlayerState, level: BotLevel, tile: number): GameAction {
  const o = ownership(st, tile)!;
  const t = TILES[tile];
  const reserve = reserveFor(st, me, level);
  let budget = me.cash - reserve;
  if (level === 'easy') {
    if (o.villas < 2 && budget >= (t.villaCost ?? 0) + 20) return { type: 'BUILD', villas: 1, building: false, hotel: false };
    return { type: 'PASS' };
  }
  if (level === 'hard') {
    // 상대가 이 칸 뒤 2~12칸에 많이 있으면 더 과감하게
    const near = opponents(st, me).reduce((s, q) => s + landProb(q.pos, tile), 0);
    budget = Math.min(me.cash, budget + Math.round(near * 120));
  }
  if (budget <= 0) return { type: 'PASS' };
  // 가능한 조합 중 (통행료 증가/비용) 최대, 예산 내
  let best: { v: number; b: boolean; h: boolean; gain: number } | null = null;
  for (let v = 0; v <= 2 - o.villas; v++)
    for (const b of o.building ? [false] : [false, true])
      for (const h of o.hotel ? [false] : [false, true]) {
        if (v === 0 && !b && !h) continue;
        const cost = buildCost(tile, v, b, h);
        if (cost > budget) continue;
        const gain = v * (t.villaToll ?? 0) + (b ? t.buildingToll ?? 0 : 0) + (h ? t.hotelToll ?? 0 : 0);
        const score = level === 'normal' ? gain : gain + gain / Math.max(1, cost); // hard는 효율도 고려
        if (!best || score > best.gain) best = { v, b, h, gain: score };
      }
  if (!best) return { type: 'PASS' };
  return { type: 'BUILD', villas: best.v, building: best.b, hotel: best.h };
}

function decideSpace(st: GameState, me: PlayerState, level: BotLevel): GameAction {
  const col = ownership(st, COLUMBIA_INDEX);
  const fee = col?.owner === me.id ? 0 : SPACE_FEE;
  if (me.cash < fee + 5) return { type: 'ROLL' };
  let best = -1,
    bestScore = -Infinity;
  for (let t = 0; t < BOARD_SIZE; t++) {
    if (t === SPACE_INDEX) continue;
    const tile = TILES[t];
    let s = 0;
    const wraps = t < SPACE_INDEX;
    if (wraps) s += 20;
    if (tile.kind === 'fundReceive') s += st.fund;
    if (tile.kind === 'island') s -= 40;
    if (tile.kind === 'fundPay') s -= 15;
    if (tile.kind === 'key') s += 2;
    if (isProperty(tile)) {
      const o = ownership(st, t);
      if (!o) {
        if (me.cash - fee - (tile.price ?? 0) >= 20) s += level === 'easy' ? (tile.price ?? 0) * 0.3 : tileScore(st, me, t, level) * 0.5 + 10;
      } else if (o.owner === me.id) {
        s += tile.kind === 'city' ? 12 : 0;
      } else {
        s -= tollFor(t, o) * 1.5;
      }
    }
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  if (best < 0 || bestScore < 5) return { type: 'ROLL' };
  return { type: 'SPACE_TRAVEL', target: best };
}

function decideDebt(st: GameState, me: PlayerState, level: BotLevel): GameAction | null {
  if (level !== 'hard') return forceTimeoutAction(st);
  const pd = st.pending;
  if (pd?.kind !== 'debt') return null;
  if (me.cash >= pd.amount) return { type: 'PAY_DEBT' };
  if (me.cash + liquidationValue(st, me.id) < pd.amount) return { type: 'BANKRUPT' };
  // 수익 효율이 가장 낮은 건물부터 판다
  let best: { tile: number; part: 'villa' | 'building' | 'hotel' | 'all'; eff: number } | null = null;
  for (const tile of ownedTiles(st, me.id)) {
    const o = ownership(st, tile)!;
    const t = TILES[tile];
    const cand: Array<['villa' | 'building' | 'hotel', number, number]> = [];
    if (o.villas > 0) cand.push(['villa', t.villaToll ?? 0, t.villaCost ?? 1]);
    if (o.building) cand.push(['building', t.buildingToll ?? 0, t.buildingCost ?? 1]);
    if (o.hotel) cand.push(['hotel', t.hotelToll ?? 0, t.hotelCost ?? 1]);
    for (const [part, toll, cost] of cand) {
      const eff = toll / cost;
      if (!best || eff < best.eff) best = { tile, part, eff };
    }
  }
  if (best) return { type: 'SELL', tile: best.tile, part: best.part };
  let worst = -1,
    worstScore = Infinity;
  for (const tile of ownedTiles(st, me.id)) {
    const s = expectedIncome(st, me, tile, ownership(st, tile)) / Math.max(1, propertyValue(tile, ownership(st, tile)));
    if (s < worstScore) {
      worstScore = s;
      worst = tile;
    }
  }
  return { type: 'SELL', tile: worst, part: 'all' };
}

/** 현재 차례인 봇의 행동 */
export function botDecide(st: GameState, botId: string): GameAction | null {
  const me = playerById(st, botId);
  if (!me || me.bankrupt || currentPlayer(st).id !== botId || st.status !== 'playing') return null;
  const level = me.botLevel ?? 'normal';
  switch (st.phase) {
    case 'roll':
      if (me.islandTurns > 0 && me.escapeCards > 0) {
        if (level !== 'hard') return { type: 'USE_ESCAPE' };
        // 고급: 판 위에 상대 땅이 많으면 무인도에 머무는 게 안전
        const oppProps = Object.values(st.props).filter((o) => o.owner !== me.id).length;
        if (oppProps < 8) return { type: 'USE_ESCAPE' };
      }
      return { type: 'ROLL' };
    case 'space':
      return decideSpace(st, me, level);
    case 'buy':
      if (st.pending?.kind !== 'buy') return null;
      return decideBuy(st, me, level, st.pending.tile) ? { type: 'BUY' } : { type: 'PASS' };
    case 'build':
      if (st.pending?.kind !== 'build') return null;
      return decideBuild(st, me, level, st.pending.tile);
    case 'waiver': {
      if (st.pending?.kind !== 'waiver') return null;
      const amt = st.pending.amount;
      const use = level === 'easy' ? true : level === 'normal' ? amt >= 15 : amt >= 25 || amt > me.cash * 0.25;
      return use ? { type: 'USE_WAIVER' } : { type: 'PASS' };
    }
    case 'debt':
      return decideDebt(st, me, level);
    default:
      return null;
  }
}

function tileWorthTo(st: GameState, me: PlayerState, tile: number, level: BotLevel) {
  const o = ownership(st, tile);
  const v = propertyValue(tile, o);
  if (level === 'easy') return v;
  if (level === 'normal') return v * 1.15;
  return v * 0.7 + expectedIncome(st, me, tile, o) * 0.8;
}

/** 받은 거래에 대한 판단 */
export function botEvaluateTrade(st: GameState, botId: string, tr: Trade): boolean {
  const me = playerById(st, botId);
  if (!me) return false;
  const level = me.botLevel ?? 'normal';
  const get = tr.offerCash + tr.offerTiles.reduce((s, t) => s + tileWorthTo(st, me, t, level), 0);
  const give = tr.requestCash + tr.requestTiles.reduce((s, t) => s + tileWorthTo(st, me, t, level), 0);
  const cashAfter = me.cash + tr.offerCash - tr.requestCash;
  if (level === 'easy') return get >= give;
  const reserve = reserveFor(st, me, level);
  if (cashAfter < Math.min(reserve, me.cash)) return false;
  if (level === 'normal') return get >= give * 1.05;
  // hard: 상대를 너무 키워주는 거래는 거절 (상대 총자산이 1위가 되는 경우)
  const other = playerById(st, tr.from)!;
  const otherGain = give - get;
  const otherAfter = totalAssets(st, other.id) + otherGain;
  if (otherAfter > totalAssets(st, me.id) * 1.4 && tr.requestTiles.length > 0) return false;
  return get >= give * 1.1;
}

/** 봇이 먼저 거래를 제안할지 (중급/고급) */
export function botProposeTrade(st: GameState, botId: string): GameAction | null {
  const me = playerById(st, botId);
  if (!me || me.bankrupt) return null;
  const level = me.botLevel ?? 'normal';
  if (level === 'easy') return null;
  if (st.trades.some((t) => t.status === 'pending' && t.from === me.id)) return null;
  const reserve = reserveFor(st, me, level);
  const spare = me.cash - reserve * 1.5;
  if (spare < 30) return null;
  // 상대의 건물 없는 땅 중 나에게 가치가 큰 것을 현금으로 사들이기
  let best: { tile: number; owner: string; offer: number; gain: number } | null = null;
  for (const [k, o] of Object.entries(st.props)) {
    const tile = Number(k);
    if (o.owner === me.id || o.villas || o.building || o.hotel) continue;
    const owner = playerById(st, o.owner);
    if (!owner || owner.bankrupt) continue;
    const value = propertyValue(tile, o);
    const offer = Math.round(value * (level === 'hard' ? 1.25 : 1.35));
    if (offer > spare) continue;
    const gain = tileWorthTo(st, me, tile, level) - offer;
    if (gain > 0 && (!best || gain > best.gain)) best = { tile, owner: owner.id, offer, gain };
  }
  if (!best) return null;
  return { type: 'PROPOSE_TRADE', to: best.owner, offerCash: best.offer, offerTiles: [], requestCash: 0, requestTiles: [best.tile] };
}
