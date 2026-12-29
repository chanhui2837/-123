import type { ItemId } from './items.js';

export type BotLevel = 'easy' | 'normal' | 'hard';

export type PieceRef = { kind: 'preset'; id: string } | { kind: 'custom'; userId: string; rev: number };

export interface PlayerState {
  id: string; // 게임 내 고유 id (userId 또는 bot-xxx)
  userId: string | null;
  name: string;
  isBot: boolean;
  botLevel?: BotLevel;
  piece: PieceRef;
  color: string;
  avatar?: string | null;
  cash: number;
  pos: number;
  islandTurns: number;
  doubles: number;
  escapeCards: number;
  waiverCards: number;
  spaceTravel: boolean;
  bankrupt: boolean;
  connected: boolean;
  /** 무인도를 더블로 탈출한 뒤 다시 굴리는 중 (이 굴림의 더블은 추가 굴림 없음) */
  freedRoll: boolean;
  laps: number; // 출발지를 지난 횟수
  loan: { amount: number; dueRound: number } | null;
  loanUsed: boolean;
  // --- 스페셜 모드 ---
  /** 보유 아이템 카드 */
  items: ItemId[];
  /** 얼음: 남은 쉬는 차례 */
  frozen: number;
  /** 방패: 다음 통행료 1회 막기 */
  shield: boolean;
  /** 통행료 2배 (내 다음 차례 시작 전까지) */
  tollBoost: boolean;
  /** 반값 쿠폰: 다음 땅 구매 반값 */
  coupon: boolean;
  /** 이번 차례 끝나고 한 번 더 굴림 */
  bonusRoll: boolean;
  /** 조작 주사위로 정한 다음 주사위 */
  nextDice: [number, number] | null;
  /** 지금까지 산 땅 수 (스킬 조건) */
  landsBought: number;
  /** 마지막으로 아이템을 쓴 턴 번호 (한 차례에 1장) */
  itemUsedTurn: number;
  /** 대출을 거절당한 턴 (같은 차례에 다시 신청 불가) */
  loanDeniedTurn?: number;
  /** 장착한 펫 (일반·스페셜 모두 작동) */
  pet?: string | null;
  /** 이번 게임에서 번 코인 (게임이 끝나면 계정에 지급) */
  coins?: number;
  /** 이번 게임 기록 (MVP 칭호·일일 미션용) */
  gstats?: GameStats;
}

export interface GameStats {
  tollIn: number;
  tollOut: number;
  doubles: number;
  bought: number;
  built: number;
  items: number;
  island: number;
  takeovers: number;
}

export interface LoanRequest {
  id: string;
  player: string;
  amount: number;
  responses: Record<string, boolean>;
  createdAt: number;
}

export interface CardCounts {
  waiver: number;
  escape: number;
}

export interface Ownership {
  owner: string;
  villas: number; // 0..2
  building: boolean;
  hotel: boolean;
  boughtTurn: number;
}

export type Pending =
  | { kind: 'buy'; tile: number }
  | { kind: 'waiver'; tile: number; amount: number; to: string }
  | { kind: 'debt'; amount: number; to: string | 'bank' | 'fund'; reason: string; resume?: 'turnStart' }
  | { kind: 'space' }
  | null;

export type Phase = 'roll' | 'buy' | 'waiver' | 'debt' | 'space' | 'gameover';

export interface TradeTerms {
  offerCash: number;
  offerTiles: number[];
  requestCash: number;
  requestTiles: number[];
  offerCards?: CardCounts;
  requestCards?: CardCounts;
}

export interface Trade extends TradeTerms {
  id: string;
  from: string;
  to: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'countered' | 'invalid';
  createdAt: number;
  resolvedAt?: number;
  note?: string;
}

export interface LogEntry {
  t: number;
  text: string;
  kind: 'info' | 'money' | 'buy' | 'build' | 'toll' | 'card' | 'turn' | 'trade' | 'danger' | 'system' | 'skill' | 'item' | 'pet';
  player?: string;
}

export interface ChatEntry {
  t: number;
  player: string;
  name: string;
  text: string;
  quick?: boolean;
}

export interface GameSettings {
  maxRounds: number; // 0 = 무제한 (파산 1인 남을 때까지)
  turnTimeoutSec: number;
  /** 정식 규칙: 1라운드(전반전)는 땅만 사고, 건물·세금·특수증서 통행료는 2라운드(후반전)부터 */
  halves: boolean;
  /** 스페셜 모드: 말마다 자동 발동 스킬이 있다 */
  special: boolean;
}

export interface GameState {
  id: string;
  version: number;
  status: 'playing' | 'finished';
  mode: 'bot' | 'party' | 'quick';
  partyName?: string;
  settings: GameSettings;
  players: PlayerState[];
  current: number;
  round: number;
  turnCounter: number;
  phase: Phase;
  pending: Pending;
  props: Record<string, Ownership>;
  fund: number;
  dice: [number, number] | null;
  deck: number[];
  deckPos: number;
  log: LogEntry[];
  chat: ChatEntry[];
  trades: Trade[];
  createdAt: number;
  startedAt: number;
  finishedAt?: number;
  turnStartedAt: number;
  winnerId?: string | null;
  ranking?: string[];
  bankruptOrder: string[];
  lastCard?: number | null;
  /** 보관 중이라 덱에서 빠져 있는 카드 id */
  heldCards: Record<string, number[]>;
  loanRequest: LoanRequest | null;
  /** 게임 종료 보상 (서버가 계산) */
  rewards?: Record<string, { rank: number; coins: number; playCoins: number; rankCoins: number; trophies: number }>;
}

export type GameAction =
  | { type: 'ROLL' }
  | { type: 'USE_ESCAPE' }
  | { type: 'BUY' }
  | { type: 'PASS' }
  | { type: 'BUILD'; tile: number; kind: 'villa' | 'building' | 'hotel' }
  | { type: 'GIVE_DEED'; tile: number }
  | { type: 'SELL_CARD'; card: 'waiver' | 'escape' }
  | { type: 'REQUEST_LOAN'; amount: number }
  | { type: 'RESPOND_LOAN'; accept: boolean }
  | { type: 'REPAY_LOAN'; amount: number }
  | { type: 'USE_WAIVER' }
  | { type: 'SPACE_TRAVEL'; target: number }
  | { type: 'SELL'; tile: number; part: 'all' | 'villa' | 'building' | 'hotel' }
  | { type: 'PAY_DEBT'; auto?: boolean }
  | { type: 'BANKRUPT' }
  | ({ type: 'PROPOSE_TRADE'; to: string } & TradeTerms)
  | ({ type: 'COUNTER_TRADE'; tradeId: string } & TradeTerms)
  | { type: 'RESPOND_TRADE'; tradeId: string; accept: boolean }
  | { type: 'CANCEL_TRADE'; tradeId: string }
  | { type: 'USE_ITEM'; index: number; target?: string; tile?: number; dice?: [number, number] }
  | { type: 'DISCARD_ITEM'; index: number };

export type GameEvent =
  | { type: 'dice'; player: string; dice: [number, number]; double: boolean }
  | { type: 'move'; player: string; path: number[]; mode: 'walk' | 'jump' | 'fly' | 'back' }
  | { type: 'money'; player: string; delta: number; reason: string; big?: boolean }
  | { type: 'salary'; player: string; amount: number }
  | { type: 'buy'; player: string; tile: number; price: number }
  | { type: 'build'; player: string; tile: number; kind: 'villa' | 'building' | 'hotel'; cost: number }
  | { type: 'toll'; from: string; to: string | null; tile: number; amount: number; big: boolean }
  | { type: 'card'; player: string; card: number }
  | { type: 'island'; player: string; escaped?: boolean }
  | { type: 'space'; player: string; target: number }
  | { type: 'sell'; player: string; tile: number; amount: number }
  | { type: 'deed'; from: string; to: string; tile: number }
  | { type: 'skill'; player: string; name: string; text: string; delta?: number }
  | { type: 'loan'; player: string; amount: number; status: 'requested' | 'approved' | 'rejected' | 'repaid' | 'forced' }
  | { type: 'trade'; trade: Trade }
  | { type: 'bankrupt'; player: string }
  | { type: 'turn'; player: string; round: number }
  | { type: 'fund'; player: string; amount: number; receive: boolean }
  | { type: 'gameover'; winner: string | null; ranking: string[] }
  | { type: 'waiver'; player: string; tile: number }
  | { type: 'item'; player: string; item: ItemId; action: 'gain' | 'use' | 'lost' | 'blocked' | 'stolen'; target?: string; text: string }
  | { type: 'freeze'; player: string; skipped?: boolean }
  | { type: 'pet'; player: string; pet: string; text: string; delta?: number };

export interface ServerGameMessage {
  state: GameState;
  events: GameEvent[];
}
