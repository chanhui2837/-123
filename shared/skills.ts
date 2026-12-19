// 스페셜 모드 전용: 말마다 하나씩 있는 자동 발동 스킬 (금액 단위: 천원)
// 스킬은 직접 누르는 게 아니라, 조건이 맞을 때마다 서버가 자동으로 발동시킨다.
import type { ItemId } from './items.js';

/** 상대에게 거는 효과 */
export type Punish = 'island' | 'freeze' | 'demolish';

export type SkillEffect =
  // --- 돈 ---
  | { kind: 'doubleBonus'; amount: number } // 더블이 나올 때마다
  | { kind: 'sumBonus'; sums: number[]; amount: number } // 주사위 합이 특정 값일 때
  | { kind: 'salaryBonus'; amount: number } // 월급 받을 때 추가
  | { kind: 'lapJackpot'; every: number; amount: number } // N바퀴째마다
  | { kind: 'tollBonus'; pct: number; group?: number; specialOnly?: boolean } // 받는 통행료 추가(은행이 지급)
  | { kind: 'spaceFree'; amount: number } // 우주여행 탑승료 면제 + 보너스
  | { kind: 'birthdayBoost'; mult: number } // 생일 축하 카드 배수
  | { kind: 'comeback'; amount: number } // 꼴찌일 때 차례 시작마다
  | { kind: 'tollDodge'; chance: number } // 확률로 통행료 면제
  // --- 공격 ---
  | { kind: 'buyStreak'; every: number; chance: number; action: Punish } // 땅을 N개 살 때마다 확률로 무작위 상대에게
  | { kind: 'tollPunish'; chance: number; action: Punish } // 내 땅에 통행료를 낸 상대에게 확률로
  | { kind: 'payPunish'; chance: number; action: Punish } // 내가 통행료를 낸 땅 주인에게 확률로
  | { kind: 'doublePunish'; action: Punish } // 더블이 나오면 무작위 상대에게
  | { kind: 'takeover'; chance: number } // 상대 땅에 멈추면 확률로 강제 인수
  | { kind: 'passSteal' } // 지나가며 밟은 상대의 아이템 훔치기
  | { kind: 'landSteal' } // 같은 칸에 멈춘 상대의 아이템 훔치기
  // --- 이동 ---
  | { kind: 'stepBonus'; when: 'double' | 'odd'; steps: number } // 조건이 맞으면 몇 칸 더
  | { kind: 'sumExtraRoll'; sums: number[] } // 특정 합이면 한 번 더 굴림
  | { kind: 'tripleSpace' } // 더블 3번이면 무인도 대신 우주정거장
  | { kind: 'islandDodge'; chance: number } // 확률로 무인도에 안 갇힘
  | { kind: 'islandShort'; turns: number } // 무인도에 갇히는 턴 감소
  // --- 건설 ---
  | { kind: 'ownLandUpgrade' } // 내 도시에 멈추면 건물 한 단계 무료
  | { kind: 'lapBuild' } // 출발지를 지날 때 내 도시 하나에 무료 건설
  | { kind: 'buyFreeVilla'; chance: number } // 도시를 사면 확률로 별장 무료
  // --- 방어 ---
  | { kind: 'propertyGuard' } // 반액대매출·철거·강제 인수로부터 땅 보호
  | { kind: 'attackShield' } // 상대의 공격 아이템·스킬을 튕겨냄
  // --- 아이템 ---
  | { kind: 'itemBag'; slots: number; extra: number } // 가방 칸 증가 + 땅 살 때 확률로 한 장 더
  | { kind: 'itemOnDouble' } // 더블이면 아이템
  | { kind: 'itemOnLap'; every: number; item?: ItemId } // N바퀴째마다 아이템
  | { kind: 'itemOnKey' } // 황금열쇠 칸에 멈추면 아이템
  | { kind: 'itemRecycle'; chance: number }; // 아이템을 써도 확률로 남음

export type SkillCategory = '돈' | '공격' | '이동' | '건설' | '방어' | '아이템';

export interface SkillDef {
  name: string;
  desc: string;
  category: SkillCategory;
  effect: SkillEffect;
  /** 상점 말: 효과가 여러 개 */
  extra?: SkillEffect[];
}

const S = (category: SkillCategory, name: string, desc: string, effect: SkillEffect, ...extra: SkillEffect[]): SkillDef => ({ category, name, desc, effect, ...(extra.length ? { extra } : {}) });

export function skillEffects(s: SkillDef | null | undefined): SkillEffect[] {
  return s ? [s.effect, ...(s.extra ?? [])] : [];
}
export function hasEffect(s: SkillDef | null | undefined, kind: SkillEffect['kind']) {
  return skillEffects(s).some((e) => e.kind === kind);
}

export const SKILLS: Record<string, SkillDef> = {
  car: S('돈', '니트로 부스터', '더블이 나올 때마다 은행에서 5만원을 받아요.', { kind: 'doubleBonus', amount: 50 }),
  taxi: S('이동', '지름길', '주사위 합이 홀수면 1칸 더 가요.', { kind: 'stepBonus', when: 'odd', steps: 1 }),
  bus: S('돈', '정기권', '월급을 받을 때마다 5만원을 더 받아요.', { kind: 'salaryBonus', amount: 50 }),
  train: S('이동', '급행 열차', '주사위 합이 6이나 8이면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [6, 8] }),
  tank: S('공격', '포격', '땅을 3개 살 때마다 50% 확률로 무작위 상대 1명을 무인도로 보내요.', { kind: 'buyStreak', every: 3, chance: 50, action: 'island' }),
  bike: S('이동', '페달 질주', '더블이 나오면 2칸 더 가요.', { kind: 'stepBonus', when: 'double', steps: 2 }),
  plane: S('아이템', '마일리지', '출발지를 지날 때마다 아이템 카드를 1장 받아요.', { kind: 'itemOnLap', every: 1 }),
  heli: S('이동', '긴급 이륙', '더블을 3번 연속 굴리면 무인도 대신 우주정거장으로 날아가요.', { kind: 'tripleSpace' }),
  balloon: S('이동', '두둥실', '무인도에 가게 돼도 50% 확률로 바로 떠올라 갇히지 않아요.', { kind: 'islandDodge', chance: 50 }),
  rocket: S('돈', '우주항공국 VIP', '우주여행 탑승료가 면제되고 도착하면 10만원을 받아요.', { kind: 'spaceFree', amount: 100 }),
  ufo: S('공격', '납치 광선', '내 땅에 통행료를 낸 상대를 20% 확률로 무인도로 납치해요.', { kind: 'tollPunish', chance: 20, action: 'island' }),
  ship: S('돈', '항구 관세', '내 특수 증서(제주·부산·서울·탈것) 통행료를 50% 더 받아요.', { kind: 'tollBonus', pct: 50, specialOnly: true }),
  sub: S('이동', '잠항', '무인도에 1턴만 갇혀요.', { kind: 'islandShort', turns: 1 }),
  whale: S('공격', '물보라', '내 땅에 통행료를 낸 상대는 30% 확률로 얼어서 다음 차례를 쉬어요.', { kind: 'tollPunish', chance: 30, action: 'freeze' }),
  robot: S('건설', '자동 건설', '후반전에 출발지를 지날 때마다 내 도시 하나에 건물을 공짜로 한 단계 올려요.', { kind: 'lapBuild' }),
  mecha: S('방어', '방어 프로토콜', '상대의 공격 아이템과 공격 스킬(무인도·얼음·철거·인수·자리 바꾸기·도둑)을 모두 튕겨내요.', { kind: 'attackShield' }),
  cat: S('공격', '살금살금', '주사위로 이동하다 상대 말을 지나치면 그 사람의 아이템 카드를 1장 훔쳐요.', { kind: 'passSteal' }),
  dog: S('건설', '집 지키기', '후반전에 내 도시에 멈추면 건물을 공짜로 한 단계 올려요.', { kind: 'ownLandUpgrade' }),
  penguin: S('아이템', '빙판 미끄럼', '더블이 나올 때마다 아이템 카드를 1장 받아요.', { kind: 'itemOnDouble' }),
  rabbit: S('돈', '럭키 세븐', '주사위 합이 7이면 7만원을 받아요.', { kind: 'sumBonus', sums: [7], amount: 70 }),
  fox: S('공격', '교활한 인수', '상대 땅에 멈추면 30% 확률로 통행료 대신 땅값+건물값을 주고 그 땅을 빼앗아요.', { kind: 'takeover', chance: 30 }),
  dragon: S('돈', '보물 수집', '받는 통행료가 20% 늘어요. (은행이 추가로 지급)', { kind: 'tollBonus', pct: 20 }),
  unicorn: S('아이템', '행운의 뿔', '황금열쇠 칸에 멈출 때마다 아이템 카드도 1장 받아요.', { kind: 'itemOnKey' }),
  ghost: S('돈', '통과', '25% 확률로 통행료를 내지 않아요.', { kind: 'tollDodge', chance: 25 }),
  wizard: S('공격', '저주', '통행료를 낼 때마다 25% 확률로 그 땅 주인을 얼려 다음 차례를 쉬게 해요.', { kind: 'payPunish', chance: 25, action: 'freeze' }),
  knight: S('방어', '성벽', '반액대매출 카드, 철거, 강제 인수로부터 내 땅을 지켜요.', { kind: 'propertyGuard' }),
  king: S('돈', '왕실 세금', '대도시(도쿄·파리·로마·런던·뉴욕) 통행료를 30% 더 받아요.', { kind: 'tollBonus', pct: 30, group: 3 }),
  tophat: S('아이템', '마술 모자', '아이템 카드를 4장까지 가질 수 있고, 땅을 살 때 25% 확률로 아이템을 1장 더 받아요.', { kind: 'itemBag', slots: 4, extra: 25 }),
  dino: S('공격', '쿵쾅 발구르기', '땅을 3개 살 때마다 무작위 상대 땅 하나의 건물을 한 단계 부숴요.', { kind: 'buyStreak', every: 3, chance: 100, action: 'demolish' }),
  duck: S('돈', '꽥꽥 생일파티', '생일 축하 카드를 뽑으면 모두에게서 10배를 받아요.', { kind: 'birthdayBoost', mult: 10 }),
  firetruck: S('이동', '긴급 출동', '주사위 합이 4 이하면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [2, 3, 4] }),
  pirate: S('공격', '약탈', '다른 플레이어와 같은 칸에 멈추면 그 사람들의 아이템 카드를 1장씩 빼앗아요.', { kind: 'landSteal' }),
  astronaut: S('돈', '무중력 훈련', '우주여행 탑승료가 면제되고 도착하면 5만원을 받아요.', { kind: 'spaceFree', amount: 50 }),
  ninja: S('돈', '그림자 이동', '20% 확률로 통행료를 내지 않아요.', { kind: 'tollDodge', chance: 20 }),
  panda: S('돈', '느긋한 대나무', '꼴찌일 때 내 차례가 올 때마다 5만원을 받아요.', { kind: 'comeback', amount: 50 }),
  giraffe: S('건설', '높은 안목', '후반전에 도시를 사면 40% 확률로 별장 1채가 공짜로 지어져요.', { kind: 'buyFreeVilla', chance: 40 }),
  turtle: S('방어', '등껍질 충전', '출발지를 2번 지날 때마다 방패 아이템을 받아요.', { kind: 'itemOnLap', every: 2, item: 'shield' }),
  slime: S('아이템', '분열', '아이템 카드를 쓸 때 30% 확률로 카드가 사라지지 않고 남아요.', { kind: 'itemRecycle', chance: 30 }),
  kimbapsaur: S('돈', '한 줄 더!', '주사위 합이 8이면 김밥 값 8만원을 받아요.', { kind: 'sumBonus', sums: [8], amount: 80 }),
  fanowl: S('공격', '선풍기 태풍', '땅을 2개 살 때마다 40% 확률로 무작위 상대 1명을 얼려요.', { kind: 'buyStreak', every: 2, chance: 40, action: 'freeze' }),
  bungeoppang: S('아이템', '붕어빵 틀', '아이템 카드를 4장까지 가질 수 있고, 땅을 살 때 25% 확률로 아이템을 1장 더 받아요.', { kind: 'itemBag', slots: 4, extra: 25 }),
  ramenoctopus: S('공격', '먹물 발사', '더블이 나오면 무작위 상대 1명을 먹물로 얼려 다음 차례를 쉬게 해요.', { kind: 'doublePunish', action: 'freeze' }),
  // ---- 상점 말 (등급이 높을수록 효과가 조금 더 좋거나 2~3개) ----
  skateboard: S('이동', '킥플립', '주사위 합이 6, 8, 11이면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [6, 8, 11] }),
  hamster: S('아이템', '볼주머니', '아이템 카드를 4장까지 가질 수 있고, 땅을 살 때 40% 확률로 아이템을 1장 더 받아요.', { kind: 'itemBag', slots: 4, extra: 40 }),
  bee: S('공격', '벌침', '내 땅에 통행료를 낸 상대는 40% 확률로 얼어서 다음 차례를 쉬어요.', { kind: 'tollPunish', chance: 40, action: 'freeze' }),
  snowman: S('공격', '눈보라', '땅을 2개 살 때마다 60% 확률로 무작위 상대 1명을 얼려요.', { kind: 'buyStreak', every: 2, chance: 60, action: 'freeze' }),
  shark: S('공격', '피 냄새', '상대 땅에 멈추면 25% 확률로 강제 인수하고, 같은 칸 상대의 아이템을 빼앗아요.', { kind: 'takeover', chance: 25 }, { kind: 'landSteal' }),
  samurai: S('공격', '일섬', '내 땅에 통행료를 낸 상대를 25% 확률로 무인도로 보내고, 내가 통행료를 내면 15% 확률로 땅 주인을 얼려요.', { kind: 'tollPunish', chance: 25, action: 'island' }, { kind: 'payPunish', chance: 15, action: 'freeze' }),
  golem: S('방어', '철벽', '상대의 공격 아이템·스킬을 튕겨내고, 반액대매출로부터 땅을 지켜요.', { kind: 'attackShield' }, { kind: 'propertyGuard' }),
  kraken: S('아이템', '심연의 촉수', '지나치거나 같은 칸에 멈춘 상대의 아이템을 빼앗고, 아이템을 4장까지 가질 수 있어요.', { kind: 'passSteal' }, { kind: 'landSteal' }, { kind: 'itemBag', slots: 4, extra: 0 }),
  thunderbird: S('공격', '번개 날개', '더블이 나오면 2칸 더 가고, 무작위 상대 1명을 번개로 무인도에 보내요.', { kind: 'doublePunish', action: 'island' }, { kind: 'stepBonus', when: 'double', steps: 2 }),
  goldcarriage: S('건설', '황금 바퀴', '월급을 5만원 더 받고, 후반전에 출발지를 지날 때마다 내 도시에 무료 건설해요.', { kind: 'lapBuild' }, { kind: 'salaryBonus', amount: 50 }),
  dragonking: S('돈', '용궁의 위엄', '받는 통행료가 20% 늘고(은행 지급), 통행료를 낸 상대는 30% 확률로 얼어요.', { kind: 'tollBonus', pct: 20 }, { kind: 'tollPunish', chance: 30, action: 'freeze' }),
  starwhale: S('아이템', '은하 항해', '출발지를 지날 때마다 아이템을 받고, 무인도에 60% 확률로 안 갇히며, 더블 3번이면 우주정거장으로 가요.', { kind: 'itemOnLap', every: 1 }, { kind: 'islandDodge', chance: 60 }, { kind: 'tripleSpace' }),
  ricecooker: S('돈', '취사 완료', '2바퀴째마다 밥솥 보너스 15만원을 받아요.', { kind: 'lapJackpot', every: 2, amount: 150 }),
};

/** 직접 그린 말의 기본 스킬 */
export const CUSTOM_SKILL: SkillDef = S('아이템', '나만의 개성', '더블이 나올 때마다 아이템 카드를 1장 받아요.', { kind: 'itemOnDouble' });

export const CATEGORY_COLOR: Record<SkillCategory, string> = {
  돈: '#f59e0b',
  공격: '#ef4444',
  이동: '#3b82f6',
  건설: '#84cc16',
  방어: '#22c55e',
  아이템: '#a855f7',
};

export function skillForPiece(piece: { kind: string; id?: string }): SkillDef | null {
  if (piece.kind === 'preset' && piece.id) return SKILLS[piece.id] ?? null;
  if (piece.kind === 'custom') return CUSTOM_SKILL;
  return null;
}
