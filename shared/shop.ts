// 코인·상점·등급·펫·트로피 (금액 단위: 천원, 코인은 그냥 개수)
import type { GameState, PieceRef } from './types.js';

export type Grade = 'common' | 'rare' | 'epic' | 'mythic' | 'legendary' | 'transcendent';

export const GRADES: Record<Grade, { name: string; color: string; order: number }> = {
  common: { name: '일반', color: '#94a3b8', order: 0 },
  rare: { name: '희귀', color: '#3b82f6', order: 1 },
  epic: { name: '에픽', color: '#a855f7', order: 2 },
  mythic: { name: '신화', color: '#ef4444', order: 3 },
  legendary: { name: '전설', color: '#f59e0b', order: 4 },
  transcendent: { name: '초월', color: '#22d3ee', order: 5 },
};
export const GRADE_ORDER: Grade[] = ['common', 'rare', 'epic', 'mythic', 'legendary', 'transcendent'];

/** 상점에서만 파는 말 (등급이 높을수록 비싸고, 능력이 조금씩 더 좋거나 여러 개) */
export const SHOP_PIECES: Record<string, { grade: Grade; price: number }> = {
  skateboard: { grade: 'rare', price: 400 },
  hamster: { grade: 'rare', price: 400 },
  bee: { grade: 'rare', price: 450 },
  snowman: { grade: 'rare', price: 450 },
  shark: { grade: 'epic', price: 1000 },
  samurai: { grade: 'epic', price: 1100 },
  golem: { grade: 'epic', price: 1100 },
  kraken: { grade: 'mythic', price: 2200 },
  thunderbird: { grade: 'mythic', price: 2400 },
  goldcarriage: { grade: 'mythic', price: 2400 },
  dragonking: { grade: 'legendary', price: 4200 },
  starwhale: { grade: 'transcendent', price: 8000 },
};

export function pieceGrade(id: string): Grade {
  return SHOP_PIECES[id]?.grade ?? 'common';
}
export function isShopPiece(id: string) {
  return id in SHOP_PIECES;
}

// ------------------------------------------------------------
// 펫: 장착하면 일반·스페셜 모드 모두에서 작은 이득. 기본 제공 없음.
// ------------------------------------------------------------
export type PetEffect =
  | { kind: 'startCash'; amount: number } // 시작 자금 추가
  | { kind: 'salaryPlus'; amount: number } // 월급 추가
  | { kind: 'tollCut'; pct: number } // 내는 통행료 할인
  | { kind: 'tollBonus'; pct: number } // 받는 통행료 추가 (은행 지급)
  | { kind: 'doubleCash'; amount: number } // 더블마다
  | { kind: 'fundCut'; pct: number } // 사회복지기금 납부 할인
  | { kind: 'cardCut'; pct: number } // 돈 내는 황금열쇠 할인
  | { kind: 'islandLuck' } // 무인도에서 주사위 한쪽이 6이어도 탈출
  | { kind: 'comebackCash'; amount: number } // 꼴찌일 때 차례마다
  | { kind: 'lapCash'; every: number; amount: number }; // N바퀴마다

export interface PetDef {
  id: string;
  name: string;
  emoji: string;
  grade: Grade;
  price: number;
  ability: string;
  desc: string;
  effects: PetEffect[];
}

const pet = (id: string, name: string, emoji: string, grade: Grade, price: number, ability: string, desc: string, effects: PetEffect[]): PetDef => ({ id, name, emoji, grade, price, ability, desc, effects });

export const PETS: PetDef[] = [
  pet('chick', '병아리', '🐥', 'common', 250, '삐약 응원', '월급을 받을 때 2만원을 더 받아요.', [{ kind: 'salaryPlus', amount: 20 }]),
  pet('frog', '개구리', '🐸', 'common', 250, '개굴 저금통', '게임을 시작할 때 10만원을 더 가지고 시작해요.', [{ kind: 'startCash', amount: 100 }]),
  pet('puppy', '강아지', '🐶', 'rare', 600, '멍멍 경비', '내는 통행료가 5% 줄어요.', [{ kind: 'tollCut', pct: 5 }]),
  pet('kitten', '아기 고양이', '🐱', 'rare', 600, '골골송', '사회복지기금을 절반만 내요.', [{ kind: 'fundCut', pct: 50 }]),
  pet('parrot', '앵무새', '🦜', 'rare', 650, '따라쟁이', '더블이 나올 때마다 2만원을 받아요.', [{ kind: 'doubleCash', amount: 20 }]),
  pet('babyfox', '아기 여우', '🦊', 'epic', 1400, '꼬리 행운', '돈을 내는 황금열쇠(벌금·병원비·세금 등)를 절반만 내요.', [{ kind: 'cardCut', pct: 50 }]),
  pet('owl', '부엉이', '🦉', 'epic', 1500, '밤의 지혜', '받는 통행료가 6% 늘어요. (은행 지급)', [{ kind: 'tollBonus', pct: 6 }]),
  pet('babyunicorn', '아기 유니콘', '🦄', 'mythic', 2800, '무지개 탈출', '무인도에서 주사위 한쪽만 6이어도 탈출하고, 월급을 2만원 더 받아요.', [{ kind: 'islandLuck' }, { kind: 'salaryPlus', amount: 20 }]),
  pet('tortoise', '아기 거북', '🐢', 'mythic', 2800, '만년 장수', '내는 통행료가 6% 줄고, 꼴찌일 때 차례마다 3만원을 받아요.', [{ kind: 'tollCut', pct: 6 }, { kind: 'comebackCash', amount: 30 }]),
  pet('babydragon', '아기 용', '🐲', 'legendary', 5500, '불씨 보물', '받는 통행료가 8% 늘고, 월급을 3만원 더 받아요.', [{ kind: 'tollBonus', pct: 8 }, { kind: 'salaryPlus', amount: 30 }]),
  pet('phoenix', '불사조', '🔥', 'transcendent', 11000, '불꽃 가호', '시작 자금 +10만원, 내는 통행료 8% 할인, 2바퀴마다 10만원을 받아요.', [{ kind: 'startCash', amount: 100 }, { kind: 'tollCut', pct: 8 }, { kind: 'lapCash', every: 2, amount: 100 }]),
];

export function petById(id: string | null | undefined) {
  return id ? PETS.find((p) => p.id === id) ?? null : null;
}

// ------------------------------------------------------------
// 보상: 트로피와 코인
// ------------------------------------------------------------
/** 인원수별 순위 트로피 (1등부터) */
export const TROPHY_TABLE: Record<number, number[]> = {
  2: [10, -3],
  3: [10, 0, -5],
  4: [12, 4, -2, -6],
};
/** 인원수별 순위 코인 (1등부터) */
export const RANK_COINS: Record<number, number[]> = {
  2: [60, 20],
  3: [80, 40, 20],
  4: [100, 60, 35, 20],
};
/** 게임 중 버는 코인 */
export const PLAY_COINS = { salary: 3, buy: 2, build: 2, tollIn: 1, item: 1, cap: 120 };
export const BOT_GAME_COIN_RATE = 0.7;
export const WELCOME_COINS = 100;

export interface Reward {
  rank: number;
  coins: number;
  playCoins: number;
  rankCoins: number;
  trophies: number;
}

/** 게임이 끝났을 때 사람 플레이어별 보상 (봇 게임은 트로피 절반·코인 70%) */
export function computeRewards(st: GameState): Record<string, Reward> {
  const out: Record<string, Reward> = {};
  const ranking = st.ranking ?? [];
  const n = st.players.length;
  const bot = st.players.some((p) => p.isBot);
  for (const p of st.players) {
    if (p.isBot || !p.userId) continue;
    const rank = ranking.indexOf(p.id) + 1 || n;
    const playCoins = Math.min(PLAY_COINS.cap, p.coins ?? 0);
    const rankCoins = RANK_COINS[n]?.[rank - 1] ?? 0;
    let coins = playCoins + rankCoins;
    let trophies = TROPHY_TABLE[n]?.[rank - 1] ?? 0;
    if (bot) {
      coins = Math.round(coins * BOT_GAME_COIN_RATE);
      trophies = Math.trunc(trophies / 2);
    }
    out[p.id] = { rank, coins, playCoins, rankCoins, trophies };
  }
  return out;
}

export const TIERS = [
  { min: 0, name: '브론즈', emoji: '🥉', color: '#b45309' },
  { min: 100, name: '실버', emoji: '🥈', color: '#94a3b8' },
  { min: 300, name: '골드', emoji: '🥇', color: '#f59e0b' },
  { min: 600, name: '플래티넘', emoji: '💠', color: '#2dd4bf' },
  { min: 1000, name: '다이아', emoji: '💎', color: '#38bdf8' },
  { min: 1500, name: '마스터', emoji: '👑', color: '#e879f9' },
];
export function tierOf(trophies: number) {
  let t = TIERS[0];
  for (const x of TIERS) if (trophies >= x.min) t = x;
  return t;
}

/** 이 말을 쓸 수 있는지 (기본 말·직접 그린 말은 무료, 상점 말은 구매해야) */
export function canUsePiece(ref: PieceRef | { kind: 'preset'; id: string }, owned: string[]) {
  if (ref.kind !== 'preset') return true;
  return !isShopPiece(ref.id) || owned.includes(ref.id);
}
