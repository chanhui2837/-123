// 스페셜 모드 전용 아이템 카드: 땅을 살 때마다 한 장씩 받고, 내 차례(주사위 굴리기 전)에 원할 때 쓴다.

export type ItemId =
  | 'dice'
  | 'island'
  | 'freeze'
  | 'shield'
  | 'teleport'
  | 'demolish'
  | 'takeover'
  | 'swap'
  | 'extraRoll'
  | 'freeBuild'
  | 'thief'
  | 'tollBoost'
  | 'coupon';

/** 쓸 때 무엇을 골라야 하는지 */
export type ItemTarget = 'none' | 'player' | 'enemyBuilt' | 'enemyTile' | 'ownCity' | 'anyTile' | 'dice';

export interface ItemDef {
  id: ItemId;
  name: string;
  emoji: string;
  desc: string;
  target: ItemTarget;
  /** 상대를 공격하는 아이템 (방어 스킬로 막힘) */
  attack?: boolean;
  /** 후반전(건물을 지을 수 있을 때)에만 */
  lateOnly?: boolean;
  /** 뽑힐 확률 가중치 */
  weight: number;
  color: string;
}

export const ITEM_SLOTS = 3;

export const ITEMS: Record<ItemId, ItemDef> = {
  dice: { id: 'dice', name: '조작 주사위', emoji: '🎯', desc: '다음에 굴릴 주사위 두 개의 눈을 직접 정해요. (무인도에서 더블을 골라 탈출할 수도 있어요)', target: 'dice', weight: 10, color: '#6366f1' },
  island: { id: 'island', name: '무인도 티켓', emoji: '🏝️', desc: '상대 한 명을 바로 무인도로 보내요.', target: 'player', attack: true, weight: 6, color: '#0ea5e9' },
  freeze: { id: 'freeze', name: '얼음', emoji: '❄️', desc: '상대 한 명을 얼려서 다음 차례를 한 번 쉬게 해요.', target: 'player', attack: true, weight: 7, color: '#38bdf8' },
  shield: { id: 'shield', name: '방패', emoji: '🛡️', desc: '켜 두면 다음에 내야 할 통행료 한 번을 막아요.', target: 'none', weight: 10, color: '#22c55e' },
  teleport: { id: 'teleport', name: '순간이동', emoji: '🌀', desc: '주사위 대신 원하는 칸으로 바로 이동해요. (출발지를 지나면 월급도 받아요)', target: 'anyTile', weight: 7, color: '#a855f7' },
  demolish: { id: 'demolish', name: '철거', emoji: '💥', desc: '상대 땅의 건물을 한 단계 낮춰요. (호텔→빌딩→별장 2채→별장 1채→없음)', target: 'enemyBuilt', attack: true, lateOnly: true, weight: 5, color: '#ef4444' },
  takeover: { id: 'takeover', name: '강제 인수', emoji: '📜', desc: '상대 땅 하나를 땅값+건물값을 주인에게 주고 강제로 사요.', target: 'enemyTile', attack: true, weight: 4, color: '#f59e0b' },
  swap: { id: 'swap', name: '자리 바꾸기', emoji: '🔄', desc: '상대 한 명과 말의 위치를 바꿔요. (바뀐 칸의 효과는 없어요)', target: 'player', attack: true, weight: 6, color: '#14b8a6' },
  extraRoll: { id: 'extraRoll', name: '한 번 더', emoji: '⏩', desc: '이번 차례가 끝나면 주사위를 한 번 더 굴려요.', target: 'none', weight: 8, color: '#f97316' },
  freeBuild: { id: 'freeBuild', name: '무료 건설', emoji: '🏗️', desc: '내 도시 하나의 건물을 공짜로 한 단계 올려요.', target: 'ownCity', lateOnly: true, weight: 7, color: '#84cc16' },
  thief: { id: 'thief', name: '도둑', emoji: '🦹', desc: '상대 한 명의 아이템 카드 한 장을 무작위로 훔쳐요.', target: 'player', attack: true, weight: 6, color: '#64748b' },
  tollBoost: { id: 'tollBoost', name: '통행료 2배', emoji: '💹', desc: '내 다음 차례가 올 때까지 내 땅의 통행료가 2배가 돼요.', target: 'none', weight: 6, color: '#eab308' },
  coupon: { id: 'coupon', name: '반값 쿠폰', emoji: '🎟️', desc: '켜 두면 다음에 사는 땅을 반값에 사요.', target: 'none', weight: 8, color: '#ec4899' },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export function isItemId(x: unknown): x is ItemId {
  return typeof x === 'string' && x in ITEMS;
}

/** 가중치 무작위 뽑기 */
export function drawItemId(rng: (n: number) => number): ItemId {
  const total = ITEM_IDS.reduce((s, id) => s + ITEMS[id].weight, 0);
  let r = rng(total);
  for (const id of ITEM_IDS) {
    r -= ITEMS[id].weight;
    if (r < 0) return id;
  }
  return 'shield';
}
