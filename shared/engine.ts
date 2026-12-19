// 서버 권한 게임 엔진. 상태를 복제한 뒤 규칙을 적용하고, 실패하면 원본을 건드리지 않는다(원자성).
// 금액 단위: 천원
import {
  BOARD_SIZE,
  CARDS,
  COLUMBIA_INDEX,
  ESCAPE_CARD_SELL,
  FUND_PAY,
  ISLAND_INDEX,
  ISLAND_TURNS,
  LOAN_MAX,
  LOAN_ROUNDS,
  SALARY,
  SPACE_FEE,
  SPACE_INDEX,
  START_CASH,
  START_CASH_2P,
  TILES,
  WAIVER_CARD_SELL,
  isProperty,
  formatMoney,
} from './board.js';
import type {
  CardCounts,
  GameAction,
  GameEvent,
  GameSettings,
  GameState,
  LogEntry,
  Ownership,
  PieceRef,
  PlayerState,
  Trade,
  TradeTerms,
  BotLevel,
} from './types.js';
import { skillForPiece, type SkillDef } from './skills.js';

export type Rng = (maxExclusive: number) => number;
export const defaultRng: Rng = (n) => Math.floor(Math.random() * n);
/** applyAction 동안 쓰는 난수 (확률 스킬용) */
let RNG: Rng = defaultRng;
export const PLAYER_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'];

export interface NewPlayer {
  id: string;
  userId: string | null;
  name: string;
  isBot: boolean;
  botLevel?: BotLevel;
  piece: PieceRef;
  avatar?: string | null;
}

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createGame(
  id: string,
  players: NewPlayer[],
  settings: Partial<GameSettings> & { maxRounds: number; turnTimeoutSec: number },
  mode: GameState['mode'],
  rng: Rng = defaultRng,
  partyName?: string,
): GameState {
  if (players.length < 2 || players.length > 4) throw new Error('플레이어는 2~4명이어야 합니다.');
  const now = Date.now();
  const order = shuffle(players, rng);
  const cash = players.length === 2 ? START_CASH_2P : START_CASH;
  const ps: PlayerState[] = order.map((p, i) => ({
    ...p,
    color: PLAYER_COLORS[i],
    cash,
    pos: 0,
    islandTurns: 0,
    doubles: 0,
    escapeCards: 0,
    waiverCards: 0,
    spaceTravel: false,
    bankrupt: false,
    connected: p.isBot,
    freedRoll: false,
    laps: 0,
    loan: null,
    loanUsed: false,
  }));
  const st: GameState = {
    id,
    version: 1,
    status: 'playing',
    mode,
    partyName,
    settings: { halves: settings.halves !== false, special: !!settings.special, maxRounds: settings.maxRounds, turnTimeoutSec: settings.turnTimeoutSec },
    players: ps,
    current: 0,
    round: 1,
    turnCounter: 1,
    phase: 'roll',
    pending: null,
    props: {},
    fund: 0,
    dice: null,
    deck: shuffle(CARDS.map((c) => c.id), rng),
    deckPos: 0,
    log: [],
    chat: [],
    trades: [],
    createdAt: now,
    startedAt: now,
    turnStartedAt: now,
    bankruptOrder: [],
    lastCard: null,
    heldCards: {},
    loanRequest: null,
  };
  log(st, `게임 시작! 순서: ${ps.map((p) => p.name).join(' → ')} · 시작 자금 ${formatMoney(cash)}원`, 'system');
  if (st.settings.special) log(st, `✨ 스페셜 모드! 말마다 스킬이 있어요: ${ps.map((p) => `${p.name}(${skillForPiece(p.piece)?.name ?? '없음'})`).join(', ')}`, 'skill');
  if (st.settings.halves) log(st, '📣 전반전(1라운드): 땅만 살 수 있어요. 건물·세금·특수 증서 통행료는 후반전(2라운드)부터!', 'system');
  log(st, `${ps[0].name}님의 차례입니다.`, 'turn', ps[0].id);
  return st;
}

// ------------------------------------------------------------
// 조회 헬퍼
// ------------------------------------------------------------
function log(st: GameState, text: string, kind: LogEntry['kind'] = 'info', player?: string) {
  st.log.push({ t: Date.now(), text, kind, player });
  if (st.log.length > 300) st.log.splice(0, st.log.length - 300);
}

export function playerById(st: GameState, id: string) {
  return st.players.find((p) => p.id === id);
}
export function currentPlayer(st: GameState) {
  return st.players[st.current];
}
export function ownership(st: GameState, tile: number): Ownership | undefined {
  return st.props[String(tile)];
}
export function isLateGame(st: GameState) {
  return !st.settings.halves || st.round >= 2;
}

/** 지금 땅에 있는 건물의 건축비 */
export function buildingValue(tile: number, o?: Ownership): number {
  const t = TILES[tile];
  if (!o || t.kind !== 'city') return 0;
  if (o.hotel) return t.hotelCost!;
  if (o.building) return t.buildingCost!;
  return o.villas * t.villaCost!;
}

export function propertyValue(tile: number, o?: Ownership): number {
  return (TILES[tile].price ?? 0) + buildingValue(tile, o);
}

/** 원작 증서의 통행요금: 건물 상태에 따라 하나의 금액 (건물이 없으면 대지료) */
export function tollFor(tile: number, o?: Ownership): number {
  const t = TILES[tile];
  if (!o) return 0;
  if (t.kind === 'special') return t.toll ?? 0;
  if (t.kind !== 'city') return 0;
  if (o.hotel) return t.hotelToll!;
  if (o.building) return t.buildingToll!;
  if (o.villas >= 2) return t.villa2Toll!;
  if (o.villas === 1) return t.villa1Toll!;
  return t.landToll!;
}

/** 실제로 받는 통행료 (전반전에는 건물 없는 증서의 통행료 없음) */
export function effectiveToll(st: GameState, tile: number, o?: Ownership): number {
  if (!o) return 0;
  if (TILES[tile].kind === 'special' && !isLateGame(st)) return 0;
  return tollFor(tile, o);
}

export function totalAssets(st: GameState, pid: string): number {
  const p = playerById(st, pid);
  if (!p || p.bankrupt) return 0;
  let v = p.cash - (p.loan?.amount ?? 0);
  for (const [k, o] of Object.entries(st.props)) if (o.owner === pid) v += propertyValue(Number(k), o);
  return v;
}

/** 은행에 팔아 만들 수 있는 돈 (건물·땅은 산 값 그대로, 보관 카드 포함) */
export function liquidationValue(st: GameState, pid: string): number {
  const p = playerById(st, pid);
  if (!p) return 0;
  let v = 0;
  for (const [k, o] of Object.entries(st.props)) if (o.owner === pid) v += landSale(st, p, Number(k)) + buildingSale(st, p, buildingValue(Number(k), o));
  return v + p.waiverCards * WAIVER_CARD_SELL + p.escapeCards * ESCAPE_CARD_SELL;
}

export function ownedTiles(st: GameState, pid: string): number[] {
  return Object.entries(st.props)
    .filter(([, o]) => o.owner === pid)
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);
}

export function buildingCounts(st: GameState, pid: string) {
  let villa = 0,
    building = 0,
    hotel = 0;
  for (const o of Object.values(st.props)) {
    if (o.owner !== pid) continue;
    villa += o.villas;
    if (o.building) building++;
    if (o.hotel) hotel++;
  }
  return { villa, building, hotel };
}

/** 건설 비용. 더 큰 건물로 바꾸면 기존 건물값은 은행이 돌려주므로 차액만 낸다. 지을 수 없으면 null */
export function buildCost(tile: number, o: Ownership, kind: 'villa' | 'building' | 'hotel'): number | null {
  const t = TILES[tile];
  if (t.kind !== 'city') return null;
  const cur = buildingValue(tile, o);
  if (kind === 'villa') {
    if (o.building || o.hotel || o.villas >= 2) return null;
    return t.villaCost!;
  }
  if (kind === 'building') {
    if (o.building || o.hotel) return null;
    return t.buildingCost! - cur;
  }
  if (o.hotel) return null;
  return t.hotelCost! - cur;
}

/** 스킬(건설 할인)을 반영한 건설 비용. 업그레이드 시 돌려받는 기존 건물값도 같은 비율 */
export function buildCostFor(st: GameState, p: PlayerState, tile: number, o: Ownership, kind: 'villa' | 'building' | 'hotel'): number | null {
  const c = buildCost(tile, o, kind);
  if (c == null) return null;
  const e = st.settings.special ? skillForPiece(p.piece) : null;
  if (e?.effect.kind !== 'buildDiscount') return c;
  return Math.round(c * (1 - e.effect.pct / 100));
}

export function canBuildNow(st: GameState, pid: string): boolean {
  return currentPlayer(st).id === pid && st.phase === 'roll' && isLateGame(st) && st.status === 'playing';
}

function alivePlayers(st: GameState) {
  return st.players.filter((p) => !p.bankrupt);
}

// ------------------------------------------------------------
// 스페셜 모드 스킬
// ------------------------------------------------------------
export function skillOf(st: GameState, p: PlayerState): SkillDef | null {
  if (!st.settings.special) return null;
  return skillForPiece(p.piece);
}

function eff<K extends SkillDef['effect']['kind']>(st: GameState, p: PlayerState, kind: K): Extract<SkillDef['effect'], { kind: K }> | null {
  const s = skillOf(st, p);
  return s && s.effect.kind === kind ? (s.effect as any) : null;
}

/** 스킬 발동: 은행에서 돈을 받는 경우 amount > 0 */
function fireSkill(st: GameState, p: PlayerState, ev: GameEvent[], text: string, amount = 0) {
  const s = skillOf(st, p);
  if (!s) return;
  ev.push({ type: 'skill', player: p.id, name: s.name, text, delta: amount || undefined });
  if (amount > 0) {
    p.cash += amount;
    ev.push({ type: 'money', player: p.id, delta: amount, reason: s.name });
  }
  log(st, `✨ ${p.name}님의 스킬 「${s.name}」 발동! ${text}${amount > 0 ? ` (+${formatMoney(amount)}원)` : ''}`, 'skill', p.id);
}

function diceSkills(st: GameState, p: PlayerState, d: [number, number], ev: GameEvent[]) {
  const s = skillOf(st, p);
  if (!s) return;
  const e = s.effect;
  const sum = d[0] + d[1];
  const dbl = d[0] === d[1];
  if (e.kind === 'doubleBonus' && dbl) fireSkill(st, p, ev, '더블!', e.amount);
  else if (e.kind === 'sumBonus' && e.sums.includes(sum)) fireSkill(st, p, ev, `주사위 합 ${sum}!`, e.amount);
  else if (e.kind === 'lowRoll' && sum <= e.max) fireSkill(st, p, ev, `주사위 합 ${sum}!`, e.amount);
  else if (e.kind === 'highRoll' && sum >= e.min) fireSkill(st, p, ev, `주사위 합 ${sum}!`, e.amount);
  else if (e.kind === 'oddBonus' && sum % 2 === 1) fireSkill(st, p, ev, `홀수 ${sum}!`, e.amount);
  else if (e.kind === 'evenBonus' && sum % 2 === 0 && !dbl) fireSkill(st, p, ev, `짝수 ${sum}!`, e.amount);
  else if (e.kind === 'sameFace' && (d[0] === e.face || d[1] === e.face)) fireSkill(st, p, ev, `주사위 눈 ${e.face}!`, e.amount);
}

/** 이 플레이어가 증서를 살 때 내는 값 */
export function priceFor(st: GameState, p: PlayerState, tile: number): number {
  const base = TILES[tile].price ?? 0;
  const e = eff(st, p, 'buyDiscount');
  return e ? Math.round(base * (1 - e.pct / 100)) : base;
}

/** 은행에 팔 때 받는 값: 할인 스킬로 싸게 사는 말은 그만큼 싸게 판다(무한 차익 방지) */
function saleFactor(st: GameState, p: PlayerState, what: 'land' | 'building') {
  const e = what === 'land' ? eff(st, p, 'buyDiscount') : eff(st, p, 'buildDiscount');
  return e ? 1 - e.pct / 100 : 1;
}
function landSale(st: GameState, p: PlayerState, tile: number) {
  return Math.round((TILES[tile].price ?? 0) * saleFactor(st, p, 'land'));
}
function buildingSale(st: GameState, p: PlayerState, cost: number) {
  return Math.round(cost * saleFactor(st, p, 'building'));
}

// ------------------------------------------------------------
// 보관 카드 (덱 순환)
// ------------------------------------------------------------
function holdCard(st: GameState, pid: string, cardId: number) {
  (st.heldCards[pid] ??= []).push(cardId);
}
function releaseCard(st: GameState, pid: string, item: 'waiver' | 'escape'): number | null {
  const list = st.heldCards[pid] ?? [];
  const idx = list.findIndex((c) => {
    const e = CARDS[c].effect;
    return e.type === 'keep' && e.item === item;
  });
  if (idx < 0) return null;
  const [c] = list.splice(idx, 1);
  return c;
}
function useCard(st: GameState, p: PlayerState, item: 'waiver' | 'escape') {
  if (item === 'waiver') p.waiverCards--;
  else p.escapeCards--;
  const id = releaseCard(st, p.id, item);
  if (id != null) st.deck.push(id);
}
function moveCards(st: GameState, from: PlayerState, to: PlayerState, c: CardCounts) {
  for (const item of ['waiver', 'escape'] as const) {
    for (let i = 0; i < c[item]; i++) {
      const id = releaseCard(st, from.id, item);
      if (id != null) holdCard(st, to.id, id);
      if (item === 'waiver') {
        from.waiverCards--;
        to.waiverCards++;
      } else {
        from.escapeCards--;
        to.escapeCards++;
      }
    }
  }
}

// ------------------------------------------------------------
// 돈·이동
// ------------------------------------------------------------
function give(st: GameState, p: PlayerState, amount: number, reason: string, ev: GameEvent[], big = false) {
  if (amount === 0) return;
  p.cash += amount;
  ev.push({ type: 'money', player: p.id, delta: amount, reason, big });
}

function paySalary(st: GameState, p: PlayerState, ev: GameEvent[]) {
  p.cash += SALARY;
  p.laps++;
  ev.push({ type: 'salary', player: p.id, amount: SALARY });
  log(st, `${p.name}님이 출발지를 지나 월급 ${formatMoney(SALARY)}원을 받았습니다.`, 'money', p.id);
  const sb = eff(st, p, 'salaryBonus');
  if (sb) fireSkill(st, p, ev, '월급 보너스!', sb.amount);
  const lj = eff(st, p, 'lapJackpot');
  if (lj && p.laps % lj.every === 0) fireSkill(st, p, ev, `${p.laps}바퀴째!`, lj.amount);
}

function walk(st: GameState, p: PlayerState, steps: number, ev: GameEvent[]) {
  const path: number[] = [];
  let pos = p.pos;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % BOARD_SIZE;
    path.push(pos);
  }
  ev.push({ type: 'move', player: p.id, path, mode: 'walk' });
  const passed = p.pos + steps >= BOARD_SIZE;
  p.pos = pos;
  if (passed) paySalary(st, p, ev);
}

function travelTo(st: GameState, p: PlayerState, target: number, ev: GameEvent[], mode: 'fly' | 'walk' = 'fly') {
  const steps = (target - p.pos + BOARD_SIZE) % BOARD_SIZE;
  if (steps === 0) return;
  const path: number[] = [];
  let pos = p.pos;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % BOARD_SIZE;
    path.push(pos);
  }
  const passed = p.pos + steps >= BOARD_SIZE;
  ev.push({ type: 'move', player: p.id, path, mode });
  p.pos = target;
  if (passed) paySalary(st, p, ev);
}

function sendToIsland(st: GameState, p: PlayerState, ev: GameEvent[], reason: string) {
  ev.push({ type: 'move', player: p.id, path: [ISLAND_INDEX], mode: 'jump' });
  p.pos = ISLAND_INDEX;
  const short = eff(st, p, 'islandShort');
  p.islandTurns = short ? short.turns : ISLAND_TURNS;
  p.doubles = 0;
  p.freedRoll = false;
  ev.push({ type: 'island', player: p.id });
  log(st, `🏝️ ${p.name}님이 ${reason}무인도에 갇혔습니다. (${p.islandTurns}턴)`, 'danger', p.id);
  if (short) fireSkill(st, p, ev, `무인도에 ${short.turns}턴만 갇혀요.`);
}

type DebtResume = 'next' | 'turnStart';

/** 현재 플레이어가 낼 돈. 부족하면 빚 단계로 전환 */
function chargeCurrent(st: GameState, p: PlayerState, amount: number, to: string | 'bank' | 'fund', reason: string, ev: GameEvent[], resume: DebtResume = 'next'): boolean {
  if (amount <= 0) return true;
  if (p.cash >= amount) {
    transfer(st, p, amount, to, reason, ev);
    return true;
  }
  st.phase = 'debt';
  st.pending = { kind: 'debt', amount, to, reason, ...(resume === 'turnStart' ? { resume } : {}) } as any;
  log(st, `${p.name}님의 현금이 부족합니다. ${formatMoney(amount)}원을 마련해야 합니다. (${reason})`, 'danger', p.id);
  return false;
}

function transfer(st: GameState, p: PlayerState, amount: number, to: string | 'bank' | 'fund', reason: string, ev: GameEvent[]) {
  p.cash -= amount;
  ev.push({ type: 'money', player: p.id, delta: -amount, reason, big: amount >= 500 });
  if (to === 'fund') st.fund += amount;
  else if (to !== 'bank') {
    const r = playerById(st, to);
    if (r && !r.bankrupt) {
      r.cash += amount;
      ev.push({ type: 'money', player: r.id, delta: amount, reason, big: amount >= 500 });
    }
  }
}

/** 차례가 아닌 사람의 강제 지불: 건물→카드→땅 순으로 자동 매각, 그래도 부족하면 파산 */
function forcePay(st: GameState, p: PlayerState, amount: number, to: string | 'bank' | 'fund', reason: string, ev: GameEvent[]) {
  if (p.cash < amount) autoLiquidate(st, p, amount, ev);
  if (p.cash >= amount) {
    transfer(st, p, amount, to, reason, ev);
    return true;
  }
  if (p.cash > 0) transfer(st, p, p.cash, to, reason, ev);
  declareBankrupt(st, p, ev);
  return false;
}

export function autoLiquidate(st: GameState, p: PlayerState, target: number, ev: GameEvent[]) {
  const tiles = ownedTiles(st, p.id).sort((a, b) => effectiveToll(st, a, ownership(st, a)) - effectiveToll(st, b, ownership(st, b)));
  for (const t of tiles) {
    while (p.cash < target) {
      const o = ownership(st, t);
      if (!o || !(o.villas || o.building || o.hotel)) break;
      sellPart(st, p, t, o.hotel ? 'hotel' : o.building ? 'building' : 'villa', ev);
    }
  }
  for (const item of ['waiver', 'escape'] as const) {
    while (p.cash < target && (item === 'waiver' ? p.waiverCards : p.escapeCards) > 0) sellCard(st, p, item, ev);
  }
  for (const t of tiles) {
    if (p.cash >= target) return;
    if (ownership(st, t)) sellPart(st, p, t, 'all', ev);
  }
}

function sellPart(st: GameState, p: PlayerState, tile: number, part: 'all' | 'villa' | 'building' | 'hotel', ev: GameEvent[]): number {
  const o = ownership(st, tile);
  const t = TILES[tile];
  if (!o || o.owner !== p.id) throw new RuleError('소유하지 않은 부동산입니다.');
  let amount = 0;
  if (part === 'all') {
    amount = landSale(st, p, tile) + buildingSale(st, p, buildingValue(tile, o));
    delete st.props[String(tile)];
    log(st, `${p.name}님이 ${t.name}(건물 포함)을(를) 은행에 ${formatMoney(amount)}원에 팔았습니다.`, 'money', p.id);
  } else if (part === 'villa') {
    if (o.villas <= 0) throw new RuleError('별장이 없습니다.');
    o.villas--;
    amount = buildingSale(st, p, t.villaCost!);
    log(st, `${p.name}님이 ${t.name}의 별장을 은행에 ${formatMoney(amount)}원에 팔았습니다.`, 'money', p.id);
  } else if (part === 'building') {
    if (!o.building) throw new RuleError('빌딩이 없습니다.');
    o.building = false;
    amount = buildingSale(st, p, t.buildingCost!);
    log(st, `${p.name}님이 ${t.name}의 빌딩을 은행에 ${formatMoney(amount)}원에 팔았습니다.`, 'money', p.id);
  } else {
    if (!o.hotel) throw new RuleError('호텔이 없습니다.');
    o.hotel = false;
    amount = buildingSale(st, p, t.hotelCost!);
    log(st, `${p.name}님이 ${t.name}의 호텔을 은행에 ${formatMoney(amount)}원에 팔았습니다.`, 'money', p.id);
  }
  p.cash += amount;
  ev.push({ type: 'sell', player: p.id, tile, amount });
  ev.push({ type: 'money', player: p.id, delta: amount, reason: '은행 매각' });
  return amount;
}

function sellCard(st: GameState, p: PlayerState, item: 'waiver' | 'escape', ev: GameEvent[]) {
  if ((item === 'waiver' ? p.waiverCards : p.escapeCards) <= 0) throw new RuleError('카드가 없습니다.');
  useCard(st, p, item);
  const amount = item === 'waiver' ? WAIVER_CARD_SELL : ESCAPE_CARD_SELL;
  p.cash += amount;
  ev.push({ type: 'money', player: p.id, delta: amount, reason: item === 'waiver' ? '우대권 매각' : '무전기 매각' });
  log(st, `${p.name}님이 ${item === 'waiver' ? '우대권' : '무인도 탈출 무전기'}을(를) 은행에 ${formatMoney(amount)}원에 팔았습니다.`, 'money', p.id);
}

function declareBankrupt(st: GameState, p: PlayerState, ev: GameEvent[]) {
  if (p.bankrupt) return;
  for (const item of ['waiver', 'escape'] as const) while ((item === 'waiver' ? p.waiverCards : p.escapeCards) > 0) useCard(st, p, item);
  p.bankrupt = true;
  p.cash = 0;
  p.loan = null;
  for (const t of ownedTiles(st, p.id)) delete st.props[String(t)];
  for (const tr of st.trades) {
    if (tr.status === 'pending' && (tr.from === p.id || tr.to === p.id)) {
      tr.status = 'invalid';
      tr.resolvedAt = Date.now();
    }
  }
  if (st.loanRequest?.player === p.id) st.loanRequest = null;
  st.bankruptOrder.push(p.id);
  ev.push({ type: 'bankrupt', player: p.id });
  log(st, `💥 ${p.name}님이 파산했습니다! 보유 부동산은 은행으로 돌아갑니다.`, 'danger', p.id);
  checkGameOver(st, ev);
}

function checkGameOver(st: GameState, ev: GameEvent[], byRounds = false): boolean {
  if (st.status === 'finished') return true;
  const alive = alivePlayers(st);
  if (alive.length <= 1 || byRounds) {
    const survivors = alive.slice().sort((a, b) => totalAssets(st, b.id) - totalAssets(st, a.id));
    const ranking = [...survivors.map((p) => p.id), ...st.bankruptOrder.slice().reverse()];
    st.status = 'finished';
    st.phase = 'gameover';
    st.pending = null;
    st.loanRequest = null;
    st.finishedAt = Date.now();
    st.winnerId = ranking[0] ?? null;
    st.ranking = ranking;
    const w = st.winnerId ? playerById(st, st.winnerId) : null;
    log(st, byRounds ? `🏁 ${st.settings.maxRounds}라운드 종료! 총자산 1위 ${w?.name}님 승리!` : `🏆 ${w?.name}님이 최후의 1인으로 승리했습니다!`, 'system');
    ev.push({ type: 'gameover', winner: st.winnerId, ranking });
    return true;
  }
  return false;
}

// ------------------------------------------------------------
// 턴 진행
// ------------------------------------------------------------
function nextTurn(st: GameState, ev: GameEvent[]) {
  if (st.status === 'finished') return;
  const n = st.players.length;
  let idx = st.current;
  for (let i = 0; i < n; i++) {
    idx = (idx + 1) % n;
    if (!st.players[idx].bankrupt) break;
  }
  if (idx <= st.current) {
    st.round++;
    if (st.settings.maxRounds > 0 && st.round > st.settings.maxRounds) {
      st.round = st.settings.maxRounds;
      checkGameOver(st, ev, true);
      return;
    }
    if (st.settings.halves && st.round === 2) log(st, '📣 후반전 시작! 이제 건물을 지을 수 있고 모든 증서에서 통행료를 받습니다.', 'system');
  }
  st.current = idx;
  st.turnCounter++;
  const p = st.players[idx];
  p.doubles = 0;
  p.freedRoll = false;
  st.dice = null;
  st.turnStartedAt = Date.now();
  st.phase = p.spaceTravel ? 'space' : 'roll';
  st.pending = p.spaceTravel ? { kind: 'space' } : null;
  ev.push({ type: 'turn', player: p.id, round: st.round });
  log(st, `${p.name}님의 차례입니다.${p.islandTurns > 0 ? ` (무인도 ${p.islandTurns}턴 남음)` : ''}`, 'turn', p.id);
  const cb = eff(st, p, 'comeback');
  if (cb) {
    const mine = totalAssets(st, p.id);
    if (alivePlayers(st).every((o) => o.id === p.id || totalAssets(st, o.id) > mine)) fireSkill(st, p, ev, '꼴찌 위로금!', cb.amount);
  }
  if (p.loan && st.round > p.loan.dueRound) {
    const amount = p.loan.amount;
    p.loan = null;
    log(st, `⏰ ${p.name}님의 대출 상환 기한이 지났습니다. 남은 ${formatMoney(amount)}원을 은행에 갚아야 합니다.`, 'danger', p.id);
    ev.push({ type: 'loan', player: p.id, amount, status: 'forced' });
    chargeCurrent(st, p, amount, 'bank', '대출 상환', ev, 'turnStart');
  }
}

function finishStep(st: GameState, ev: GameEvent[]) {
  if (st.status === 'finished') return;
  if (st.phase === 'buy' || st.phase === 'waiver' || st.phase === 'debt') return;
  const p = currentPlayer(st);
  if (p.bankrupt) {
    nextTurn(st, ev);
    return;
  }
  const d = st.dice;
  const dbl = d && d[0] === d[1];
  if (dbl && p.doubles > 0 && p.islandTurns === 0 && !p.spaceTravel && !p.freedRoll) {
    st.phase = 'roll';
    st.pending = null;
    st.turnStartedAt = Date.now();
    log(st, `🎲 더블! ${p.name}님이 한 번 더 굴립니다.`, 'info', p.id);
    return;
  }
  nextTurn(st, ev);
}

function resolveTile(st: GameState, p: PlayerState, ev: GameEvent[], depth = 0, opts: { freeSpace?: boolean } = {}) {
  const tile = TILES[p.pos];
  // 약탈: 같은 칸에 있는 다른 플레이어에게서 받기
  const loot = eff(st, p, 'landOnOthers');
  if (loot && p.pos !== ISLAND_INDEX) {
    const victims = alivePlayers(st).filter((o) => o.id !== p.id && o.pos === p.pos);
    if (victims.length) {
      fireSkill(st, p, ev, `${victims.map((v) => v.name).join(', ')}님에게서 ${formatMoney(loot.amount)}원씩!`);
      for (const v of victims) forcePay(st, v, loot.amount, p.id, '약탈', ev);
    }
  }
  switch (tile.kind) {
    case 'start': {
      log(st, `${p.name}님이 출발지에 도착했습니다.`, 'info', p.id);
      const sl = eff(st, p, 'startLand');
      if (sl) fireSkill(st, p, ev, '출발지에 딱 멈췄다!', sl.amount);
      break;
    }
    case 'island':
      if (p.islandTurns === 0) sendToIsland(st, p, ev, '');
      break;
    case 'space': {
      p.spaceTravel = true;
      p.doubles = 0;
      const col = ownership(st, COLUMBIA_INDEX);
      const sf = eff(st, p, 'spaceFree');
      if (sf) {
        fireSkill(st, p, ev, '탑승료 면제! 다음 차례에 원하는 곳으로 가요.', sf.amount);
      } else if (opts.freeSpace) {
        log(st, `🚀 ${p.name}님이 초청장으로 무료 탑승! 다음 차례에 원하는 곳으로 갑니다.`, 'info', p.id);
      } else if (col && col.owner !== p.id) {
        log(st, `🚀 ${p.name}님이 컬럼비아호에 탑승합니다. 탑승료 ${formatMoney(SPACE_FEE)}원은 ${playerById(st, col.owner)?.name}님에게!`, 'info', p.id);
        chargeCurrent(st, p, SPACE_FEE, col.owner, '컬럼비아호 탑승료', ev);
      } else {
        log(st, `🚀 ${p.name}님이 우주정거장에 도착! (컬럼비아호 주인이 없어 무료) 다음 차례에 원하는 곳으로 갑니다.`, 'info', p.id);
      }
      break;
    }
    case 'fundReceive': {
      const amount = st.fund;
      if (amount > 0) {
        st.fund = 0;
        give(st, p, amount, '사회복지기금', ev, amount >= 300);
        ev.push({ type: 'fund', player: p.id, amount, receive: true });
        log(st, `🎁 ${p.name}님이 사회복지기금 ${formatMoney(amount)}원을 받았습니다!`, 'money', p.id);
        const fb = eff(st, p, 'fundBonus');
        if (fb) fireSkill(st, p, ev, '기금을 더 받아요!', Math.round((amount * fb.pct) / 100));
      } else log(st, `${p.name}님이 사회복지기금 수령처에 도착했지만 모인 기금이 없습니다.`, 'info', p.id);
      break;
    }
    case 'fundPay':
      if (eff(st, p, 'fundExempt')) {
        fireSkill(st, p, ev, '사회복지기금 납부 면제!');
        break;
      }
      log(st, `${p.name}님이 사회복지기금 ${formatMoney(FUND_PAY)}원을 냅니다.`, 'money', p.id);
      ev.push({ type: 'fund', player: p.id, amount: FUND_PAY, receive: false });
      chargeCurrent(st, p, FUND_PAY, 'fund', '사회복지기금', ev);
      break;
    case 'key': {
      const kb = eff(st, p, 'keyBonus');
      if (kb) fireSkill(st, p, ev, '황금열쇠 칸 보너스!', kb.amount);
      drawCard(st, p, ev, depth);
      break;
    }
    case 'city':
    case 'special': {
      const o = ownership(st, p.pos);
      if (!o) {
        const el = eff(st, p, 'emptyLand');
        if (el) fireSkill(st, p, ev, '주인 없는 땅 발견!', el.amount);
        if (p.cash >= priceFor(st, p, p.pos)) {
          st.phase = 'buy';
          st.pending = { kind: 'buy', tile: p.pos };
        } else log(st, `${p.name}님은 ${tile.name}을(를) 살 돈이 부족합니다.`, 'info', p.id);
      } else if (o.owner === p.id) {
        log(st, `${p.name}님이 자신의 땅 ${tile.name}에 도착했습니다.`, 'info', p.id);
        const ol = eff(st, p, 'ownLand');
        if (ol) fireSkill(st, p, ev, '내 땅 도착 수당!', ol.amount);
      } else {
        let amount = effectiveToll(st, p.pos, o);
        if (amount > 0) {
          const dodge = eff(st, p, 'tollDodge');
          if (dodge && RNG(100) < dodge.chance) {
            fireSkill(st, p, ev, `${tile.name} 통행료 ${formatMoney(amount)}원을 피했다!`);
            break;
          }
          const disc = eff(st, p, 'tollDiscount');
          if (disc) {
            const cut = Math.round((amount * disc.pct) / 100);
            amount -= cut;
            fireSkill(st, p, ev, `통행료 ${disc.pct}% 할인 (${formatMoney(cut)}원 절약)`);
          }
        }
        if (amount === 0) log(st, `${tile.name}은(는) 전반전이라 통행료가 없습니다.`, 'info', p.id);
        else if (p.waiverCards > 0) {
          st.phase = 'waiver';
          st.pending = { kind: 'waiver', tile: p.pos, amount, to: o.owner };
        } else payToll(st, p, o.owner, p.pos, amount, ev);
      }
      break;
    }
  }
}

function payToll(st: GameState, p: PlayerState, ownerId: string, tile: number, amount: number, ev: GameEvent[]) {
  const owner = playerById(st, ownerId)!;
  ev.push({ type: 'toll', from: p.id, to: ownerId, tile, amount, big: amount >= 800 });
  log(st, `💸 ${p.name}님이 ${owner.name}님의 ${TILES[tile].name}에 통행료 ${formatMoney(amount)}원을 냅니다.`, 'toll', p.id);
  // 받는 사람의 통행료 보너스 (은행이 추가 지급)
  const tb = eff(st, owner, 'tollBonus');
  if (tb && (!tb.specialOnly || TILES[tile].kind === 'special') && (tb.group == null || TILES[tile].group === tb.group)) {
    fireSkill(st, owner, ev, `${TILES[tile].name} 통행료 ${tb.pct}% 추가!`, Math.round((amount * tb.pct) / 100));
  }
  const paid = chargeCurrent(st, p, amount, ownerId, `${TILES[tile].name} 통행료`, ev);
  if (paid) tollCashback(st, p, amount, ev);
}

function tollCashback(st: GameState, p: PlayerState, amount: number, ev: GameEvent[]) {
  const cb = eff(st, p, 'tollCashback');
  if (cb) fireSkill(st, p, ev, `통행료 ${cb.pct}%를 돌려받아요.`, Math.round((amount * cb.pct) / 100));
}

function drawCard(st: GameState, p: PlayerState, ev: GameEvent[], depth: number) {
  if (st.deck.length === 0) {
    log(st, '황금열쇠가 모두 보관 중이라 뽑을 카드가 없습니다.', 'info', p.id);
    return;
  }
  const cardId = st.deck.shift()!;
  const card = CARDS[cardId];
  st.lastCard = cardId;
  ev.push({ type: 'card', player: p.id, card: cardId });
  log(st, `🔑 ${p.name}님이 황금열쇠 「${card.title}」을(를) 뽑았습니다. ${card.text}`, 'card', p.id);
  const e = card.effect;
  if (e.type === 'keep') {
    holdCard(st, p.id, cardId);
    if (e.item === 'escape') p.escapeCards++;
    else p.waiverCards++;
    return;
  }
  st.deck.push(cardId); // 사용한 카드는 맨 아래로
  switch (e.type) {
    case 'gain':
      give(st, p, e.amount, card.title, ev);
      break;
    case 'pay':
      if (eff(st, p, 'cardShield')) fireSkill(st, p, ev, `「${card.title}」 지출을 막았다!`);
      else chargeCurrent(st, p, e.amount, 'bank', card.title, ev);
      break;
    case 'collectAll': {
      const bb = eff(st, p, 'birthdayBoost');
      const amt = e.amount * (bb ? bb.mult : 1);
      if (bb) fireSkill(st, p, ev, `모두에게서 ${formatMoney(amt)}원씩!`);
      for (const o of alivePlayers(st)) if (o.id !== p.id) forcePay(st, o, amt, p.id, card.title, ev);
      break;
    }
    case 'perBuilding': {
      if (!isLateGame(st)) {
        log(st, '전반전이라 건물 관련 세금은 부과되지 않습니다.', 'info', p.id);
        break;
      }
      const c = buildingCounts(st, p.id);
      const amount = c.villa * e.villa + c.building * e.building + c.hotel * e.hotel;
      if (amount > 0 && eff(st, p, 'cardShield')) fireSkill(st, p, ev, `「${card.title}」 ${formatMoney(amount)}원을 막았다!`);
      else if (amount > 0) chargeCurrent(st, p, amount, 'bank', card.title, ev);
      else log(st, `${p.name}님은 건물이 없어 낼 돈이 없습니다.`, 'info', p.id);
      break;
    }
    case 'halfSale': {
      const tiles = ownedTiles(st, p.id);
      if (!tiles.length) {
        log(st, `${p.name}님은 부동산이 없어 아무 일도 일어나지 않았습니다.`, 'info', p.id);
        break;
      }
      const best = tiles.sort((a, b) => propertyValue(b, ownership(st, b)) - propertyValue(a, ownership(st, a)))[0];
      const amount = Math.floor(propertyValue(best, ownership(st, best)) / 2);
      delete st.props[String(best)];
      p.cash += amount;
      ev.push({ type: 'sell', player: p.id, tile: best, amount }, { type: 'money', player: p.id, delta: amount, reason: '반액대매출' });
      log(st, `💔 ${p.name}님이 ${TILES[best].name}을(를) 은행에 반값 ${formatMoney(amount)}원에 팔았습니다.`, 'danger', p.id);
      break;
    }
    case 'moveTo': {
      if (e.via != null) {
        const v = ownership(st, e.via);
        if (v && v.owner !== p.id && isLateGame(st)) {
          const fare = TILES[e.via].toll!;
          log(st, `${TILES[e.via].name} 주인 ${playerById(st, v.owner)?.name}님에게 탑승료 ${formatMoney(fare)}원을 냅니다.`, 'toll', p.id);
          ev.push({ type: 'toll', from: p.id, to: v.owner, tile: e.via, amount: fare, big: false });
          if (!forcePay(st, p, fare, v.owner, `${TILES[e.via].name} 탑승료`, ev)) break;
        }
      }
      travelTo(st, p, e.tile, ev, e.tile === 0 ? 'walk' : 'fly');
      if (e.tile !== 0 && depth < 3) resolveTile(st, p, ev, depth + 1, { freeSpace: e.free });
      break;
    }
    case 'back': {
      const path: number[] = [];
      let pos = p.pos;
      for (let i = 0; i < e.steps; i++) {
        pos = (pos - 1 + BOARD_SIZE) % BOARD_SIZE;
        path.push(pos);
      }
      ev.push({ type: 'move', player: p.id, path, mode: 'back' });
      p.pos = pos;
      if (depth < 3) resolveTile(st, p, ev, depth + 1);
      break;
    }
    case 'island':
      sendToIsland(st, p, ev, '폭풍을 만나 ');
      break;
    case 'worldTrip': {
      const path: number[] = [];
      let pos = p.pos;
      for (let i = 0; i < BOARD_SIZE; i++) {
        pos = (pos + 1) % BOARD_SIZE;
        path.push(pos);
      }
      ev.push({ type: 'move', player: p.id, path, mode: 'fly' });
      paySalary(st, p, ev);
      if (st.fund > 0) {
        const amount = st.fund;
        st.fund = 0;
        give(st, p, amount, '사회복지기금', ev);
        ev.push({ type: 'fund', player: p.id, amount, receive: true });
        log(st, `🎁 세계일주 중 사회복지기금 ${formatMoney(amount)}원도 받았습니다!`, 'money', p.id);
      }
      break;
    }
  }
}

// ------------------------------------------------------------
// 행동 처리
// ------------------------------------------------------------
export class RuleError extends Error {}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new RuleError(msg);
}

export interface ApplyResult {
  ok: boolean;
  state: GameState;
  events: GameEvent[];
  error?: string;
}

function afterDebtResolved(st: GameState, p: PlayerState, resume: DebtResume | undefined, ev: GameEvent[]) {
  st.pending = null;
  if (resume === 'turnStart') {
    st.phase = p.spaceTravel ? 'space' : 'roll';
    if (p.spaceTravel) st.pending = { kind: 'space' };
    return;
  }
  st.phase = 'roll';
  finishStep(st, ev);
}

const OWN_TURN_PHASES = ['roll', 'debt', 'space'];

export function applyAction(orig: GameState, actorId: string, action: GameAction, rng: Rng = defaultRng): ApplyResult {
  const st: GameState = structuredClone(orig);
  st.heldCards ??= {};
  if (st.loanRequest === undefined) st.loanRequest = null;
  if (st.settings.special === undefined) st.settings.special = false;
  RNG = rng;
  const ev: GameEvent[] = [];
  try {
    assert(st.status === 'playing', '이미 종료된 게임입니다.');
    const actor = playerById(st, actorId);
    assert(actor, '게임 참가자가 아닙니다.');
    assert(!actor.bankrupt, '파산한 플레이어는 행동할 수 없습니다.');
    const isTurn = currentPlayer(st).id === actorId;
    const ownTurnFree = isTurn && OWN_TURN_PHASES.includes(st.phase);

    switch (action.type) {
      case 'ROLL': {
        assert(isTurn, '내 차례가 아닙니다.');
        assert(st.phase === 'roll' || st.phase === 'space', '지금은 주사위를 굴릴 수 없습니다.');
        assert(!st.loanRequest || st.loanRequest.player !== actor.id, '대출 신청에 대한 답을 기다리는 중입니다.');
        if (st.phase === 'space') {
          actor.spaceTravel = false;
          st.pending = null;
          st.phase = 'roll';
          log(st, `${actor.name}님이 우주여행 대신 주사위를 굴립니다.`, 'info', actor.id);
        }
        const d: [number, number] = [rng(6) + 1, rng(6) + 1];
        const dbl = d[0] === d[1];
        st.dice = d;
        ev.push({ type: 'dice', player: actor.id, dice: d, double: dbl });
        log(st, `🎲 ${actor.name}님이 ${d[0]} + ${d[1]} = ${d[0] + d[1]}${dbl ? ' (더블!)' : ''}`, 'info', actor.id);
        diceSkills(st, actor, d, ev);

        if (actor.islandTurns > 0) {
          if (dbl) {
            actor.islandTurns = 0;
            actor.freedRoll = true;
            actor.doubles = 0;
            ev.push({ type: 'island', player: actor.id, escaped: true });
            log(st, `🏝️ 더블! ${actor.name}님이 무인도를 탈출합니다. 주사위를 한 번 더 굴려 이동하세요.`, 'info', actor.id);
            st.phase = 'roll';
            st.turnStartedAt = Date.now();
          } else {
            actor.islandTurns--;
            const ia = eff(st, actor, 'islandAllowance');
            if (ia) fireSkill(st, actor, ev, '무인도 위로금!', ia.amount);
            log(st, actor.islandTurns > 0 ? `${actor.name}님은 무인도에서 탈출하지 못했습니다. (${actor.islandTurns}턴 남음)` : `${actor.name}님은 다음 차례에 무인도를 떠납니다.`, 'info', actor.id);
            nextTurn(st, ev);
          }
          break;
        }

        if (actor.freedRoll) actor.doubles = 0;
        else if (dbl) actor.doubles++;
        else actor.doubles = 0;
        if (actor.doubles >= 3) {
          actor.doubles = 0;
          sendToIsland(st, actor, ev, '더블을 3번 연속 굴려 ');
          nextTurn(st, ev);
          break;
        }
        walk(st, actor, d[0] + d[1], ev);
        resolveTile(st, actor, ev);
        finishStep(st, ev);
        break;
      }
      case 'USE_ESCAPE': {
        assert(isTurn && st.phase === 'roll', '지금은 사용할 수 없습니다.');
        assert(actor.islandTurns > 0, '무인도에 있지 않습니다.');
        assert(actor.escapeCards > 0, '무인도 탈출 무전기가 없습니다.');
        useCard(st, actor, 'escape');
        actor.islandTurns = 0;
        ev.push({ type: 'island', player: actor.id, escaped: true });
        log(st, `📻 ${actor.name}님이 특수무전기로 무인도를 탈출합니다. 주사위를 굴리세요.`, 'info', actor.id);
        break;
      }
      case 'BUY': {
        assert(isTurn && st.phase === 'buy' && st.pending?.kind === 'buy', '지금은 구매할 수 없습니다.');
        const tile = st.pending.tile;
        const t = TILES[tile];
        assert(isProperty(t) && !ownership(st, tile), '이미 소유자가 있습니다.');
        assert(actor.pos === tile, '해당 칸에 있지 않습니다.');
        const price = priceFor(st, actor, tile);
        assert(actor.cash >= price, '돈이 부족합니다.');
        actor.cash -= price;
        st.props[String(tile)] = { owner: actor.id, villas: 0, building: false, hotel: false, boughtTurn: st.turnCounter };
        ev.push({ type: 'buy', player: actor.id, tile, price }, { type: 'money', player: actor.id, delta: -price, reason: `${t.name} 구매` });
        log(st, `🏠 ${actor.name}님이 ${t.name}을(를) ${formatMoney(price)}원에 구매했습니다.`, 'buy', actor.id);
        if (price < t.price!) fireSkill(st, actor, ev, `${formatMoney(t.price! - price)}원 할인!`);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'PASS': {
        assert(isTurn, '내 차례가 아닙니다.');
        if (st.phase === 'buy') {
          st.phase = 'roll';
          st.pending = null;
          finishStep(st, ev);
        } else if (st.phase === 'waiver' && st.pending?.kind === 'waiver') {
          const pd = st.pending;
          st.phase = 'roll';
          st.pending = null;
          payToll(st, actor, pd.to, pd.tile, pd.amount, ev);
          finishStep(st, ev);
        } else throw new RuleError('지금은 넘길 수 없습니다.');
        break;
      }
      case 'BUILD': {
        assert(isTurn && st.phase === 'roll', '내 차례에 주사위를 굴리기 전에만 지을 수 있습니다.');
        assert(isLateGame(st), '전반전에는 건물을 지을 수 없습니다. 후반전(2라운드)부터 가능해요.');
        const tile = Math.floor(Number(action.tile));
        const o = ownership(st, tile);
        assert(o && o.owner === actor.id, '내 땅이 아닙니다.');
        assert(TILES[tile].kind === 'city', '건물을 지을 수 없는 증서입니다.');
        assert(['villa', 'building', 'hotel'].includes(action.kind), '잘못된 건물입니다.');
        const cost = buildCostFor(st, actor, tile, o, action.kind);
        assert(cost != null, action.kind === 'villa' ? '별장은 빌딩·호텔이 없는 땅에 최대 2채까지 지을 수 있습니다.' : '이미 같은 건물이나 더 큰 건물이 있습니다.');
        assert(actor.cash >= cost, '돈이 부족합니다.');
        actor.cash -= cost;
        if (action.kind === 'villa') o.villas++;
        else if (action.kind === 'building') {
          o.villas = 0;
          o.building = true;
        } else {
          o.villas = 0;
          o.building = false;
          o.hotel = true;
        }
        ev.push({ type: 'build', player: actor.id, tile, kind: action.kind, cost }, { type: 'money', player: actor.id, delta: -cost, reason: '건설' });
        const label = action.kind === 'villa' ? `별장(${o.villas}채)` : action.kind === 'building' ? '빌딩' : '호텔';
        log(st, `🏗️ ${actor.name}님이 ${TILES[tile].name}에 ${label}을(를) 지었습니다. (${formatMoney(cost)}원 · 통행료 ${formatMoney(tollFor(tile, o))}원)`, 'build', actor.id);
        if (eff(st, actor, 'buildDiscount')) fireSkill(st, actor, ev, '건설비 할인!');
        break;
      }
      case 'USE_WAIVER': {
        assert(isTurn && st.phase === 'waiver' && st.pending?.kind === 'waiver', '지금은 사용할 수 없습니다.');
        assert(actor.waiverCards > 0, '우대권이 없습니다.');
        useCard(st, actor, 'waiver');
        ev.push({ type: 'waiver', player: actor.id, tile: st.pending.tile });
        log(st, `🎟️ ${actor.name}님이 우대권으로 통행료 ${formatMoney(st.pending.amount)}원을 면제받았습니다.`, 'toll', actor.id);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'SPACE_TRAVEL': {
        assert(isTurn && st.phase === 'space', '지금은 우주여행을 할 수 없습니다.');
        assert(!st.loanRequest || st.loanRequest.player !== actor.id, '대출 신청에 대한 답을 기다리는 중입니다.');
        const target = Math.floor(Number(action.target));
        assert(target >= 0 && target < BOARD_SIZE && target !== SPACE_INDEX, '갈 수 없는 칸입니다.');
        actor.spaceTravel = false;
        st.pending = null;
        st.phase = 'roll';
        st.dice = null;
        ev.push({ type: 'space', player: actor.id, target });
        log(st, `🚀 ${actor.name}님이 ${TILES[target].name}(으)로 우주여행을 떠납니다.`, 'info', actor.id);
        travelTo(st, actor, target, ev, 'fly');
        resolveTile(st, actor, ev);
        if (st.phase === 'roll') nextTurn(st, ev);
        break;
      }
      case 'SELL': {
        assert(ownTurnFree, '내 차례에만 매각할 수 있습니다.');
        assert(['all', 'villa', 'building', 'hotel'].includes(action.part), '잘못된 요청입니다.');
        const tile = Math.floor(Number(action.tile));
        assert(ownership(st, tile)?.owner === actor.id, '내 부동산이 아닙니다.');
        sellPart(st, actor, tile, action.part, ev);
        break;
      }
      case 'SELL_CARD': {
        assert(ownTurnFree, '내 차례에만 팔 수 있습니다.');
        assert(action.card === 'waiver' || action.card === 'escape', '잘못된 카드입니다.');
        sellCard(st, actor, action.card, ev);
        break;
      }
      case 'GIVE_DEED': {
        assert(isTurn && st.phase === 'debt' && st.pending?.kind === 'debt', '지금은 증서를 넘길 수 없습니다.');
        const pd = st.pending as any;
        const creditor = playerById(st, pd.to);
        assert(creditor && !creditor.bankrupt, '증서는 돈을 받을 플레이어에게만 넘길 수 있습니다.');
        const tile = Math.floor(Number(action.tile));
        const o = ownership(st, tile);
        assert(o && o.owner === actor.id, '내 증서가 아닙니다.');
        assert(propertyValue(tile, o) >= pd.amount, '증서 가치(땅값+건물값)가 갚을 돈보다 적습니다.');
        o.owner = creditor.id;
        ev.push({ type: 'deed', from: actor.id, to: creditor.id, tile });
        log(st, `📜 ${actor.name}님이 ${pd.reason} ${formatMoney(pd.amount)}원 대신 ${TILES[tile].name} 증서를 ${creditor.name}님에게 넘겼습니다. (거스름돈 없음)`, 'trade', actor.id);
        afterDebtResolved(st, actor, pd.resume, ev);
        break;
      }
      case 'PAY_DEBT': {
        assert(isTurn && st.phase === 'debt' && st.pending?.kind === 'debt', '갚을 빚이 없습니다.');
        const pd = st.pending as any;
        assert(actor.cash >= pd.amount, `현금이 ${formatMoney(pd.amount - actor.cash)}원 부족합니다.`);
        transfer(st, actor, pd.amount, pd.to, pd.reason, ev);
        log(st, `${actor.name}님이 ${formatMoney(pd.amount)}원을 냈습니다. (${pd.reason})`, 'money', actor.id);
        if (String(pd.reason).endsWith('통행료')) tollCashback(st, actor, pd.amount, ev);
        afterDebtResolved(st, actor, pd.resume, ev);
        break;
      }
      case 'BANKRUPT': {
        assert(isTurn && st.phase === 'debt' && st.pending?.kind === 'debt', '지금은 파산 선언을 할 수 없습니다.');
        const pd = st.pending;
        assert(actor.cash + liquidationValue(st, actor.id) < pd.amount, '자산을 팔면 갚을 수 있습니다. 먼저 매각하세요.');
        assert(!st.loanRequest || st.loanRequest.player !== actor.id, '대출 신청에 대한 답을 기다리는 중입니다.');
        autoLiquidate(st, actor, Number.MAX_SAFE_INTEGER, ev);
        if (actor.cash > 0) transfer(st, actor, actor.cash, pd.to, pd.reason, ev);
        st.pending = null;
        st.phase = 'roll';
        declareBankrupt(st, actor, ev);
        if (st.status === 'playing') nextTurn(st, ev);
        break;
      }
      case 'REQUEST_LOAN': {
        assert(ownTurnFree, '내 차례에만 대출을 신청할 수 있습니다.');
        assert(!actor.loanUsed, '대출은 게임 중 한 번만 받을 수 있습니다.');
        assert(!st.loanRequest, '이미 대출 신청이 진행 중입니다.');
        const amount = Math.floor(Number(action.amount));
        assert(amount >= 10 && amount <= LOAN_MAX, `대출은 1만원~${formatMoney(LOAN_MAX)}원까지 가능합니다.`);
        st.loanRequest = { id: `loan${st.turnCounter}-${Math.floor(Math.random() * 1e6).toString(36)}`, player: actor.id, amount, responses: {}, createdAt: Date.now() };
        ev.push({ type: 'loan', player: actor.id, amount, status: 'requested' });
        log(st, `💳 ${actor.name}님이 은행에 ${formatMoney(amount)}원 대출을 신청했습니다. 다른 플레이어 한 명 이상이 동의하면 받을 수 있어요.`, 'money', actor.id);
        break;
      }
      case 'RESPOND_LOAN': {
        const lr = st.loanRequest;
        assert(lr, '진행 중인 대출 신청이 없습니다.');
        assert(lr.player !== actor.id, '자기 대출에는 응답할 수 없습니다.');
        assert(lr.responses[actor.id] === undefined, '이미 응답했습니다.');
        lr.responses[actor.id] = !!action.accept;
        const borrower = playerById(st, lr.player)!;
        if (action.accept) {
          borrower.cash += lr.amount;
          borrower.loan = { amount: lr.amount, dueRound: st.round + LOAN_ROUNDS };
          borrower.loanUsed = true;
          st.loanRequest = null;
          ev.push({ type: 'loan', player: borrower.id, amount: lr.amount, status: 'approved' }, { type: 'money', player: borrower.id, delta: lr.amount, reason: '은행 대출' });
          log(st, `✅ ${actor.name}님이 동의해서 ${borrower.name}님이 ${formatMoney(lr.amount)}원을 대출받았습니다. ${st.round + LOAN_ROUNDS}라운드까지 갚아야 합니다.`, 'money', borrower.id);
        } else {
          log(st, `${actor.name}님이 ${borrower.name}님의 대출에 반대했습니다.`, 'info', actor.id);
          if (alivePlayers(st).filter((p) => p.id !== borrower.id).every((p) => lr.responses[p.id] === false)) {
            st.loanRequest = null;
            ev.push({ type: 'loan', player: borrower.id, amount: lr.amount, status: 'rejected' });
            log(st, `❌ 모두 반대해서 ${borrower.name}님의 대출이 거절되었습니다.`, 'danger', borrower.id);
          }
        }
        break;
      }
      case 'REPAY_LOAN': {
        assert(ownTurnFree, '내 차례에만 갚을 수 있습니다.');
        assert(actor.loan, '갚을 대출이 없습니다.');
        const amount = Math.min(Math.floor(Number(action.amount)), actor.loan.amount);
        assert(amount > 0, '금액을 입력하세요.');
        assert(actor.cash >= amount, '현금이 부족합니다.');
        actor.cash -= amount;
        actor.loan.amount -= amount;
        ev.push({ type: 'money', player: actor.id, delta: -amount, reason: '대출 상환' });
        if (actor.loan.amount <= 0) {
          actor.loan = null;
          ev.push({ type: 'loan', player: actor.id, amount, status: 'repaid' });
          log(st, `${actor.name}님이 대출을 모두 갚았습니다.`, 'money', actor.id);
        } else log(st, `${actor.name}님이 대출 ${formatMoney(amount)}원을 갚았습니다. (남은 대출 ${formatMoney(actor.loan.amount)}원)`, 'money', actor.id);
        break;
      }
      case 'PROPOSE_TRADE': {
        const to = playerById(st, action.to);
        assert(to && !to.bankrupt && to.id !== actor.id, '거래 상대가 올바르지 않습니다.');
        const terms = sanitizeTerms(action);
        validateTerms(st, actor.id, to.id, terms);
        assert(st.trades.filter((t) => t.status === 'pending' && t.from === actor.id).length < 3, '대기 중인 거래 제안이 너무 많습니다.');
        const tr: Trade = { id: newTradeId(st), from: actor.id, to: to.id, ...terms, status: 'pending', createdAt: Date.now() };
        st.trades.push(tr);
        trimTrades(st);
        ev.push({ type: 'trade', trade: tr });
        log(st, `🤝 ${actor.name}님이 ${to.name}님에게 거래를 제안했습니다.`, 'trade', actor.id);
        break;
      }
      case 'COUNTER_TRADE': {
        const old = st.trades.find((t) => t.id === action.tradeId);
        assert(old && old.status === 'pending', '이미 처리된 거래입니다.');
        assert(old.to === actor.id, '받은 거래에만 조건을 수정할 수 있습니다.');
        const other = playerById(st, old.from);
        assert(other && !other.bankrupt, '거래 상대가 없습니다.');
        const terms = sanitizeTerms(action);
        validateTerms(st, actor.id, other.id, terms);
        old.status = 'countered';
        old.resolvedAt = Date.now();
        const tr: Trade = { id: newTradeId(st), from: actor.id, to: other.id, ...terms, status: 'pending', createdAt: Date.now(), note: '수정 제안' };
        st.trades.push(tr);
        trimTrades(st);
        ev.push({ type: 'trade', trade: old }, { type: 'trade', trade: tr });
        log(st, `🔁 ${actor.name}님이 ${other.name}님에게 조건을 수정해 다시 제안했습니다.`, 'trade', actor.id);
        break;
      }
      case 'RESPOND_TRADE': {
        const tr = st.trades.find((t) => t.id === action.tradeId);
        assert(tr && tr.status === 'pending', '이미 처리된 거래입니다.');
        assert(tr.to === actor.id, '내가 받은 거래가 아닙니다.');
        const from = playerById(st, tr.from)!;
        if (!action.accept) {
          tr.status = 'rejected';
          tr.resolvedAt = Date.now();
          ev.push({ type: 'trade', trade: tr });
          log(st, `❌ ${actor.name}님이 ${from.name}님의 거래를 거절했습니다.`, 'trade', actor.id);
          break;
        }
        try {
          validateTerms(st, tr.from, tr.to, tr);
        } catch {
          tr.status = 'invalid';
          tr.resolvedAt = Date.now();
          ev.push({ type: 'trade', trade: tr });
          log(st, '⚠️ 조건이 더 이상 유효하지 않아 거래가 취소되었습니다.', 'trade');
          break;
        }
        executeTrade(st, tr, ev);
        break;
      }
      case 'CANCEL_TRADE': {
        const tr = st.trades.find((t) => t.id === action.tradeId);
        assert(tr && tr.status === 'pending', '이미 처리된 거래입니다.');
        assert(tr.from === actor.id, '내가 제안한 거래만 취소할 수 있습니다.');
        tr.status = 'cancelled';
        tr.resolvedAt = Date.now();
        ev.push({ type: 'trade', trade: tr });
        log(st, `${actor.name}님이 거래 제안을 취소했습니다.`, 'trade', actor.id);
        break;
      }
      default:
        throw new RuleError('알 수 없는 행동입니다.');
    }
    st.version++;
    return { ok: true, state: st, events: ev };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, state: orig, events: [], error: e.message };
    throw e;
  }
}

/** 서버 시계로 오래된 대출 신청을 취소 */
export function expireLoanRequest(orig: GameState, maxAgeMs: number): ApplyResult | null {
  const lr = orig.loanRequest;
  if (!lr || Date.now() - lr.createdAt < maxAgeMs) return null;
  const st: GameState = structuredClone(orig);
  const p = playerById(st, lr.player)!;
  st.loanRequest = null;
  log(st, `⌛ 동의한 사람이 없어 ${p.name}님의 대출 신청이 취소되었습니다.`, 'danger', p.id);
  st.version++;
  return { ok: true, state: st, events: [{ type: 'loan', player: p.id, amount: lr.amount, status: 'rejected' }] };
}

function newTradeId(st: GameState) {
  return `tr${st.turnCounter}-${st.trades.length}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
function trimTrades(st: GameState) {
  const resolved = st.trades.filter((t) => t.status !== 'pending');
  if (resolved.length > 40) {
    const drop = new Set(resolved.slice(0, resolved.length - 40).map((t) => t.id));
    st.trades = st.trades.filter((t) => !drop.has(t.id));
  }
}

function sanitizeTerms(a: TradeTerms): TradeTerms {
  const num = (x: unknown) => Math.max(0, Math.floor(Number(x) || 0));
  const tiles = (x: unknown) =>
    Array.isArray(x) ? [...new Set(x.map((v) => Math.floor(Number(v))).filter((v) => Number.isInteger(v) && v >= 0 && v < BOARD_SIZE))] : [];
  const cards = (c: any): CardCounts => ({ waiver: Math.min(2, num(c?.waiver)), escape: Math.min(1, num(c?.escape)) });
  return {
    offerCash: num(a.offerCash),
    offerTiles: tiles(a.offerTiles),
    requestCash: num(a.requestCash),
    requestTiles: tiles(a.requestTiles),
    offerCards: cards(a.offerCards),
    requestCards: cards(a.requestCards),
  };
}

export function cardsOf(t: TradeTerms, side: 'offer' | 'request'): CardCounts {
  return (side === 'offer' ? t.offerCards : t.requestCards) ?? { waiver: 0, escape: 0 };
}

function validateTerms(st: GameState, fromId: string, toId: string, t: TradeTerms) {
  const from = playerById(st, fromId)!;
  const to = playerById(st, toId)!;
  const oc = cardsOf(t, 'offer');
  const rc = cardsOf(t, 'request');
  assert(!from.bankrupt && !to.bankrupt, '파산한 플레이어와는 거래할 수 없습니다.');
  const empty = !t.offerCash && !t.offerTiles.length && !t.requestCash && !t.requestTiles.length && !oc.waiver && !oc.escape && !rc.waiver && !rc.escape;
  assert(!empty, '거래 내용이 비어 있습니다.');
  assert(t.offerCash <= from.cash, `${from.name}님의 현금이 부족합니다.`);
  assert(t.requestCash <= to.cash, `${to.name}님의 현금이 부족합니다.`);
  assert(oc.waiver <= from.waiverCards && oc.escape <= from.escapeCards, `${from.name}님에게 그 카드가 없습니다.`);
  assert(rc.waiver <= to.waiverCards && rc.escape <= to.escapeCards, `${to.name}님에게 그 카드가 없습니다.`);
  for (const tile of t.offerTiles) assert(ownership(st, tile)?.owner === fromId, `${TILES[tile].name}은(는) ${from.name}님의 땅이 아닙니다.`);
  for (const tile of t.requestTiles) assert(ownership(st, tile)?.owner === toId, `${TILES[tile].name}은(는) ${to.name}님의 땅이 아닙니다.`);
  const pend = st.pending;
  if (pend && pend.kind === 'waiver') assert(![...t.offerTiles, ...t.requestTiles].includes(pend.tile), '지금 처리 중인 칸은 거래할 수 없습니다.');
}

function executeTrade(st: GameState, tr: Trade, ev: GameEvent[]) {
  const from = playerById(st, tr.from)!;
  const to = playerById(st, tr.to)!;
  from.cash += tr.requestCash - tr.offerCash;
  to.cash += tr.offerCash - tr.requestCash;
  for (const tile of tr.offerTiles) st.props[String(tile)].owner = to.id;
  for (const tile of tr.requestTiles) st.props[String(tile)].owner = from.id;
  moveCards(st, from, to, cardsOf(tr, 'offer'));
  moveCards(st, to, from, cardsOf(tr, 'request'));
  const net = tr.requestCash - tr.offerCash;
  if (net !== 0) ev.push({ type: 'money', player: from.id, delta: net, reason: '거래' }, { type: 'money', player: to.id, delta: -net, reason: '거래' });
  tr.status = 'accepted';
  tr.resolvedAt = Date.now();
  ev.push({ type: 'trade', trade: tr });
  log(st, `✅ 거래 성립! ${from.name}님 [${describeSide(tr.offerCash, tr.offerTiles, cardsOf(tr, 'offer'))}] ⇄ ${to.name}님 [${describeSide(tr.requestCash, tr.requestTiles, cardsOf(tr, 'request'))}]`, 'trade');
}

export function describeSide(cash: number, tiles: number[], cards?: CardCounts) {
  const parts = [cash ? `${formatMoney(cash)}원` : '', ...tiles.map((x) => TILES[x].name)];
  if (cards?.waiver) parts.push(`우대권 ${cards.waiver}장`);
  if (cards?.escape) parts.push('무전기');
  return parts.filter(Boolean).join(', ') || '없음';
}

export function addChat(st: GameState, pid: string, text: string, quick = false) {
  const p = playerById(st, pid);
  if (!p) return null;
  const clean = String(text).replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120);
  if (!clean) return null;
  const entry = { t: Date.now(), player: pid, name: p.name, text: clean, quick };
  st.chat.push(entry);
  if (st.chat.length > 100) st.chat.splice(0, st.chat.length - 100);
  return entry;
}

/** 시간 초과·연결 끊김 시 자동 진행 (구매·건설은 하지 않음) */
export function forceTimeoutAction(st: GameState): GameAction | null {
  const p = currentPlayer(st);
  switch (st.phase) {
    case 'roll':
    case 'space':
      if (st.loanRequest?.player === p.id) return null;
      return { type: 'ROLL' };
    case 'buy':
      return { type: 'PASS' };
    case 'waiver':
      return { type: 'USE_WAIVER' };
    case 'debt': {
      const pd = st.pending;
      if (pd?.kind !== 'debt') return null;
      if (st.loanRequest?.player === p.id) return null;
      if (p.cash >= pd.amount) return { type: 'PAY_DEBT' };
      if (p.cash + liquidationValue(st, p.id) < pd.amount) return { type: 'BANKRUPT' };
      const tiles = ownedTiles(st, p.id).sort((a, b) => effectiveToll(st, a, ownership(st, a)) - effectiveToll(st, b, ownership(st, b)));
      for (const t of tiles) {
        const o = ownership(st, t)!;
        if (o.hotel) return { type: 'SELL', tile: t, part: 'hotel' };
        if (o.building) return { type: 'SELL', tile: t, part: 'building' };
        if (o.villas > 0) return { type: 'SELL', tile: t, part: 'villa' };
      }
      if (p.waiverCards > 0) return { type: 'SELL_CARD', card: 'waiver' };
      if (p.escapeCards > 0) return { type: 'SELL_CARD', card: 'escape' };
      return { type: 'SELL', tile: tiles[0], part: 'all' };
    }
    default:
      return null;
  }
}

export function estimateAnimMs(events: GameEvent[]): number {
  let ms = 0;
  for (const e of events) {
    switch (e.type) {
      case 'dice':
        ms += 1100;
        break;
      case 'move':
        ms += e.mode === 'fly' ? 900 : e.mode === 'jump' ? 600 : e.path.length * 190 + 200;
        break;
      case 'card':
        ms += 2200;
        break;
      case 'toll':
        ms += e.big ? 1400 : 700;
        break;
      case 'buy':
      case 'build':
        ms += 800;
        break;
      case 'bankrupt':
        ms += 2300;
        break;
      case 'turn':
        ms += 650;
        break;
      default:
        ms += 80;
    }
  }
  return ms;
}
