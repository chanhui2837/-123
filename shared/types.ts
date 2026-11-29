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
  | { kind: 'build'; tile: number }
  | { kind: 'waiver'; tile: number; amount: number; to: string }
  | { kind: 'debt'; amount: number; to: string | 'bank' | 'fund'; reason: string }
  | { kind: 'space' }
  | null;

export type Phase = 'roll' | 'buy' | 'build' | 'waiver' | 'debt' | 'space' | 'gameover';

export interface TradeTerms {
  offerCash: number;
  offerTiles: number[];
  requestCash: number;
  requestTiles: number[];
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
  kind: 'info' | 'money' | 'buy' | 'build' | 'toll' | 'card' | 'turn' | 'trade' | 'danger' | 'system';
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
}

export type GameAction =
  | { type: 'ROLL' }
  | { type: 'USE_ESCAPE' }
  | { type: 'BUY' }
  | { type: 'PASS' }
  | { type: 'BUILD'; villas: number; building: boolean; hotel: boolean }
  | { type: 'USE_WAIVER' }
  | { type: 'SPACE_TRAVEL'; target: number }
  | { type: 'SELL'; tile: number; part: 'all' | 'villa' | 'building' | 'hotel' }
  | { type: 'PAY_DEBT' }
  | { type: 'BANKRUPT' }
  | ({ type: 'PROPOSE_TRADE'; to: string } & TradeTerms)
  | ({ type: 'COUNTER_TRADE'; tradeId: string } & TradeTerms)
  | { type: 'RESPOND_TRADE'; tradeId: string; accept: boolean }
  | { type: 'CANCEL_TRADE'; tradeId: string };

export type GameEvent =
  | { type: 'dice'; player: string; dice: [number, number]; double: boolean }
  | { type: 'move'; player: string; path: number[]; mode: 'walk' | 'jump' | 'fly' | 'back' }
  | { type: 'money'; player: string; delta: number; reason: string; big?: boolean }
  | { type: 'salary'; player: string; amount: number }
  | { type: 'buy'; player: string; tile: number; price: number }
  | { type: 'build'; player: string; tile: number; villas: number; building: boolean; hotel: boolean; cost: number }
  | { type: 'toll'; from: string; to: string | null; tile: number; amount: number; big: boolean }
  | { type: 'card'; player: string; card: number }
  | { type: 'island'; player: string; escaped?: boolean }
  | { type: 'space'; player: string; target: number }
  | { type: 'sell'; player: string; tile: number; amount: number }
  | { type: 'trade'; trade: Trade }
  | { type: 'bankrupt'; player: string }
  | { type: 'turn'; player: string; round: number }
  | { type: 'fund'; player: string; amount: number; receive: boolean }
  | { type: 'gameover'; winner: string | null; ranking: string[] }
  | { type: 'waiver'; player: string; tile: number };

export interface ServerGameMessage {
  state: GameState;
  events: GameEvent[];
}
