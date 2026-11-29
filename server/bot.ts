// AI 봇: 게임 상황을 분석해 결정을 내린다. (무작위 행동 아님) 금액 단위: 천원
import { BOARD_SIZE, LOAN_MAX, SPACE_INDEX, TILES, isProperty } from '../shared/board.js';
import {
  buildCost,
  currentPlayer,
  effectiveToll,
  forceTimeoutAction,
  isLateGame,
  liquidationValue,
  ownedTiles,
  ownership,
  playerById,
  propertyValue,
  tollFor,
  totalAssets,
} from '../shared/engine.js';
import type { BotLevel, GameAction, GameState, LoanRequest, Ownership, PlayerState, Trade } from '../shared/types.js';

export const DICE_P: number[] = (() => {
  const p = new Array(13).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) p[a + b] += 1 / 36;
  return p;
})();

function opponents(st: GameState, me: PlayerState) {
  return st.players.filter((p) => !p.bankrupt && p.id !== me.id);
}

function landProb(from: number, tile: number) {
  const d = (tile - from + BOARD_SIZE) % BOARD_SIZE;
  return d >= 2 && d <= 12 ? DICE_P[d] : 0;
}

const LAP_HIT = 0.14;

function remainingRounds(st: GameState) {
  return st.settings.maxRounds > 0 ? Math.max(1, st.settings.maxRounds - st.round + 1) : 15;
}

function expectedIncome(st: GameState, me: PlayerState, tile: number, o: Ownership | undefined) {
  const toll = tollFor(tile, o ?? { owner: me.id, villas: 0, building: false, hotel: false, boughtTurn: 0 });
  const opp = opponents(st, me);
  let immediate = 0;
  for (const q of opp) immediate += landProb(q.pos, tile);
  return toll * (immediate + opp.length * LAP_HIT * (remainingRounds(st) / 5.5));
}

function dangerAhead(st: GameState, me: PlayerState) {
  let max = 0;
  for (let k = 2; k <= 12; k++) {
    const t = (me.pos + k) % BOARD_SIZE;
    const o = ownership(st, t);
    if (o && o.owner !== me.id) max = Math.max(max, effectiveToll(st, t, o));
  }
  return max;
}

function maxOpponentToll(st: GameState, me: PlayerState) {
  let m = 0;
  for (const [k, o] of Object.entries(st.props)) if (o.owner !== me.id) m = Math.max(m, effectiveToll(st, Number(k), o));
  return m;
}

export function reserveFor(st: GameState, me: PlayerState, level: BotLevel) {
  if (level === 'easy') return 300;
  const maxToll = maxOpponentToll(st, me);
  if (level === 'normal') return Math.max(250, Math.round(maxToll * 0.5));
  const liquid = liquidationValue(st, me.id);
  const leading = totalAssets(st, me.id) >= Math.max(0, ...opponents(st, me).map((p) => totalAssets(st, p.id)));
  let r = Math.max(250, dangerAhead(st, me) * 0.9, maxToll * 0.45);
  r -= liquid * 0.2; // 건물·땅은 산 값에 팔 수 있으므로 덜 보수적
  r *= leading ? 0.8 : 1.1;
  return Math.max(200, Math.round(r));
}

function tileScore(st: GameState, me: PlayerState, tile: number, level: BotLevel) {
  const t = TILES[tile];
  if (!isProperty(t)) return 0;
  if (level === 'easy') return t.price ?? 0;
  const base = expectedIncome(st, me, tile, undefined);
  const potential = t.kind === 'city' ? (t.hotelToll ?? 0) * 0.35 * opponents(st, me).length * LAP_HIT * (remainingRounds(st) / 5.5) : 0;
  return base + potential;
}

function decideBuy(st: GameState, me: PlayerState, level: BotLevel, tile: number): boolean {
  const price = TILES[tile].price ?? 0;
  const left = me.cash - price;
  if (left < 0) return false;
  const reserve = reserveFor(st, me, level);
  if (!isLateGame(st)) return left >= (level === 'easy' ? 300 : 150); // 전반전은 땅 모으기
  if (level === 'easy') return left >= reserve;
  if (level === 'normal') return TILES[tile].kind === 'special' ? left >= reserve * 0.6 : left >= reserve;
  const roi = tileScore(st, me, tile, level) / Math.max(1, price);
  if (left >= reserve) return roi > 0.25 || st.round < 6;
  return roi > 1.2 && left >= reserve * 0.55;
}

/** 굴리기 전 건설: 한 번에 하나씩 (서버가 반복 호출) */
function decideBuild(st: GameState, me: PlayerState, level: BotLevel): GameAction | null {
  if (!isLateGame(st) || st.phase !== 'roll' || me.islandTurns > 0) return null;
  const reserve = reserveFor(st, me, level);
  let best: { tile: number; kind: 'villa' | 'building' | 'hotel'; score: number } | null = null;
  for (const tile of ownedTiles(st, me.id)) {
    if (TILES[tile].kind !== 'city') continue;
    const o = ownership(st, tile)!;
    const traffic = opponents(st, me).reduce((s, q) => s + landProb(q.pos, tile), 0) + LAP_HIT;
    for (const kind of ['villa', 'building', 'hotel'] as const) {
      if (level === 'easy' && kind !== 'villa') continue;
      const cost = buildCost(tile, o, kind);
      if (cost == null || cost <= 0) continue;
      let budget = me.cash - reserve;
      if (level === 'hard') budget += Math.round(traffic * 600);
      if (cost > Math.min(budget, me.cash)) continue;
      const after: Ownership = { ...o, villas: kind === 'villa' ? o.villas + 1 : 0, building: kind === 'building', hotel: kind === 'hotel' };
      const gain = tollFor(tile, after) - tollFor(tile, o);
      const score = level === 'easy' ? gain : level === 'normal' ? gain / cost : (gain * traffic) / cost;
      if (!best || score > best.score) best = { tile, kind, score };
    }
  }
  return best ? { type: 'BUILD', tile: best.tile, kind: best.kind } : null;
}

function decideSpace(st: GameState, me: PlayerState, level: BotLevel): GameAction {
  let best = -1,
    bestScore = -Infinity;
  for (let t = 0; t < BOARD_SIZE; t++) {
    if (t === SPACE_INDEX) continue;
    const tile = TILES[t];
    let s = t < SPACE_INDEX ? 200 : 0; // 출발지 통과 시 월급
    if (tile.kind === 'fundReceive') s += st.fund;
    if (tile.kind === 'island') s += level === 'hard' && maxOpponentToll(st, me) > me.cash * 0.5 ? 150 : -300;
    if (tile.kind === 'fundPay') s -= 150;
    if (isProperty(tile)) {
      const o = ownership(st, t);
      if (!o) {
        if (me.cash - (tile.price ?? 0) >= 200) s += level === 'easy' ? (tile.price ?? 0) * 0.5 : tileScore(st, me, t, level) * 0.5 + 100;
      } else if (o.owner !== me.id) s -= effectiveToll(st, t, o) * 1.5;
    }
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  if (best < 0 || bestScore < 50) return { type: 'ROLL' };
  return { type: 'SPACE_TRAVEL', target: best };
}

function decideDebt(st: GameState, me: PlayerState, level: BotLevel): GameAction | null {
  const pd = st.pending;
  if (pd?.kind !== 'debt') return null;
  if (st.loanRequest?.player === me.id) return null; // 대출 응답 대기
  if (me.cash >= pd.amount) return { type: 'PAY_DEBT' };
  const liquid = liquidationValue(st, me.id);
  if (me.cash + liquid < pd.amount) {
    const need = pd.amount - me.cash - liquid;
    if (!me.loanUsed && !st.loanRequest && level !== 'easy' && need <= LOAN_MAX) return { type: 'REQUEST_LOAN', amount: Math.min(LOAN_MAX, Math.ceil((need + 50) / 10) * 10) };
    return { type: 'BANKRUPT' };
  }
  const creditor = playerById(st, String(pd.to));
  if (creditor && level === 'hard') {
    const fit = ownedTiles(st, me.id)
      .map((t) => ({ t, v: propertyValue(t, ownership(st, t)) }))
      .filter((x) => x.v >= pd.amount && x.v <= pd.amount * 1.1)
      .sort((a, b) => a.v - b.v)[0];
    if (fit) return { type: 'GIVE_DEED', tile: fit.t };
  }
  if (level !== 'hard') return forceTimeoutAction(st);
  let best: { tile: number; part: 'villa' | 'building' | 'hotel'; eff: number } | null = null;
  for (const tile of ownedTiles(st, me.id)) {
    const o = ownership(st, tile)!;
    const part = o.hotel ? 'hotel' : o.building ? 'building' : o.villas ? 'villa' : null;
    if (!part) continue;
    const eff = expectedIncome(st, me, tile, o) / Math.max(1, propertyValue(tile, o));
    if (!best || eff < best.eff) best = { tile, part, eff };
  }
  if (best) return { type: 'SELL', tile: best.tile, part: best.part };
  if (me.waiverCards) return { type: 'SELL_CARD', card: 'waiver' };
  if (me.escapeCards) return { type: 'SELL_CARD', card: 'escape' };
  let worst = -1,
    ws = Infinity;
  for (const tile of ownedTiles(st, me.id)) {
    const s = expectedIncome(st, me, tile, ownership(st, tile)) / Math.max(1, propertyValue(tile, ownership(st, tile)));
    if (s < ws) {
      ws = s;
      worst = tile;
    }
  }
  return { type: 'SELL', tile: worst, part: 'all' };
}

export function botDecide(st: GameState, botId: string): GameAction | null {
  const me = playerById(st, botId);
  if (!me || me.bankrupt || currentPlayer(st).id !== botId || st.status !== 'playing') return null;
  const level = me.botLevel ?? 'normal';
  if (st.loanRequest?.player === me.id) return null;
  switch (st.phase) {
    case 'roll': {
      if (me.loan && level !== 'easy') {
        const due = me.loan.dueRound - st.round;
        const spare = me.cash - reserveFor(st, me, level);
        if (spare > 0 && (due <= 1 || spare >= me.loan.amount)) return { type: 'REPAY_LOAN', amount: Math.min(me.loan.amount, spare) };
      }
      const b = decideBuild(st, me, level);
      if (b) return b;
      if (me.islandTurns > 0 && me.escapeCards > 0) {
        if (level !== 'hard') return { type: 'USE_ESCAPE' };
        if (maxOpponentToll(st, me) < me.cash * 0.3) return { type: 'USE_ESCAPE' };
      }
      return { type: 'ROLL' };
    }
    case 'space':
      return decideSpace(st, me, level);
    case 'buy':
      if (st.pending?.kind !== 'buy') return null;
      return decideBuy(st, me, level, st.pending.tile) ? { type: 'BUY' } : { type: 'PASS' };
    case 'waiver': {
      if (st.pending?.kind !== 'waiver') return null;
      const amt = st.pending.amount;
      const use = level === 'easy' ? true : level === 'normal' ? amt >= 150 : amt >= 250 || amt > me.cash * 0.25;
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

function cardWorth(c: { waiver: number; escape: number } | undefined) {
  return (c?.waiver ?? 0) * 300 + (c?.escape ?? 0) * 200;
}

export function botEvaluateTrade(st: GameState, botId: string, tr: Trade): boolean {
  const me = playerById(st, botId);
  if (!me) return false;
  const level = me.botLevel ?? 'normal';
  const get = tr.offerCash + cardWorth(tr.offerCards) + tr.offerTiles.reduce((s, t) => s + tileWorthTo(st, me, t, level), 0);
  const give = tr.requestCash + cardWorth(tr.requestCards) + tr.requestTiles.reduce((s, t) => s + tileWorthTo(st, me, t, level), 0);
  const cashAfter = me.cash + tr.offerCash - tr.requestCash;
  if (level === 'easy') return get >= give;
  if (cashAfter < Math.min(reserveFor(st, me, level), me.cash)) return false;
  if (level === 'normal') return get >= give * 1.05;
  const other = playerById(st, tr.from)!;
  if (totalAssets(st, other.id) + (give - get) > totalAssets(st, me.id) * 1.4 && tr.requestTiles.length > 0) return false;
  return get >= give * 1.1;
}

/** 다른 사람의 대출 신청에 대한 판단 */
export function botEvaluateLoan(st: GameState, botId: string, lr: LoanRequest): boolean {
  const me = playerById(st, botId);
  const borrower = playerById(st, lr.player);
  if (!me || !borrower) return false;
  const level = me.botLevel ?? 'normal';
  if (level === 'easy') return true;
  const leader = Math.max(...st.players.filter((p) => !p.bankrupt).map((p) => totalAssets(st, p.id)));
  const theirs = totalAssets(st, borrower.id);
  if (level === 'normal') return theirs < leader;
  return theirs < totalAssets(st, me.id) && theirs < leader;
}

export function botProposeTrade(st: GameState, botId: string): GameAction | null {
  const me = playerById(st, botId);
  if (!me || me.bankrupt) return null;
  const level = me.botLevel ?? 'normal';
  if (level === 'easy') return null;
  if (st.trades.some((t) => t.status === 'pending' && t.from === me.id)) return null;
  const spare = me.cash - reserveFor(st, me, level) * 1.5;
  if (spare < 300) return null;
  let best: { tile: number; owner: string; offer: number; gain: number } | null = null;
  for (const [k, o] of Object.entries(st.props)) {
    const tile = Number(k);
    if (o.owner === me.id || o.villas || o.building || o.hotel) continue;
    const owner = playerById(st, o.owner);
    if (!owner || owner.bankrupt) continue;
    const offer = Math.round(propertyValue(tile, o) * (level === 'hard' ? 1.25 : 1.35));
    if (offer > spare) continue;
    const gain = tileWorthTo(st, me, tile, level) - offer;
    if (gain > 0 && (!best || gain > best.gain)) best = { tile, owner: owner.id, offer, gain };
  }
  if (!best) return null;
  return { type: 'PROPOSE_TRADE', to: best.owner, offerCash: best.offer, offerTiles: [], requestCash: 0, requestTiles: [best.tile] };
}
