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

/** 상점에서만 파는 말: 등급마다 5종. 비쌀수록 능력도 세지만 불이익도 크다 */
export const SHOP_PIECES: Record<string, { grade: Grade; price: number }> = {
  skateboard: { grade: 'rare', price: 500 },
  snowman: { grade: 'rare', price: 500 },
  scooter: { grade: 'rare', price: 550 },
  sailboat: { grade: 'rare', price: 550 },
  drum: { grade: 'rare', price: 600 },
  samurai: { grade: 'epic', price: 1200 },
  golem: { grade: 'epic', price: 1200 },
  racecar: { grade: 'epic', price: 1300 },
  pharaoh: { grade: 'epic', price: 1300 },
  firework: { grade: 'epic', price: 1400 },
  goldcarriage: { grade: 'mythic', price: 2500 },
  crystalball: { grade: 'mythic', price: 2600 },
  pirateking: { grade: 'mythic', price: 2700 },
  airship: { grade: 'mythic', price: 2700 },
  hammer: { grade: 'mythic', price: 2800 },
  timemachine: { grade: 'legendary', price: 5000 },
  phantomship: { grade: 'legendary', price: 5200 },
  legendsword: { grade: 'legendary', price: 5500 },
  sunchariot: { grade: 'legendary', price: 5500 },
  crystalcastle: { grade: 'legendary', price: 5800 },
  galaxyship: { grade: 'transcendent', price: 10000 },
  blackhole: { grade: 'transcendent', price: 10500 },
  infinitycube: { grade: 'transcendent', price: 11000 },
  worldtree: { grade: 'transcendent', price: 11500 },
  throne: { grade: 'transcendent', price: 12000 },
};

export function pieceGrade(id: string): Grade {
  return SHOP_PIECES[id]?.grade ?? 'common';
}
export function isShopPiece(id: string) {
  return id in SHOP_PIECES;
}

// ------------------------------------------------------------
// 펫: 동물은 모두 펫. 장착하면 일반·스페셜 모드 모두에서 작동. 기본 제공 없음.
// 비쌀수록 이득이 크지만, 불이익 조건이 걸렸을 때 손해도 크다.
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
  | { kind: 'lapCash'; every: number; amount: number } // N바퀴마다
  | { kind: 'keyCash'; amount: number } // 황금열쇠 칸에 멈추면
  // 불이익
  | { kind: 'islandFine'; amount: number } // 무인도에 가면 벌금
  | { kind: 'islandExtra'; turns: number } // 무인도에 더 오래
  | { kind: 'tollUp'; pct: number } // 내는 통행료 증가
  | { kind: 'cardUp'; pct: number } // 돈 내는 황금열쇠 증가
  | { kind: 'fundUp'; pct: number } // 기금 납부 증가
  | { kind: 'salaryCut'; amount: number } // 월급 감소
  | { kind: 'keyFine'; amount: number }; // 황금열쇠 칸에 멈추면 벌금

export interface PetDef {
  id: string;
  name: string;
  emoji: string;
  grade: Grade;
  price: number;
  ability: string;
  desc: string;
  /** 불이익 설명 */
  cons: string;
  effects: PetEffect[];
}

const pet = (id: string, name: string, emoji: string, grade: Grade, price: number, ability: string, desc: string, cons: string, effects: PetEffect[]): PetDef => ({ id, name, emoji, grade, price, ability, desc, cons, effects });

export const PETS: PetDef[] = [
  // 일반 (300)
  pet('chick', '병아리', '🐥', 'common', 300, '삐약 응원', '월급을 받을 때 2만원을 더 받아요.', '황금열쇠 칸에 멈추면 1만원.', [{ kind: 'salaryPlus', amount: 20 }, { kind: 'keyFine', amount: 10 }]),
  pet('frog', '개구리', '🐸', 'common', 300, '개굴 저금통', '10만원을 더 가지고 시작해요.', '무인도에 가면 2만원.', [{ kind: 'startCash', amount: 100 }, { kind: 'islandFine', amount: 20 }]),
  pet('duck', '오리', '🦆', 'common', 320, '꽥꽥 행운', '더블이 나올 때마다 2만원.', '사회복지기금을 20% 더 내요.', [{ kind: 'doubleCash', amount: 20 }, { kind: 'fundUp', pct: 20 }]),
  pet('hamster', '햄스터', '🐹', 'common', 320, '볼주머니', '꼴찌일 때 차례마다 3만원.', '내는 통행료 +3%.', [{ kind: 'comebackCash', amount: 30 }, { kind: 'tollUp', pct: 3 }]),
  pet('penguin', '펭귄', '🐧', 'common', 350, '얼음 미끄럼', '무인도에서 주사위 한쪽만 6이어도 탈출해요.', '월급 1만원 감소.', [{ kind: 'islandLuck' }, { kind: 'salaryCut', amount: 10 }]),
  // 희귀 (800)
  pet('cat', '고양이', '🐱', 'rare', 800, '살금살금', '내는 통행료 -8%.', '돈 내는 황금열쇠를 25% 더 내요.', [{ kind: 'tollCut', pct: 8 }, { kind: 'cardUp', pct: 25 }]),
  pet('dog', '강아지', '🐶', 'rare', 800, '멍멍 경비', '받는 통행료 +8% (은행 지급).', '무인도에 가면 5만원.', [{ kind: 'tollBonus', pct: 8 }, { kind: 'islandFine', amount: 50 }]),
  pet('rabbit', '토끼', '🐰', 'rare', 850, '깡충 뛰기', '더블이면 4만원, 월급 +2만원.', '무인도에 1턴 더 갇혀요.', [{ kind: 'doubleCash', amount: 40 }, { kind: 'salaryPlus', amount: 20 }, { kind: 'islandExtra', turns: 1 }]),
  pet('bee', '꿀벌', '🐝', 'rare', 850, '꿀 모으기', '출발지를 지날 때마다 3만원.', '내는 통행료 +5%.', [{ kind: 'lapCash', every: 1, amount: 30 }, { kind: 'tollUp', pct: 5 }]),
  pet('parrot', '앵무새', '🦜', 'rare', 900, '따라쟁이', '황금열쇠 칸에 멈추면 4만원.', '사회복지기금을 50% 더 내요.', [{ kind: 'keyCash', amount: 40 }, { kind: 'fundUp', pct: 50 }]),
  // 에픽 (2000)
  pet('fox', '여우', '🦊', 'epic', 2000, '꼬리 행운', '돈 내는 황금열쇠 70% 할인, 내는 통행료 -8%.', '무인도에 가면 10만원.', [{ kind: 'cardCut', pct: 70 }, { kind: 'tollCut', pct: 8 }, { kind: 'islandFine', amount: 100 }]),
  pet('panda', '판다', '🐼', 'epic', 2000, '대나무 비상금', '15만원 더 가지고 시작, 꼴찌일 때 차례마다 6만원.', '월급 4만원 감소.', [{ kind: 'startCash', amount: 150 }, { kind: 'comebackCash', amount: 60 }, { kind: 'salaryCut', amount: 40 }]),
  pet('giraffe', '기린', '🦒', 'epic', 2100, '높은 안목', '받는 통행료 +12%, 월급 +3만원.', '내는 통행료 +8%.', [{ kind: 'tollBonus', pct: 12 }, { kind: 'salaryPlus', amount: 30 }, { kind: 'tollUp', pct: 8 }]),
  pet('turtle', '거북이', '🐢', 'epic', 2100, '단단한 등껍질', '내는 통행료 -15%.', '무인도에 1턴 더 갇히고, 월급 3만원 감소.', [{ kind: 'tollCut', pct: 15 }, { kind: 'islandExtra', turns: 1 }, { kind: 'salaryCut', amount: 30 }]),
  pet('hedgehog', '고슴도치', '🦔', 'epic', 2200, '가시 방어', '내는 통행료 -10%, 사회복지기금 면제.', '돈 내는 황금열쇠를 50% 더 내요.', [{ kind: 'tollCut', pct: 10 }, { kind: 'fundCut', pct: 100 }, { kind: 'cardUp', pct: 50 }]),
  // 신화 (4500)
  pet('dino', '공룡', '🦖', 'mythic', 4500, '쥐라기 포효', '받는 통행료 +18%, 더블이면 4만원.', '무인도에 가면 20만원.', [{ kind: 'tollBonus', pct: 18 }, { kind: 'doubleCash', amount: 40 }, { kind: 'islandFine', amount: 200 }]),
  pet('unicorn', '유니콘', '🦄', 'mythic', 4600, '무지개 탈출', '무인도 6 탈출, 월급 +5만원, 황금열쇠 칸에서 5만원.', '내는 통행료 +12%.', [{ kind: 'islandLuck' }, { kind: 'salaryPlus', amount: 50 }, { kind: 'keyCash', amount: 50 }, { kind: 'tollUp', pct: 12 }]),
  pet('whale', '고래', '🐳', 'mythic', 4700, '심해 보물', '출발지마다 6만원, 20만원 더 가지고 시작.', '무인도에 1턴 더, 갈 때마다 10만원.', [{ kind: 'lapCash', every: 1, amount: 60 }, { kind: 'startCash', amount: 200 }, { kind: 'islandExtra', turns: 1 }, { kind: 'islandFine', amount: 100 }]),
  pet('koala', '코알라', '🐨', 'mythic', 4800, '느긋한 낮잠', '내는 통행료 -20%, 꼴찌일 때 차례마다 5만원.', '월급 8만원 감소.', [{ kind: 'tollCut', pct: 20 }, { kind: 'comebackCash', amount: 50 }, { kind: 'salaryCut', amount: 80 }]),
  pet('shark', '상어', '🦈', 'mythic', 5000, '피 냄새', '받는 통행료 +20%, 돈 내는 황금열쇠 50% 할인.', '내는 통행료 +15%.', [{ kind: 'tollBonus', pct: 20 }, { kind: 'cardCut', pct: 50 }, { kind: 'tollUp', pct: 15 }]),
  // 전설 (9000)
  pet('dragon', '아기 드래곤', '🐉', 'legendary', 9000, '불씨 보물', '받는 통행료 +28%, 월급 +6만원.', '무인도에 가면 35만원.', [{ kind: 'tollBonus', pct: 28 }, { kind: 'salaryPlus', amount: 60 }, { kind: 'islandFine', amount: 350 }]),
  pet('kimbapsaur', '김바보 다이노사우로', '🍙', 'legendary', 9200, '한 줄 더!', '더블이면 10만원, 출발지마다 5만원.', '내는 통행료 +20%.', [{ kind: 'doubleCash', amount: 100 }, { kind: 'lapCash', every: 1, amount: 50 }, { kind: 'tollUp', pct: 20 }]),
  pet('fanowl', '부엉부엉 바람바람', '🦉', 'legendary', 9400, '태풍 날개', '내는 통행료 -25%, 무인도 6 탈출, 기금 면제.', '돈 내는 황금열쇠 2배, 무인도에 1턴 더.', [{ kind: 'tollCut', pct: 25 }, { kind: 'islandLuck' }, { kind: 'fundCut', pct: 100 }, { kind: 'cardUp', pct: 100 }, { kind: 'islandExtra', turns: 1 }]),
  pet('bungeoppang', '냥냥 붕어빵치노', '🐟', 'legendary', 9600, '팥 가득', '40만원 더 가지고 시작, 꼴찌일 때 차례마다 8만원.', '월급 10만원 감소.', [{ kind: 'startCash', amount: 400 }, { kind: 'comebackCash', amount: 80 }, { kind: 'salaryCut', amount: 100 }]),
  pet('ramenoctopus', '후루룩 문어니', '🐙', 'legendary', 9800, '여덟 다리', '황금열쇠 칸에서 12만원, 돈 내는 황금열쇠 면제.', '무인도에 가면 30만원.', [{ kind: 'keyCash', amount: 120 }, { kind: 'cardCut', pct: 100 }, { kind: 'islandFine', amount: 300 }]),
  // 초월 (20000)
  pet('phoenix', '불사조', '🔥', 'transcendent', 20000, '불꽃 가호', '내는 통행료 -35%, 월급 +10만원, 무인도 6 탈출.', '무인도에 가면 불타서 80만원, 1턴 더 갇혀요.', [{ kind: 'tollCut', pct: 35 }, { kind: 'salaryPlus', amount: 100 }, { kind: 'islandLuck' }, { kind: 'islandFine', amount: 800 }, { kind: 'islandExtra', turns: 1 }]),
  pet('kraken', '크라켄', '🦑', 'transcendent', 20000, '심연의 촉수', '받는 통행료 +40%, 더블이면 10만원.', '내는 통행료 +30%.', [{ kind: 'tollBonus', pct: 40 }, { kind: 'doubleCash', amount: 100 }, { kind: 'tollUp', pct: 30 }]),
  pet('thunderbird', '썬더버드', '⚡', 'transcendent', 20500, '번개 충전', '출발지마다 15만원, 더블이면 8만원.', '무인도에 가면 100만원.', [{ kind: 'lapCash', every: 1, amount: 150 }, { kind: 'doubleCash', amount: 80 }, { kind: 'islandFine', amount: 1000 }]),
  pet('dragonking', '용왕', '🐲', 'transcendent', 21000, '용궁의 위엄', '받는 통행료 +35%, 내는 통행료 -25%, 30만원 더 가지고 시작.', '월급을 받지 못하고, 황금열쇠 칸에서 15만원.', [{ kind: 'tollBonus', pct: 35 }, { kind: 'tollCut', pct: 25 }, { kind: 'startCash', amount: 300 }, { kind: 'salaryCut', amount: 200 }, { kind: 'keyFine', amount: 150 }]),
  pet('starwhale', '별고래', '🌌', 'transcendent', 22000, '은하의 축복', '60만원 더 가지고 시작, 월급 +10만원, 꼴찌일 때 차례마다 10만원.', '내는 통행료 +40%.', [{ kind: 'startCash', amount: 600 }, { kind: 'salaryPlus', amount: 100 }, { kind: 'comebackCash', amount: 100 }, { kind: 'tollUp', pct: 40 }]),
];

export function petById(id: string | null | undefined) {
  return id ? PETS.find((p) => p.id === id) ?? null : null;
}

/** 예전 펫·동물 말 → 새 펫 (이미 산 사람은 그대로 가지도록) */
export const LEGACY_PET: Record<string, string> = {
  puppy: 'dog',
  kitten: 'cat',
  babyfox: 'fox',
  owl: 'fanowl',
  babyunicorn: 'unicorn',
  tortoise: 'turtle',
  babydragon: 'dragon',
};
/** 예전에 상점에서 산 동물 말 → 같은 펫으로 옮김 */
export const ANIMAL_PIECE_TO_PET = ['hamster', 'bee', 'shark', 'kraken', 'thunderbird', 'dragonking', 'starwhale'];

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
