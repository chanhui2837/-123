// 서버 권한 게임 엔진. 순수 TypeScript, 상태를 복제한 뒤 규칙을 적용하고
// 실패하면 원본을 건드리지 않는다(원자성).
import {
  BOARD_SIZE,
  CARDS,
  COLUMBIA_INDEX,
  FUND_PAY,
  ISLAND_INDEX,
  ISLAND_TURNS,
  SALARY,
  SPACE_FEE,
  SPACE_INDEX,
  START_CASH,
  TILES,
  isProperty,
  formatMoney,
} from './board.js';
import type {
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

export type Rng = (maxExclusive: number) => number; // 0..max-1

export const defaultRng: Rng = (n) => Math.floor(Math.random() * n);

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
  settings: GameSettings,
  mode: GameState['mode'],
  rng: Rng = defaultRng,
  partyName?: string,
): GameState {
  if (players.length < 2 || players.length > 4) throw new Error('플레이어는 2~4명이어야 합니다.');
  const now = Date.now();
  const order = shuffle(players, rng);
  const ps: PlayerState[] = order.map((p, i) => ({
    ...p,
    color: PLAYER_COLORS[i],
    cash: START_CASH,
    pos: 0,
    islandTurns: 0,
    doubles: 0,
    escapeCards: 0,
    waiverCards: 0,
    spaceTravel: false,
    bankrupt: false,
    connected: p.isBot,
  }));
  const st: GameState = {
    id,
    version: 1,
    status: 'playing',
    mode,
    partyName,
    settings,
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
  };
  log(st, `게임 시작! 순서: ${ps.map((p) => p.name).join(' → ')}`, 'system');
  log(st, `${ps[0].name}님의 차례입니다.`, 'turn', ps[0].id);
  return st;
}

// ------------------------------------------------------------
// 헬퍼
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

export function propertyValue(tile: number, o?: Ownership): number {
  const t = TILES[tile];
  let v = t.price ?? 0;
  if (o && t.kind === 'city') {
    v += o.villas * (t.villaCost ?? 0);
    if (o.building) v += t.buildingCost ?? 0;
    if (o.hotel) v += t.hotelCost ?? 0;
  }
  return v;
}

export function tollFor(tile: number, o?: Ownership): number {
  const t = TILES[tile];
  if (!o) return 0;
  if (t.kind === 'special') return t.toll ?? 0;
  if (t.kind !== 'city') return 0;
  let v = t.landToll ?? 0;
  v += o.villas * (t.villaToll ?? 0);
  if (o.building) v += t.buildingToll ?? 0;
  if (o.hotel) v += t.hotelToll ?? 0;
  return v;
}

export function totalAssets(st: GameState, pid: string): number {
  const p = playerById(st, pid);
  if (!p || p.bankrupt) return 0;
  let v = p.cash;
  for (const [k, o] of Object.entries(st.props)) if (o.owner === pid) v += propertyValue(Number(k), o);
  return v;
}

/** 은행 매각 시 받을 수 있는 최대 금액(반값) */
export function liquidationValue(st: GameState, pid: string): number {
  let v = 0;
  for (const [k, o] of Object.entries(st.props)) if (o.owner === pid) v += Math.floor(propertyValue(Number(k), o) / 2);
  return v;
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

function alivePlayers(st: GameState) {
  return st.players.filter((p) => !p.bankrupt);
}

function give(st: GameState, p: PlayerState, amount: number, reason: string, ev: GameEvent[], big = false) {
  if (amount === 0) return;
  p.cash += amount;
  ev.push({ type: 'money', player: p.id, delta: amount, reason, big });
}

/** 출발지를 지나거나 도착할 때 월급 */
function paySalary(st: GameState, p: PlayerState, ev: GameEvent[]) {
  p.cash += SALARY;
  ev.push({ type: 'salary', player: p.id, amount: SALARY });
  log(st, `${p.name}님이 출발지를 지나 월급 ${formatMoney(SALARY)}원을 받았습니다.`, 'money', p.id);
}

/** 앞으로 n칸 이동, 경로 생성 */
function walk(st: GameState, p: PlayerState, steps: number, ev: GameEvent[], mode: 'walk' | 'jump' = 'walk') {
  const path: number[] = [];
  let pos = p.pos;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % BOARD_SIZE;
    path.push(pos);
  }
  ev.push({ type: 'move', player: p.id, path, mode });
  const passedStart = p.pos + steps >= BOARD_SIZE;
  p.pos = pos;
  if (passedStart) paySalary(st, p, ev);
}

/** 목적지까지 앞으로 이동(카드/우주여행) */
function travelTo(st: GameState, p: PlayerState, target: number, ev: GameEvent[], mode: 'fly' | 'walk' = 'fly') {
  const steps = (target - p.pos + BOARD_SIZE) % BOARD_SIZE;
  if (steps === 0) return;
  const path: number[] = [];
  let pos = p.pos;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % BOARD_SIZE;
    path.push(pos);
  }
  const passedStart = p.pos + steps >= BOARD_SIZE;
  ev.push({ type: 'move', player: p.id, path, mode });
  p.pos = target;
  if (passedStart) paySalary(st, p, ev);
}

function sendToIsland(st: GameState, p: PlayerState, ev: GameEvent[], reason: string) {
  ev.push({ type: 'move', player: p.id, path: [ISLAND_INDEX], mode: 'jump' });
  p.pos = ISLAND_INDEX;
  p.islandTurns = ISLAND_TURNS;
  p.doubles = 0;
  ev.push({ type: 'island', player: p.id });
  log(st, `${p.name}님이 ${reason} 무인도에 갇혔습니다. (${ISLAND_TURNS}턴)`, 'danger', p.id);
}

/**
 * 현재 플레이어에게 지불 요구. 현금이 부족하면 debt 단계로 전환.
 * @returns true면 즉시 지불 완료
 */
function chargeCurrent(
  st: GameState,
  p: PlayerState,
  amount: number,
  to: string | 'bank' | 'fund',
  reason: string,
  ev: GameEvent[],
): boolean {
  if (amount <= 0) return true;
  if (p.cash >= amount) {
    transfer(st, p, amount, to, reason, ev);
    return true;
  }
  st.phase = 'debt';
  st.pending = { kind: 'debt', amount, to, reason };
  log(st, `${p.name}님의 현금이 부족합니다. ${formatMoney(amount)}원을 마련해야 합니다. (${reason})`, 'danger', p.id);
  return false;
}

function transfer(st: GameState, p: PlayerState, amount: number, to: string | 'bank' | 'fund', reason: string, ev: GameEvent[]) {
  p.cash -= amount;
  ev.push({ type: 'money', player: p.id, delta: -amount, reason, big: amount >= 50 });
  if (to === 'fund') {
    st.fund += amount;
  } else if (to !== 'bank') {
    const r = playerById(st, to);
    if (r && !r.bankrupt) {
      r.cash += amount;
      ev.push({ type: 'money', player: r.id, delta: amount, reason, big: amount >= 50 });
    }
  }
}

/** 현재 턴이 아닌 플레이어의 강제 지불: 건물→땅 순으로 자동 매각 후 지불, 불가하면 파산 */
function forcePay(st: GameState, p: PlayerState, amount: number, to: string | 'bank' | 'fund', reason: string, ev: GameEvent[]) {
  if (p.cash < amount) autoLiquidate(st, p, amount, ev);
  if (p.cash >= amount) {
    transfer(st, p, amount, to, reason, ev);
    return;
  }
  // 가진 만큼 지불하고 파산
  const paid = p.cash;
  if (paid > 0) transfer(st, p, paid, to, reason, ev);
  declareBankrupt(st, p, ev);
}

/** 매각 순서: 건물(호텔→빌딩→별장) 중 가치 낮은 땅부터, 그 다음 땅 */
export function autoLiquidate(st: GameState, p: PlayerState, target: number, ev: GameEvent[]) {
  const tiles = ownedTiles(st, p.id).sort((a, b) => propertyValue(a, ownership(st, a)) - propertyValue(b, ownership(st, b)));
  for (const t of tiles) {
    if (p.cash >= target) return;
    const o = ownership(st, t)!;
    while (p.cash < target && (o.villas > 0 || o.building || o.hotel)) {
      const part = o.villas > 0 ? 'villa' : o.building ? 'building' : 'hotel';
      sellPart(st, p, t, part, ev);
    }
  }
  for (const t of tiles) {
    if (p.cash >= target) return;
    if (ownership(st, t)) sellPart(st, p, t, 'all', ev);
  }
}

function sellPart(st: GameState, p: PlayerState, tile: number, part: 'all' | 'villa' | 'building' | 'hotel', ev: GameEvent[]): number {
  const o = ownership(st, tile);
  const t = TILES[tile];
  if (!o || o.owner !== p.id) throw new Error('소유하지 않은 부동산입니다.');
  let amount = 0;
  if (part === 'all') {
    amount = Math.floor(propertyValue(tile, o) / 2);
    delete st.props[String(tile)];
    log(st, `${p.name}님이 ${t.name}을(를) 은행에 ${formatMoney(amount)}원에 매각했습니다.`, 'money', p.id);
  } else if (part === 'villa') {
    if (o.villas <= 0) throw new Error('별장이 없습니다.');
    o.villas--;
    amount = Math.floor((t.villaCost ?? 0) / 2);
    log(st, `${p.name}님이 ${t.name}의 별장을 ${formatMoney(amount)}원에 매각했습니다.`, 'money', p.id);
  } else if (part === 'building') {
    if (!o.building) throw new Error('빌딩이 없습니다.');
    o.building = false;
    amount = Math.floor((t.buildingCost ?? 0) / 2);
    log(st, `${p.name}님이 ${t.name}의 빌딩을 ${formatMoney(amount)}원에 매각했습니다.`, 'money', p.id);
  } else {
    if (!o.hotel) throw new Error('호텔이 없습니다.');
    o.hotel = false;
    amount = Math.floor((t.hotelCost ?? 0) / 2);
    log(st, `${p.name}님이 ${t.name}의 호텔을 ${formatMoney(amount)}원에 매각했습니다.`, 'money', p.id);
  }
  p.cash += amount;
  ev.push({ type: 'sell', player: p.id, tile, amount });
  ev.push({ type: 'money', player: p.id, delta: amount, reason: '매각' });
  return amount;
}

function declareBankrupt(st: GameState, p: PlayerState, ev: GameEvent[]) {
  if (p.bankrupt) return;
  p.bankrupt = true;
  p.cash = 0;
  for (const t of ownedTiles(st, p.id)) delete st.props[String(t)];
  // 관련된 대기 중 거래 무효화
  for (const tr of st.trades) {
    if (tr.status === 'pending' && (tr.from === p.id || tr.to === p.id)) {
      tr.status = 'invalid';
      tr.resolvedAt = Date.now();
    }
  }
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
    st.finishedAt = Date.now();
    st.winnerId = ranking[0] ?? null;
    st.ranking = ranking;
    const w = st.winnerId ? playerById(st, st.winnerId) : null;
    log(
      st,
      byRounds
        ? `🏁 ${st.settings.maxRounds}라운드가 끝났습니다. 총자산 1위 ${w?.name}님 승리!`
        : `🏆 ${w?.name}님이 최후의 1인으로 승리했습니다!`,
      'system',
    );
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
  // 라운드 증가: 새 인덱스가 이전보다 작거나 같으면 한 바퀴 돈 것
  if (idx <= st.current) {
    st.round++;
    if (st.settings.maxRounds > 0 && st.round > st.settings.maxRounds) {
      st.round = st.settings.maxRounds;
      checkGameOver(st, ev, true);
      return;
    }
  }
  st.current = idx;
  st.turnCounter++;
  const p = st.players[idx];
  p.doubles = 0;
  st.dice = null;
  st.turnStartedAt = Date.now();
  if (p.spaceTravel) {
    st.phase = 'space';
    st.pending = { kind: 'space' };
  } else {
    st.phase = 'roll';
    st.pending = null;
  }
  ev.push({ type: 'turn', player: p.id, round: st.round });
  log(st, `${p.name}님의 차례입니다.${p.islandTurns > 0 ? ` (무인도 ${p.islandTurns}턴 남음)` : ''}`, 'turn', p.id);
}

/** 칸 처리 후: 더블이면 한 번 더, 아니면 다음 턴 */
function finishStep(st: GameState, ev: GameEvent[]) {
  if (st.status === 'finished') return;
  if (st.phase === 'buy' || st.phase === 'build' || st.phase === 'waiver' || st.phase === 'debt') return;
  const p = currentPlayer(st);
  if (p.bankrupt) {
    nextTurn(st, ev);
    return;
  }
  const d = st.dice;
  const rolledDouble = d && d[0] === d[1];
  if (rolledDouble && p.doubles > 0 && p.islandTurns === 0 && !p.spaceTravel) {
    st.phase = 'roll';
    st.pending = null;
    st.turnStartedAt = Date.now();
    log(st, `🎲 더블! ${p.name}님이 한 번 더 굴립니다.`, 'info', p.id);
    return;
  }
  nextTurn(st, ev);
}

/** 도착한 칸의 효과 처리 */
function resolveTile(st: GameState, p: PlayerState, ev: GameEvent[], depth = 0) {
  const tile = TILES[p.pos];
  switch (tile.kind) {
    case 'start':
      log(st, `${p.name}님이 출발지에 도착했습니다.`, 'info', p.id);
      break;
    case 'island':
      if (p.islandTurns === 0) sendToIsland(st, p, ev, '');
      break;
    case 'space':
      p.spaceTravel = true;
      p.doubles = 0;
      log(st, `🚀 ${p.name}님이 우주여행 정거장에 도착! 다음 차례에 원하는 곳으로 이동할 수 있습니다.`, 'info', p.id);
      break;
    case 'fundReceive': {
      const amount = st.fund;
      if (amount > 0) {
        st.fund = 0;
        give(st, p, amount, '사회복지기금 수령', ev, amount >= 50);
        ev.push({ type: 'fund', player: p.id, amount, receive: true });
        log(st, `🎁 ${p.name}님이 사회복지기금 ${formatMoney(amount)}원을 받았습니다!`, 'money', p.id);
      } else {
        log(st, `${p.name}님이 사회복지기금 수령처에 도착했지만 모인 기금이 없습니다.`, 'info', p.id);
      }
      break;
    }
    case 'fundPay': {
      log(st, `${p.name}님이 사회복지기금 ${formatMoney(FUND_PAY)}원을 냅니다.`, 'money', p.id);
      ev.push({ type: 'fund', player: p.id, amount: FUND_PAY, receive: false });
      chargeCurrent(st, p, FUND_PAY, 'fund', '사회복지기금', ev);
      break;
    }
    case 'key':
      drawCard(st, p, ev, depth);
      break;
    case 'city':
    case 'special': {
      const o = ownership(st, p.pos);
      if (!o) {
        if (p.cash >= (tile.price ?? 0)) {
          st.phase = 'buy';
          st.pending = { kind: 'buy', tile: p.pos };
        } else {
          log(st, `${p.name}님은 ${tile.name}을(를) 살 돈이 부족합니다.`, 'info', p.id);
        }
      } else if (o.owner === p.id) {
        if (tile.kind === 'city' && o.boughtTurn !== st.turnCounter && canBuildAnything(o) && p.cash >= cheapestBuild(p.pos, o)) {
          st.phase = 'build';
          st.pending = { kind: 'build', tile: p.pos };
        } else {
          log(st, `${p.name}님이 자신의 땅 ${tile.name}에 도착했습니다.`, 'info', p.id);
        }
      } else {
        const owner = playerById(st, o.owner)!;
        const amount = tollFor(p.pos, o);
        if (p.waiverCards > 0) {
          st.phase = 'waiver';
          st.pending = { kind: 'waiver', tile: p.pos, amount, to: owner.id };
        } else {
          payToll(st, p, owner.id, p.pos, amount, ev);
        }
      }
      break;
    }
  }
}

function payToll(st: GameState, p: PlayerState, ownerId: string, tile: number, amount: number, ev: GameEvent[]) {
  const owner = playerById(st, ownerId)!;
  const big = amount >= 80;
  ev.push({ type: 'toll', from: p.id, to: ownerId, tile, amount, big });
  log(st, `💸 ${p.name}님이 ${owner.name}님의 ${TILES[tile].name}에 통행료 ${formatMoney(amount)}원을 지불합니다.`, 'toll', p.id);
  chargeCurrent(st, p, amount, ownerId, `${TILES[tile].name} 통행료`, ev);
}

function canBuildAnything(o: Ownership) {
  return o.villas < 2 || !o.building || !o.hotel;
}

function cheapestBuild(tile: number, o: Ownership) {
  const t = TILES[tile];
  const opts: number[] = [];
  if (o.villas < 2) opts.push(t.villaCost ?? 0);
  if (!o.building) opts.push(t.buildingCost ?? 0);
  if (!o.hotel) opts.push(t.hotelCost ?? 0);
  return Math.min(...opts);
}

export function buildCost(tile: number, villas: number, building: boolean, hotel: boolean) {
  const t = TILES[tile];
  return villas * (t.villaCost ?? 0) + (building ? t.buildingCost ?? 0 : 0) + (hotel ? t.hotelCost ?? 0 : 0);
}

function drawCard(st: GameState, p: PlayerState, ev: GameEvent[], depth: number) {
  if (st.deckPos >= st.deck.length) {
    st.deck = shuffle(CARDS.map((c) => c.id), defaultRng);
    st.deckPos = 0;
  }
  const cardId = st.deck[st.deckPos++];
  const card = CARDS[cardId];
  st.lastCard = cardId;
  ev.push({ type: 'card', player: p.id, card: cardId });
  log(st, `🔑 ${p.name}님이 황금열쇠 「${card.title}」을(를) 뽑았습니다. ${card.text}`, 'card', p.id);
  const e = card.effect;
  switch (e.type) {
    case 'gain':
      give(st, p, e.amount, card.title, ev);
      break;
    case 'pay':
      chargeCurrent(st, p, e.amount, e.to, card.title, ev);
      break;
    case 'collectAll':
      for (const o of alivePlayers(st)) {
        if (o.id === p.id) continue;
        forcePay(st, o, e.amount, p.id, card.title, ev);
      }
      break;
    case 'perBuilding': {
      const c = buildingCounts(st, p.id);
      const amount = c.villa * e.villa + c.building * e.building + c.hotel * e.hotel;
      if (amount > 0) chargeCurrent(st, p, amount, 'bank', card.title, ev);
      else log(st, `${p.name}님은 건물이 없어 낼 돈이 없습니다.`, 'info', p.id);
      break;
    }
    case 'halfSale': {
      const tiles = ownedTiles(st, p.id);
      if (tiles.length === 0) {
        log(st, `${p.name}님은 부동산이 없어 아무 일도 일어나지 않았습니다.`, 'info', p.id);
        break;
      }
      const best = tiles.sort((a, b) => propertyValue(b, ownership(st, b)) - propertyValue(a, ownership(st, a)))[0];
      sellPart(st, p, best, 'all', ev);
      break;
    }
    case 'keep':
      if (e.item === 'escape') p.escapeCards++;
      else p.waiverCards++;
      break;
    case 'moveTo':
      if (e.tile === 0) {
        travelTo(st, p, 0, ev, 'walk');
        if (p.pos === 0 && !ev.some((x) => x.type === 'salary' && x.player === p.id)) paySalary(st, p, ev);
      } else {
        travelTo(st, p, e.tile, ev, 'fly');
        if (depth < 3) resolveTile(st, p, ev, depth + 1);
      }
      break;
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
      sendToIsland(st, p, ev, '폭풍을 만나');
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
      break;
    }
  }
}

// ------------------------------------------------------------
// 액션 처리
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

export function applyAction(orig: GameState, actorId: string, action: GameAction, rng: Rng = defaultRng): ApplyResult {
  const st: GameState = structuredClone(orig);
  const ev: GameEvent[] = [];
  try {
    assert(st.status === 'playing', '이미 종료된 게임입니다.');
    const actor = playerById(st, actorId);
    assert(actor, '게임 참가자가 아닙니다.');
    assert(!actor.bankrupt, '파산한 플레이어는 행동할 수 없습니다.');
    const isTurn = currentPlayer(st).id === actorId;

    switch (action.type) {
      case 'ROLL': {
        assert(isTurn, '내 차례가 아닙니다.');
        assert(st.phase === 'roll' || st.phase === 'space', '지금은 주사위를 굴릴 수 없습니다.');
        if (st.phase === 'space') {
          // 우주여행 포기하고 일반 굴리기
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

        if (actor.islandTurns > 0) {
          if (dbl) {
            actor.islandTurns = 0;
            actor.doubles = 0; // 탈출한 더블은 추가 굴림이 없다
            ev.push({ type: 'island', player: actor.id, escaped: true });
            log(st, `🏝️ 더블! ${actor.name}님이 무인도를 탈출했습니다.`, 'info', actor.id);
            walk(st, actor, d[0] + d[1], ev);
            resolveTile(st, actor, ev);
            finishStep(st, ev);
          } else {
            actor.islandTurns--;
            log(
              st,
              actor.islandTurns > 0
                ? `${actor.name}님은 무인도에서 탈출하지 못했습니다. (${actor.islandTurns}턴 남음)`
                : `${actor.name}님은 다음 차례에 무인도를 떠날 수 있습니다.`,
              'info',
              actor.id,
            );
            nextTurn(st, ev);
          }
          break;
        }

        if (dbl) actor.doubles++;
        else actor.doubles = 0;
        if (actor.doubles >= 3) {
          actor.doubles = 0;
          sendToIsland(st, actor, ev, '더블을 3번 연속으로 굴려');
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
        assert(actor.escapeCards > 0, '무인도 탈출권이 없습니다.');
        actor.escapeCards--;
        actor.islandTurns = 0;
        ev.push({ type: 'island', player: actor.id, escaped: true });
        log(st, `🎫 ${actor.name}님이 무인도 탈출권을 사용했습니다. 주사위를 굴리세요.`, 'info', actor.id);
        break;
      }
      case 'BUY': {
        assert(isTurn && st.phase === 'buy' && st.pending?.kind === 'buy', '지금은 구매할 수 없습니다.');
        const tile = st.pending.tile;
        const t = TILES[tile];
        assert(isProperty(t), '구매할 수 없는 칸입니다.');
        assert(!ownership(st, tile), '이미 소유자가 있습니다.');
        assert(actor.pos === tile, '해당 칸에 있지 않습니다.');
        assert(actor.cash >= (t.price ?? 0), '돈이 부족합니다.');
        actor.cash -= t.price!;
        st.props[String(tile)] = { owner: actor.id, villas: 0, building: false, hotel: false, boughtTurn: st.turnCounter };
        ev.push({ type: 'buy', player: actor.id, tile, price: t.price! });
        ev.push({ type: 'money', player: actor.id, delta: -t.price!, reason: `${t.name} 구매` });
        log(st, `🏠 ${actor.name}님이 ${t.name}을(를) ${formatMoney(t.price!)}원에 구매했습니다.`, 'buy', actor.id);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'PASS': {
        assert(isTurn, '내 차례가 아닙니다.');
        if (st.phase === 'buy' || st.phase === 'build') {
          st.phase = 'roll';
          st.pending = null;
          finishStep(st, ev);
        } else if (st.phase === 'waiver' && st.pending?.kind === 'waiver') {
          const pd = st.pending;
          st.phase = 'roll';
          st.pending = null;
          payToll(st, actor, pd.to, pd.tile, pd.amount, ev);
          finishStep(st, ev);
        } else {
          throw new RuleError('지금은 넘길 수 없습니다.');
        }
        break;
      }
      case 'BUILD': {
        assert(isTurn && st.phase === 'build' && st.pending?.kind === 'build', '지금은 건설할 수 없습니다.');
        const tile = st.pending.tile;
        const o = ownership(st, tile);
        assert(o && o.owner === actor.id, '내 땅이 아닙니다.');
        const v = Math.floor(Number(action.villas) || 0);
        assert(v >= 0 && o.villas + v <= 2, '별장은 최대 2채까지 지을 수 있습니다.');
        assert(!(action.building && o.building), '이미 빌딩이 있습니다.');
        assert(!(action.hotel && o.hotel), '이미 호텔이 있습니다.');
        assert(v > 0 || action.building || action.hotel, '지을 건물을 선택하세요.');
        const cost = buildCost(tile, v, !!action.building, !!action.hotel);
        assert(actor.cash >= cost, '돈이 부족합니다.');
        actor.cash -= cost;
        o.villas += v;
        if (action.building) o.building = true;
        if (action.hotel) o.hotel = true;
        ev.push({ type: 'build', player: actor.id, tile, villas: v, building: !!action.building, hotel: !!action.hotel, cost });
        ev.push({ type: 'money', player: actor.id, delta: -cost, reason: '건설' });
        const parts = [v ? `별장 ${v}채` : '', action.building ? '빌딩' : '', action.hotel ? '호텔' : ''].filter(Boolean).join(', ');
        log(st, `🏗️ ${actor.name}님이 ${TILES[tile].name}에 ${parts}을(를) 지었습니다. (${formatMoney(cost)}원)`, 'build', actor.id);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'USE_WAIVER': {
        assert(isTurn && st.phase === 'waiver' && st.pending?.kind === 'waiver', '지금은 사용할 수 없습니다.');
        assert(actor.waiverCards > 0, '우대권이 없습니다.');
        actor.waiverCards--;
        ev.push({ type: 'waiver', player: actor.id, tile: st.pending.tile });
        log(st, `🎟️ ${actor.name}님이 우대권으로 통행료 ${formatMoney(st.pending.amount)}원을 면제받았습니다.`, 'toll', actor.id);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'SPACE_TRAVEL': {
        assert(isTurn && st.phase === 'space', '지금은 우주여행을 할 수 없습니다.');
        const target = Math.floor(Number(action.target));
        assert(target >= 0 && target < BOARD_SIZE && target !== SPACE_INDEX, '갈 수 없는 칸입니다.');
        const col = ownership(st, COLUMBIA_INDEX);
        const payTo = col && col.owner !== actor.id ? col.owner : col?.owner === actor.id ? null : 'bank';
        if (payTo) assert(actor.cash >= SPACE_FEE, `우주여행 비용 ${SPACE_FEE}만원이 부족합니다.`);
        actor.spaceTravel = false;
        st.pending = null;
        st.phase = 'roll';
        if (payTo) {
          transfer(st, actor, SPACE_FEE, payTo, '우주여행 비용', ev);
          log(
            st,
            `🚀 ${actor.name}님이 우주여행 비용 ${formatMoney(SPACE_FEE)}원을 ${payTo === 'bank' ? '은행에' : `${playerById(st, payTo)?.name}님(컬럼비아호 소유)에게`} 냈습니다.`,
            'money',
            actor.id,
          );
        }
        ev.push({ type: 'space', player: actor.id, target });
        log(st, `🚀 ${actor.name}님이 ${TILES[target].name}(으)로 우주여행을 떠납니다.`, 'info', actor.id);
        st.dice = null;
        travelTo(st, actor, target, ev, 'fly');
        resolveTile(st, actor, ev);
        if (st.phase === 'roll') nextTurn(st, ev);
        break;
      }
      case 'SELL': {
        assert(isTurn, '내 차례에만 매각할 수 있습니다.');
        assert(st.phase === 'roll' || st.phase === 'debt' || st.phase === 'space', '지금은 매각할 수 없습니다.');
        const tile = Math.floor(Number(action.tile));
        assert(['all', 'villa', 'building', 'hotel'].includes(action.part), '잘못된 요청입니다.');
        const o = ownership(st, tile);
        assert(o && o.owner === actor.id, '내 부동산이 아닙니다.');
        sellPart(st, actor, tile, action.part, ev);
        break;
      }
      case 'PAY_DEBT': {
        assert(isTurn && st.phase === 'debt' && st.pending?.kind === 'debt', '갚을 빚이 없습니다.');
        const pd = st.pending;
        assert(actor.cash >= pd.amount, `현금이 ${formatMoney(pd.amount - actor.cash)}원 부족합니다.`);
        transfer(st, actor, pd.amount, pd.to, pd.reason, ev);
        log(st, `${actor.name}님이 ${formatMoney(pd.amount)}원을 지불했습니다. (${pd.reason})`, 'money', actor.id);
        st.phase = 'roll';
        st.pending = null;
        finishStep(st, ev);
        break;
      }
      case 'BANKRUPT': {
        assert(isTurn && st.phase === 'debt' && st.pending?.kind === 'debt', '지금은 파산 선언을 할 수 없습니다.');
        const pd = st.pending;
        assert(actor.cash + liquidationValue(st, actor.id) < pd.amount, '자산을 매각하면 빚을 갚을 수 있습니다. 먼저 매각하세요.');
        // 가진 모든 것을 정리해 채권자에게 지급
        autoLiquidate(st, actor, Number.MAX_SAFE_INTEGER, ev);
        if (actor.cash > 0) transfer(st, actor, actor.cash, pd.to, pd.reason, ev);
        st.pending = null;
        st.phase = 'roll';
        declareBankrupt(st, actor, ev);
        if (st.status === 'playing') nextTurn(st, ev);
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
        ev.push({ type: 'trade', trade: old });
        ev.push({ type: 'trade', trade: tr });
        log(st, `🔁 ${actor.name}님이 ${other.name}님에게 거래 조건을 수정해 다시 제안했습니다.`, 'trade', actor.id);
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
        } catch (e) {
          tr.status = 'invalid';
          tr.resolvedAt = Date.now();
          ev.push({ type: 'trade', trade: tr });
          log(st, `⚠️ 조건이 더 이상 유효하지 않아 거래가 취소되었습니다.`, 'trade');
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

function newTradeId(st: GameState) {
  return `tr${st.turnCounter}-${st.trades.length}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function trimTrades(st: GameState) {
  // 처리된 거래는 최근 40개만 보관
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
  return { offerCash: num(a.offerCash), offerTiles: tiles(a.offerTiles), requestCash: num(a.requestCash), requestTiles: tiles(a.requestTiles) };
}

function validateTerms(st: GameState, fromId: string, toId: string, t: TradeTerms) {
  const from = playerById(st, fromId)!;
  const to = playerById(st, toId)!;
  assert(!from.bankrupt && !to.bankrupt, '파산한 플레이어와는 거래할 수 없습니다.');
  assert(t.offerCash > 0 || t.offerTiles.length > 0 || t.requestCash > 0 || t.requestTiles.length > 0, '거래 내용이 비어 있습니다.');
  assert(t.offerCash <= from.cash, `${from.name}님의 현금이 부족합니다.`);
  assert(t.requestCash <= to.cash, `${to.name}님의 현금이 부족합니다.`);
  for (const tile of t.offerTiles) assert(ownership(st, tile)?.owner === fromId, `${TILES[tile].name}은(는) ${from.name}님의 땅이 아닙니다.`);
  for (const tile of t.requestTiles) assert(ownership(st, tile)?.owner === toId, `${TILES[tile].name}은(는) ${to.name}님의 땅이 아닙니다.`);
  // 진행 중인 구매/건설 대상 땅은 거래 불가 (상태 꼬임 방지)
  const pend = st.pending;
  if (pend && 'tile' in pend && (pend.kind === 'build' || pend.kind === 'waiver')) {
    assert(![...t.offerTiles, ...t.requestTiles].includes(pend.tile), '지금 처리 중인 칸은 거래할 수 없습니다.');
  }
}

function executeTrade(st: GameState, tr: Trade, ev: GameEvent[]) {
  const from = playerById(st, tr.from)!;
  const to = playerById(st, tr.to)!;
  // 동시에 이전
  from.cash -= tr.offerCash;
  to.cash += tr.offerCash;
  to.cash -= tr.requestCash;
  from.cash += tr.requestCash;
  for (const tile of tr.offerTiles) st.props[String(tile)].owner = to.id;
  for (const tile of tr.requestTiles) st.props[String(tile)].owner = from.id;
  const net = tr.requestCash - tr.offerCash;
  if (net !== 0) {
    ev.push({ type: 'money', player: from.id, delta: net, reason: '거래' });
    ev.push({ type: 'money', player: to.id, delta: -net, reason: '거래' });
  }
  tr.status = 'accepted';
  tr.resolvedAt = Date.now();
  ev.push({ type: 'trade', trade: tr });
  const desc = (cash: number, tiles: number[]) =>
    [cash ? `${formatMoney(cash)}원` : '', ...tiles.map((x) => TILES[x].name)].filter(Boolean).join(', ') || '없음';
  log(
    st,
    `✅ 거래 성립! ${from.name}님 [${desc(tr.offerCash, tr.offerTiles)}] ⇄ ${to.name}님 [${desc(tr.requestCash, tr.requestTiles)}]`,
    'trade',
  );
  // debt 상태였던 현재 플레이어가 거래로 돈을 마련한 경우는 PAY_DEBT로 처리
}

/** 게임 내 채팅 (상태 버전은 올리지 않음) */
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

/** 라운드 제한 등 외부에서 강제 종료(모든 사람이 나간 경우 등에는 사용 안 함) */
export function forceTimeoutAction(st: GameState): GameAction | null {
  const p = currentPlayer(st);
  switch (st.phase) {
    case 'roll':
      return { type: 'ROLL' };
    case 'space':
      return { type: 'ROLL' };
    case 'buy':
    case 'build':
      return { type: 'PASS' };
    case 'waiver':
      return { type: 'USE_WAIVER' };
    case 'debt': {
      const pd = st.pending;
      if (pd?.kind !== 'debt') return null;
      if (p.cash >= pd.amount) return { type: 'PAY_DEBT' };
      if (p.cash + liquidationValue(st, p.id) < pd.amount) return { type: 'BANKRUPT' };
      // 가장 싼 것부터 매각
      const tiles = ownedTiles(st, p.id).sort((a, b) => propertyValue(a, ownership(st, a)) - propertyValue(b, ownership(st, b)));
      for (const t of tiles) {
        const o = ownership(st, t)!;
        if (o.villas > 0) return { type: 'SELL', tile: t, part: 'villa' };
        if (o.building) return { type: 'SELL', tile: t, part: 'building' };
        if (o.hotel) return { type: 'SELL', tile: t, part: 'hotel' };
      }
      return { type: 'SELL', tile: tiles[0], part: 'all' };
    }
    default:
      return null;
  }
}

/** 이벤트 재생에 걸리는 대략적 시간(ms). 서버가 봇 행동 간격을 맞추는 데 사용 */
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
        ms += 1800;
        break;
      case 'toll':
        ms += e.big ? 1400 : 700;
        break;
      case 'buy':
      case 'build':
        ms += 700;
        break;
      case 'bankrupt':
        ms += 2200;
        break;
      case 'turn':
        ms += 600;
        break;
      case 'trade':
        ms += 300;
        break;
      default:
        ms += 60;
    }
  }
  return ms;
}
