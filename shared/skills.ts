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
  | { kind: 'itemRecycle'; chance: number } // 아이템을 써도 확률로 남음
  // --- 불이익 (비싼 말일수록 큼) ---
  | { kind: 'islandFine'; amount: number } // 무인도에 가면 벌금
  | { kind: 'islandExtra'; turns: number } // 무인도에 더 오래 갇힘
  | { kind: 'tollUp'; pct: number } // 내는 통행료 증가
  | { kind: 'buyTax'; pct: number } // 땅 살 때 세금 추가
  | { kind: 'keyFine'; amount: number } // 황금열쇠 칸에 멈추면 벌금
  | { kind: 'salaryCut'; amount: number }; // 월급 감소

export type SkillCategory = '돈' | '공격' | '이동' | '건설' | '방어' | '아이템';

export interface SkillDef {
  name: string;
  desc: string;
  category: SkillCategory;
  effect: SkillEffect;
  /** 상점 말: 효과가 여러 개 (불이익 포함) */
  extra?: SkillEffect[];
  /** 불이익 설명 */
  cons?: string;
}

const S = (category: SkillCategory, name: string, desc: string, effect: SkillEffect, ...extra: SkillEffect[]): SkillDef => ({ category, name, desc, effect, ...(extra.length ? { extra } : {}) });
/** 상점 말: 이득 + 불이익 */
const SX = (category: SkillCategory, name: string, desc: string, cons: string, effects: SkillEffect[], penalties: SkillEffect[]): SkillDef => ({
  category,
  name,
  desc,
  cons,
  effect: effects[0],
  extra: [...effects.slice(1), ...penalties],
});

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
  robot: S('건설', '자동 건설', '후반전에 출발지를 지날 때마다 내 도시 하나에 건물을 공짜로 한 단계 올려요.', { kind: 'lapBuild' }),
  mecha: S('방어', '방어 프로토콜', '상대의 공격 아이템과 공격 스킬(무인도·얼음·철거·인수·자리 바꾸기·도둑)을 모두 튕겨내요.', { kind: 'attackShield' }),
  ghost: S('돈', '통과', '25% 확률로 통행료를 내지 않아요.', { kind: 'tollDodge', chance: 25 }),
  wizard: S('공격', '저주', '통행료를 낼 때마다 25% 확률로 그 땅 주인을 얼려 다음 차례를 쉬게 해요.', { kind: 'payPunish', chance: 25, action: 'freeze' }),
  knight: S('방어', '성벽', '반액대매출 카드, 철거, 강제 인수로부터 내 땅을 지켜요.', { kind: 'propertyGuard' }),
  king: S('돈', '왕실 세금', '대도시(도쿄·파리·로마·런던·뉴욕) 통행료를 30% 더 받아요.', { kind: 'tollBonus', pct: 30, group: 3 }),
  tophat: S('아이템', '마술 모자', '아이템 카드를 4장까지 가질 수 있고, 땅을 살 때 25% 확률로 아이템을 1장 더 받아요.', { kind: 'itemBag', slots: 4, extra: 25 }),
  firetruck: S('이동', '긴급 출동', '주사위 합이 4 이하면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [2, 3, 4] }),
  pirate: S('공격', '약탈', '다른 플레이어와 같은 칸에 멈추면 그 사람들의 아이템 카드를 1장씩 빼앗아요.', { kind: 'landSteal' }),
  astronaut: S('돈', '무중력 훈련', '우주여행 탑승료가 면제되고 도착하면 5만원을 받아요.', { kind: 'spaceFree', amount: 50 }),
  ninja: S('돈', '그림자 이동', '20% 확률로 통행료를 내지 않아요.', { kind: 'tollDodge', chance: 20 }),
  slime: S('아이템', '분열', '아이템 카드를 쓸 때 30% 확률로 카드가 사라지지 않고 남아요.', { kind: 'itemRecycle', chance: 30 }),
  // ================= 상점 말 (비쌀수록 이득도 크고 불이익도 큼) =================
  // 희귀
  skateboard: SX('이동', '킥플립', '주사위 합이 6, 8, 11이면 한 번 더 굴려요.', '황금열쇠 칸에 멈추면 넘어져서 2만원 벌금.', [{ kind: 'sumExtraRoll', sums: [6, 8, 11] }], [{ kind: 'keyFine', amount: 20 }]),
  snowman: SX('공격', '눈보라', '땅을 2개 살 때마다 60% 확률로 무작위 상대 1명을 얼려요.', '녹지 않으려 조심하느라 내는 통행료가 10% 늘어요.', [{ kind: 'buyStreak', every: 2, chance: 60, action: 'freeze' }], [{ kind: 'tollUp', pct: 10 }]),
  scooter: SX('이동', '풀 충전', '홀수가 나오면 1칸 더 가고, 더블이면 3만원을 받아요.', '충전비로 월급이 2만원 줄어요.', [{ kind: 'stepBonus', when: 'odd', steps: 1 }, { kind: 'doubleBonus', amount: 30 }], [{ kind: 'salaryCut', amount: 20 }]),
  sailboat: SX('이동', '순풍', '무인도에 가게 돼도 70% 확률로 바로 빠져나와요.', '땅을 살 때 항구세 5%를 더 내요.', [{ kind: 'islandDodge', chance: 70 }], [{ kind: 'buyTax', pct: 5 }]),
  drum: SX('아이템', '진군의 북', '더블이 나올 때마다 아이템 카드 1장과 3만원을 받아요.', '북 소리에 들켜 무인도에 1턴 더 갇혀요.', [{ kind: 'itemOnDouble' }, { kind: 'doubleBonus', amount: 30 }], [{ kind: 'islandExtra', turns: 1 }]),
  // 에픽
  samurai: SX('공격', '일섬', '통행료를 낸 상대를 25% 확률로 무인도로, 내가 통행료를 내면 15% 확률로 땅 주인을 얼려요.', '무사의 체면에 내는 통행료가 15% 늘어요.', [{ kind: 'tollPunish', chance: 25, action: 'island' }, { kind: 'payPunish', chance: 15, action: 'freeze' }], [{ kind: 'tollUp', pct: 15 }]),
  golem: SX('방어', '철벽', '상대의 공격 아이템·스킬을 튕겨내고, 반액대매출·철거·인수로부터 땅을 지켜요.', '몸이 무거워 월급이 5만원 줄어요.', [{ kind: 'attackShield' }, { kind: 'propertyGuard' }], [{ kind: 'salaryCut', amount: 50 }]),
  racecar: SX('이동', '니트로', '더블이면 3칸 더 가고, 합이 7이면 한 번 더 굴려요.', '무인도에 가면 수리비 10만원.', [{ kind: 'stepBonus', when: 'double', steps: 3 }, { kind: 'sumExtraRoll', sums: [7] }], [{ kind: 'islandFine', amount: 100 }]),
  pharaoh: SX('돈', '황금 저주', '받는 통행료가 15% 늘고, 내가 통행료를 내면 30% 확률로 땅 주인을 얼려요.', '황금열쇠 칸에 멈추면 저주로 5만원 벌금.', [{ kind: 'tollBonus', pct: 15 }, { kind: 'payPunish', chance: 30, action: 'freeze' }], [{ kind: 'keyFine', amount: 50 }]),
  firework: SX('공격', '축포', '땅을 3개 살 때마다 무작위 상대 1명을 무조건 무인도로 보내요.', '땅을 살 때 화약세 10%를 더 내요.', [{ kind: 'buyStreak', every: 3, chance: 100, action: 'island' }], [{ kind: 'buyTax', pct: 10 }]),
  // 신화
  goldcarriage: SX('건설', '황금 바퀴', '월급을 5만원 더 받고, 후반전에 출발지를 지날 때마다 내 도시에 무료 건설해요.', '화려해서 눈에 띄어 내는 통행료가 20% 늘어요.', [{ kind: 'lapBuild' }, { kind: 'salaryBonus', amount: 50 }], [{ kind: 'tollUp', pct: 20 }]),
  crystalball: SX('아이템', '예언', '출발지를 지날 때마다 아이템을 받고, 4장까지 가지며, 땅을 살 때 30% 확률로 1장 더 받아요.', '무인도에 가면 구슬이 깨져 15만원.', [{ kind: 'itemOnLap', every: 1 }, { kind: 'itemBag', slots: 4, extra: 30 }], [{ kind: 'islandFine', amount: 150 }]),
  pirateking: SX('공격', '보물 사냥', '지나치거나 같은 칸에 멈춘 상대의 아이템을 빼앗고, 상대 땅에 멈추면 25% 확률로 강제 인수해요.', '현상금이 걸려 내는 통행료가 20% 늘어요.', [{ kind: 'passSteal' }, { kind: 'landSteal' }, { kind: 'takeover', chance: 25 }], [{ kind: 'tollUp', pct: 20 }]),
  airship: SX('이동', '하늘 항로', '우주여행이 공짜이고 도착하면 10만원, 더블 3번이면 우주정거장, 무인도는 50% 확률로 피해요.', '땅을 살 때 착륙세 15%를 더 내요.', [{ kind: 'tripleSpace' }, { kind: 'spaceFree', amount: 100 }, { kind: 'islandDodge', chance: 50 }], [{ kind: 'buyTax', pct: 15 }]),
  hammer: SX('공격', '천둥 일격', '더블이 나오면 2칸 더 가고, 무작위 상대 1명을 번개로 무인도에 보내요.', '망치가 무거워 무인도에 2턴 더 갇혀요.', [{ kind: 'doublePunish', action: 'island' }, { kind: 'stepBonus', when: 'double', steps: 2 }], [{ kind: 'islandExtra', turns: 2 }]),
  // 전설
  timemachine: SX('이동', '시간 되감기', '주사위 합이 5, 7, 9면 한 번 더 굴리고, 무인도에는 1턴만 갇혀요.', '시공간 비용으로 내는 통행료가 30% 늘어요.', [{ kind: 'sumExtraRoll', sums: [5, 7, 9] }, { kind: 'islandShort', turns: 1 }], [{ kind: 'tollUp', pct: 30 }]),
  phantomship: SX('방어', '안개 항해', '40% 확률로 통행료를 내지 않고, 상대의 공격 아이템·스킬을 튕겨내요.', '유령선이라 월급을 10만원 덜 받아요.', [{ kind: 'tollDodge', chance: 40 }, { kind: 'attackShield' }], [{ kind: 'salaryCut', amount: 100 }]),
  legendsword: SX('공격', '일격필살', '상대 땅에 멈추면 40% 확률로 강제 인수하고, 통행료를 낸 상대를 30% 확률로 무인도로 보내요.', '무인도에 가면 검을 잃어버려 30만원.', [{ kind: 'takeover', chance: 40 }, { kind: 'tollPunish', chance: 30, action: 'island' }], [{ kind: 'islandFine', amount: 300 }]),
  sunchariot: SX('건설', '태양의 축복', '받는 통행료 +35%, 월급 +5만원, 후반전에 출발지를 지날 때마다 무료 건설해요.', '해가 지면 쉬어야 해서 무인도에 2턴 더 갇혀요.', [{ kind: 'tollBonus', pct: 35 }, { kind: 'salaryBonus', amount: 50 }, { kind: 'lapBuild' }], [{ kind: 'islandExtra', turns: 2 }]),
  crystalcastle: SX('방어', '불굴의 성', '공격을 모두 튕겨내고 땅을 지키며, 후반전에 내 도시에 멈추면 무료 건설해요.', '성 유지비로 땅을 살 때 20%를 더 내요.', [{ kind: 'attackShield' }, { kind: 'propertyGuard' }, { kind: 'ownLandUpgrade' }], [{ kind: 'buyTax', pct: 20 }]),
  // 초월
  galaxyship: SX('이동', '워프 드라이브', '합이 6·7·8이면 한 번 더, 출발지마다 아이템, 우주여행 공짜 +20만원, 더블 3번이면 우주정거장.', '무인도에 가면 엔진이 고장 나 50만원, 내는 통행료 +25%.', [{ kind: 'sumExtraRoll', sums: [6, 7, 8] }, { kind: 'itemOnLap', every: 1 }, { kind: 'spaceFree', amount: 200 }, { kind: 'tripleSpace' }], [{ kind: 'islandFine', amount: 500 }, { kind: 'tollUp', pct: 25 }]),
  blackhole: SX('공격', '사건의 지평선', '통행료를 낸 상대를 40% 확률로 무인도로, 지나치거나 만난 상대의 아이템 강탈, 상대 땅 30% 강제 인수.', '모든 걸 빨아들이는 대가로 내는 통행료가 50% 늘어요.', [{ kind: 'tollPunish', chance: 40, action: 'island' }, { kind: 'passSteal' }, { kind: 'landSteal' }, { kind: 'takeover', chance: 30 }], [{ kind: 'tollUp', pct: 50 }]),
  infinitycube: SX('아이템', '무한 회전', '아이템 4장, 땅을 사면 항상 1장 더, 더블이면 아이템, 쓴 아이템이 50% 확률로 남아요.', '무인도에 가면 40만원, 3턴 더 갇혀요.', [{ kind: 'itemBag', slots: 4, extra: 100 }, { kind: 'itemOnDouble' }, { kind: 'itemRecycle', chance: 50 }], [{ kind: 'islandFine', amount: 400 }, { kind: 'islandExtra', turns: 3 }]),
  worldtree: SX('건설', '생명의 뿌리', '월급 +10만원, 출발지를 지날 때·내 도시에 멈출 때 무료 건설, 후반전 도시를 사면 별장이 항상 지어져요.', '내는 통행료 +40%, 황금열쇠 칸에 멈추면 10만원.', [{ kind: 'salaryBonus', amount: 100 }, { kind: 'lapBuild' }, { kind: 'ownLandUpgrade' }, { kind: 'buyFreeVilla', chance: 100 }], [{ kind: 'tollUp', pct: 40 }, { kind: 'keyFine', amount: 100 }]),
  throne: SX('돈', '천하통일', '받는 통행료 +50%, 더블이면 무작위 상대를 얼리고, 공격을 모두 튕겨내요.', '월급을 받지 못하고, 무인도에 가면 30만원.', [{ kind: 'tollBonus', pct: 50 }, { kind: 'doublePunish', action: 'freeze' }, { kind: 'attackShield' }], [{ kind: 'salaryCut', amount: 200 }, { kind: 'islandFine', amount: 300 }]),
  ricecooker: S('돈', '취사 완료', '2바퀴째마다 밥솥 보너스 15만원을 받아요.', { kind: 'lapJackpot', every: 2, amount: 150 }),
  // ================= 추가 말 30종 (등급별 +5, 총 81종) =================
  // 일반 (무료 기본 말)
  paperplane: S('이동', '바람 타기', '주사위 합이 4면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [4] }),
  compass: S('아이템', '보물 탐지', '황금열쇠 칸에 멈추면 아이템 카드를 1장 받아요.', { kind: 'itemOnKey' }),
  kite: S('이동', '한 줄 더', '주사위 합이 9면 한 번 더 굴려요.', { kind: 'sumExtraRoll', sums: [9] }),
  drone: S('이동', '호버링', '더블이 나오면 1칸 더 가요.', { kind: 'stepBonus', when: 'double', steps: 1 }),
  beehive: S('공격', '벌떼 습격', '땅을 4개 살 때마다 25% 확률로 무작위 상대 1명을 얼려요.', { kind: 'buyStreak', every: 4, chance: 25, action: 'freeze' }),
  // 희귀
  cactus: SX('공격', '사막의 가시', '통행료를 낼 때 20% 확률로 땅 주인을 얼리고, 15% 확률로 통행료를 안 내요.', '황금열쇠 칸에 멈추면 가시에 찔려 2만원 벌금.', [{ kind: 'payPunish', chance: 20, action: 'freeze' }, { kind: 'tollDodge', chance: 15 }], [{ kind: 'keyFine', amount: 20 }]),
  mailbox: SX('돈', '특급 배달', '출발지를 지날 때마다 3만원을 받아요.', '배달 상자 수리비로 땅을 살 때 5%를 더 내요.', [{ kind: 'lapJackpot', every: 1, amount: 30 }], [{ kind: 'buyTax', pct: 5 }]),
  umbrella: SX('이동', '빗방울 피하기', '무인도에 가게 돼도 50% 확률로 갇히지 않고, 주사위 합이 7이면 3만원을 받아요.', '우산이 무거워 내는 통행료가 5% 늘어요.', [{ kind: 'islandDodge', chance: 50 }, { kind: 'sumBonus', sums: [7], amount: 30 }], [{ kind: 'tollUp', pct: 5 }]),
  lantern: SX('이동', '불빛 길잡이', '더블이 나오면 1칸 더 가고, 무인도에 1턴만 갇혀요.', '기름값으로 월급이 2만원 줄어요.', [{ kind: 'stepBonus', when: 'double', steps: 1 }, { kind: 'islandShort', turns: 1 }], [{ kind: 'salaryCut', amount: 20 }]),
  bell: SX('공격', '종소리', '내 땅에 통행료를 낸 상대를 20% 확률로 얼리고, 더블이면 2만원을 받아요.', '무인도에 가면 종이 깨져 3만원.', [{ kind: 'tollPunish', chance: 20, action: 'freeze' }, { kind: 'doubleBonus', amount: 20 }], [{ kind: 'islandFine', amount: 30 }]),
  // 에픽
  genie: SX('이동', '소원 성취', '무인도에 1턴만 갇히고, 우주여행 탑승료가 면제되며 도착하면 5만원을 받고, 더블이면 2칸 더 가요.', '램프를 닦느라 월급이 4만원 줄어요.', [{ kind: 'islandShort', turns: 1 }, { kind: 'spaceFree', amount: 50 }, { kind: 'stepBonus', when: 'double', steps: 2 }], [{ kind: 'salaryCut', amount: 40 }]),
  meteor: SX('공격', '유성 낙하', '땅을 2개 살 때마다 50% 확률로 무작위 상대 1명을 무인도로 보내요.', '땅을 살 때 유성 파편세 8%를 더 내요.', [{ kind: 'buyStreak', every: 2, chance: 50, action: 'island' }], [{ kind: 'buyTax', pct: 8 }]),
  kettle: SX('돈', '따뜻한 보온', '월급을 4만원 더 받고, 2바퀴째마다 4만원을 더 받아요.', '무인도에 가면 주전자가 식어 3만원을 내요.', [{ kind: 'salaryBonus', amount: 40 }, { kind: 'lapJackpot', every: 2, amount: 40 }], [{ kind: 'islandFine', amount: 30 }]),
  fortress: SX('방어', '철옹성', '반액대매출·철거·강제 인수로부터 땅을 지키고, 무인도에 1턴만 갇혀요.', '성을 지으느라 땅을 살 때 8%를 더 내요.', [{ kind: 'propertyGuard' }, { kind: 'islandShort', turns: 1 }], [{ kind: 'buyTax', pct: 8 }]),
  kaleidoscope: SX('아이템', '알록달록', '아이템 카드를 4장까지 가지고, 땅을 살 때 20% 확률로 아이템을 1장 더 받고, 쓴 카드가 25% 확률로 남아요.', '황금열쇠 칸에 멈추면 정신이 어지러워 4만원 벌금.', [{ kind: 'itemBag', slots: 4, extra: 20 }, { kind: 'itemRecycle', chance: 25 }], [{ kind: 'keyFine', amount: 40 }]),
  // 신화
  clocktower: SX('이동', '정각 종소리', '주사위 합이 4·6·8이면 한 번 더 굴리고, 월급을 4만원 더 받아요.', '매 시각 종을 쳐야 해서 무인도에 1턴 더 갇혀요.', [{ kind: 'sumExtraRoll', sums: [4, 6, 8] }, { kind: 'salaryBonus', amount: 40 }], [{ kind: 'islandExtra', turns: 1 }]),
  armillary: SX('이동', '별자리 항로', '우주여행이 공짜이고 도착하면 15만원, 더블 3번이면 우주정거장, 무인도에는 1턴만 갇혀요.', '별의 무게로 내는 통행료가 25% 늘어요.', [{ kind: 'spaceFree', amount: 150 }, { kind: 'tripleSpace' }, { kind: 'islandShort', turns: 1 }], [{ kind: 'tollUp', pct: 25 }]),
  thunderdrum: SX('공격', '천둥 북소리', '내 땅에 통행료를 낸 상대를 35% 확률로 무인도로 보내고, 더블이면 무작위 상대 1명을 얼려요.', '무인도에 가면 북이 젖어 15만원.', [{ kind: 'tollPunish', chance: 35, action: 'island' }, { kind: 'doublePunish', action: 'freeze' }], [{ kind: 'islandFine', amount: 150 }]),
  vine: SX('건설', '쑥쑥 성장', '후반전에 출발지를 지날 때마다 내 도시에 무료 건설하고, 내 도시에 멈추면 건물 한 단계를 무료로 올려요.', '덩굴이 자라느라 땅을 살 때 15%를 더 내요.', [{ kind: 'lapBuild' }, { kind: 'ownLandUpgrade' }], [{ kind: 'buyTax', pct: 15 }]),
  jewelbox: SX('아이템', '보석 잔치', '더블이면 아이템 카드를 받고, 황금열쇠 칸에서도 아이템을 받으며, 아이템을 4장까지 가지되 땅을 살 때 50% 확률로 1장 더 받아요.', '보석을 훔쳐 갈까 봐 무인도에 가면 15만원.', [{ kind: 'itemOnDouble' }, { kind: 'itemOnKey' }, { kind: 'itemBag', slots: 4, extra: 50 }], [{ kind: 'islandFine', amount: 150 }]),
  // 전설
  tralalero: SX('이동', '파도 질주', '더블이면 4칸 더 가고, 주사위 합이 7이면 한 번 더 굴리며, 내 땅에 통행료를 낸 상대를 30% 확률로 무인도로 보내요.', '젖은 스니커즈로 무인도에 가면 35만원, 내는 통행료가 20% 늘어요.', [{ kind: 'stepBonus', when: 'double', steps: 4 }, { kind: 'sumExtraRoll', sums: [7] }, { kind: 'tollPunish', chance: 30, action: 'island' }], [{ kind: 'islandFine', amount: 350 }, { kind: 'tollUp', pct: 20 }]),
  phoenixwing: SX('이동', '불사 비행', '무인도에 가게 돼도 70% 확률로 갇히지 않고 1턴만 갇히며, 우주여행이 공짜이고 도착하면 15만원을 받아요.', '불꽃을 유지하느라 월급이 10만원 줄어요.', [{ kind: 'islandDodge', chance: 70 }, { kind: 'islandShort', turns: 1 }, { kind: 'spaceFree', amount: 150 }], [{ kind: 'salaryCut', amount: 100 }]),
  midas: SX('돈', '황금의 손길', '받는 통행료가 40% 늘고, 더블이면 5만원, 출발지를 지날 때마다 5만원을 받아요.', '황금열쇠 칸에 멈추면 황금이 굳어 15만원 벌금.', [{ kind: 'tollBonus', pct: 40 }, { kind: 'doubleBonus', amount: 50 }, { kind: 'lapJackpot', every: 1, amount: 50 }], [{ kind: 'keyFine', amount: 150 }]),
  dragonarmor: SX('방어', '용린 방패', '상대의 공격 아이템·스킬을 튕겨내고, 반액대매출·철거·인수로부터 땅을 지키며, 25% 확률로 통행료를 안 내요.', '갑옷이 무거워 무인도에 2턴 더 갇혀요.', [{ kind: 'attackShield' }, { kind: 'propertyGuard' }, { kind: 'tollDodge', chance: 25 }], [{ kind: 'islandExtra', turns: 2 }]),
  blackpearl: SX('공격', '심해의 약탈', '지나치거나 같은 칸에 멈춘 상대의 아이템을 빼앗고, 상대 땅에 멈추면 35% 확률로 강제 인수해요.', '현상금이 걸려 내는 통행료가 30% 늘어요.', [{ kind: 'passSteal' }, { kind: 'landSteal' }, { kind: 'takeover', chance: 35 }], [{ kind: 'tollUp', pct: 30 }]),
  // 초월
  tungsahur: SX('공격', '켄통안 강타', '땅을 2개 살 때마다 무작위 상대 1명의 건물을 부수고, 내 땅에 통행료를 낸 상대를 40% 확률로 무인도로 보내며, 더블이면 무작위 상대 1명을 얼려요.', '세 번 불러도 안 나오면 방망이가 날아와요. 무인도에 가면 50만원, 내는 통행료가 35% 늘어요.', [{ kind: 'buyStreak', every: 2, chance: 100, action: 'demolish' }, { kind: 'tollPunish', chance: 40, action: 'island' }, { kind: 'doublePunish', action: 'freeze' }], [{ kind: 'islandFine', amount: 500 }, { kind: 'tollUp', pct: 35 }]),
  sunpalace: SX('건설', '찬란한 태양', '받는 통행료가 45% 늘고, 월급을 10만원 더 받고, 후반전에 출발지를 지날 때마다 무료 건설하고, 내 도시에 멈추면 건물 한 단계를 무료로 올려요.', '해가 지면 기운이 빠져 내는 통행료가 35% 늘고 무인도에 2턴 더 갇혀요.', [{ kind: 'tollBonus', pct: 45 }, { kind: 'salaryBonus', amount: 100 }, { kind: 'lapBuild' }, { kind: 'ownLandUpgrade' }], [{ kind: 'tollUp', pct: 35 }, { kind: 'islandExtra', turns: 2 }]),
  voiddice: SX('이동', '운명의 굴림', '주사위 합이 6·7·8·9이면 한 번 더 굴리고, 더블이면 2칸 더 가며 무작위 상대 1명을 얼려요.', '공허가 주사위를 삼켜 월급을 15만원 덜 받고 무인도에 1턴 더 갇혀요.', [{ kind: 'sumExtraRoll', sums: [6, 7, 8, 9] }, { kind: 'stepBonus', when: 'double', steps: 2 }, { kind: 'doublePunish', action: 'freeze' }], [{ kind: 'salaryCut', amount: 150 }, { kind: 'islandExtra', turns: 1 }]),
  archangel: SX('방어', '성스러운 가호', '상대의 공격 아이템·스킬을 튕겨내고 땅을 지키며, 45% 확률로 통행료를 안 내고, 무인도에 1턴만 갇혀요.', '천사의 탈을 쓰느라 황금열쇠 칸에 멈추면 15만원 벌금, 월급이 10만원 줄어요.', [{ kind: 'attackShield' }, { kind: 'propertyGuard' }, { kind: 'tollDodge', chance: 45 }, { kind: 'islandShort', turns: 1 }], [{ kind: 'keyFine', amount: 150 }, { kind: 'salaryCut', amount: 100 }]),
  starmap: SX('아이템', '은하 항로', '출발지를 지날 때마다 아이템 카드를 받고, 우주여행이 공짜이며 도착하면 25만원을 받고, 무인도에 가게 돼도 60% 확률로 갇히지 않고 1턴만 갇혀요.', '별길을 열느라 내는 통행료가 40% 늘고 땅을 살 때 20%를 더 내요.', [{ kind: 'itemOnLap', every: 1 }, { kind: 'spaceFree', amount: 250 }, { kind: 'islandDodge', chance: 60 }, { kind: 'islandShort', turns: 1 }], [{ kind: 'tollUp', pct: 40 }, { kind: 'buyTax', pct: 20 }]),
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
