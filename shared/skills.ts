// 스페셜 모드 전용: 말마다 하나씩 있는 자동 발동 스킬 (금액 단위: 천원)
// 스킬은 직접 누르는 게 아니라, 조건이 맞을 때마다 서버가 자동으로 발동시킨다.

export type SkillEffect =
  | { kind: 'doubleBonus'; amount: number } // 더블이 나올 때마다
  | { kind: 'sumBonus'; sums: number[]; amount: number } // 주사위 합이 특정 값일 때
  | { kind: 'lowRoll'; max: number; amount: number } // 합이 max 이하
  | { kind: 'highRoll'; min: number; amount: number } // 합이 min 이상
  | { kind: 'oddBonus'; amount: number } // 합이 홀수
  | { kind: 'evenBonus'; amount: number } // 합이 짝수(더블 제외)
  | { kind: 'sameFace'; face: number; amount: number } // 주사위 한쪽이라도 특정 눈
  | { kind: 'salaryBonus'; amount: number } // 월급 받을 때 추가
  | { kind: 'lapJackpot'; every: number; amount: number } // N바퀴째마다
  | { kind: 'startLand'; amount: number } // 출발지에 딱 멈추면
  | { kind: 'buyDiscount'; pct: number; specialOnly?: boolean } // 증서 구매 할인
  | { kind: 'buildDiscount'; pct: number } // 건설 할인
  | { kind: 'tollDiscount'; pct: number } // 내는 통행료 할인
  | { kind: 'tollDodge'; chance: number } // 확률로 통행료 면제
  | { kind: 'tollCashback'; pct: number } // 통행료를 낸 뒤 은행에서 일부 돌려받음
  | { kind: 'tollBonus'; pct: number; group?: number; specialOnly?: boolean } // 받는 통행료 추가(은행이 지급)
  | { kind: 'ownLand'; amount: number } // 내 땅에 멈추면
  | { kind: 'emptyLand'; amount: number } // 주인 없는 땅에 멈추면
  | { kind: 'keyBonus'; amount: number } // 황금열쇠 칸에 멈추면
  | { kind: 'cardShield' } // 돈을 내는 황금열쇠(벌금·병원비·유학·세금) 면제
  | { kind: 'islandShort'; turns: number } // 무인도에 갇히는 턴 감소
  | { kind: 'islandAllowance'; amount: number } // 무인도에서 쉴 때마다
  | { kind: 'fundExempt' } // 사회복지기금 납부 면제
  | { kind: 'fundBonus'; pct: number } // 기금 받을 때 추가
  | { kind: 'spaceFree'; amount: number } // 우주여행 탑승료 면제 + 보너스
  | { kind: 'birthdayBoost'; mult: number } // 생일 축하 카드 배수
  | { kind: 'comeback'; amount: number } // 꼴찌일 때 차례 시작마다
  | { kind: 'landOnOthers'; amount: number }; // 다른 플레이어와 같은 칸에 멈추면 (모두에게서 받음)

export interface SkillDef {
  name: string;
  desc: string;
  effect: SkillEffect;
}

export const SKILLS: Record<string, SkillDef> = {
  car: { name: '니트로 부스터', desc: '더블이 나올 때마다 은행에서 5만원을 받아요.', effect: { kind: 'doubleBonus', amount: 50 } },
  taxi: { name: '미터기 할증', desc: '주사위 합이 10 이상이면 3만원을 받아요.', effect: { kind: 'highRoll', min: 10, amount: 30 } },
  bus: { name: '정기권', desc: '월급을 받을 때마다 5만원을 더 받아요.', effect: { kind: 'salaryBonus', amount: 50 } },
  train: { name: '종착역 보너스', desc: '출발지에 딱 멈추면 20만원을 더 받아요.', effect: { kind: 'startLand', amount: 200 } },
  tank: { name: '철갑', desc: '내는 통행료가 20% 줄어요.', effect: { kind: 'tollDiscount', pct: 20 } },
  bike: { name: '골목길 질주', desc: '주사위 합이 4 이하면 4만원을 받아요.', effect: { kind: 'lowRoll', max: 4, amount: 40 } },
  plane: { name: '마일리지', desc: '3바퀴째마다 은행에서 30만원 보너스를 받아요.', effect: { kind: 'lapJackpot', every: 3, amount: 300 } },
  heli: { name: '공중 정찰', desc: '주인 없는 땅에 멈추면 2만원을 받아요.', effect: { kind: 'emptyLand', amount: 20 } },
  balloon: { name: '바람 타기', desc: '주사위 합이 홀수면 2만원을 받아요.', effect: { kind: 'oddBonus', amount: 20 } },
  rocket: { name: '우주항공국 VIP', desc: '우주여행 탑승료가 면제되고 도착하면 10만원을 받아요.', effect: { kind: 'spaceFree', amount: 100 } },
  ufo: { name: '외계 기술', desc: '30% 확률로 통행료를 내지 않아요.', effect: { kind: 'tollDodge', chance: 30 } },
  ship: { name: '항구 관세', desc: '내 특수 증서(제주·부산·서울·탈것) 통행료를 50% 더 받아요.', effect: { kind: 'tollBonus', pct: 50, specialOnly: true } },
  sub: { name: '잠항', desc: '무인도에 1턴만 갇혀요.', effect: { kind: 'islandShort', turns: 1 } },
  whale: { name: '거대한 몸집', desc: '사회복지기금을 받을 때 50%를 더 받아요.', effect: { kind: 'fundBonus', pct: 50 } },
  robot: { name: '자동 계산', desc: '건물을 20% 싸게 지어요.', effect: { kind: 'buildDiscount', pct: 20 } },
  mecha: { name: '방어 프로토콜', desc: '돈을 내는 황금열쇠(벌금·병원비·유학·건물 세금)를 무시해요.', effect: { kind: 'cardShield' } },
  cat: { name: '고양이 발바닥', desc: '주사위 한쪽이라도 1이 나오면 2만원을 받아요.', effect: { kind: 'sameFace', face: 1, amount: 20 } },
  dog: { name: '충성심', desc: '내 땅에 멈추면 집 지키기 수당 5만원을 받아요.', effect: { kind: 'ownLand', amount: 50 } },
  penguin: { name: '빙판 미끄럼', desc: '주사위 합이 짝수면(더블 제외) 2만원을 받아요.', effect: { kind: 'evenBonus', amount: 20 } },
  rabbit: { name: '럭키 세븐', desc: '주사위 합이 7이면 7만원을 받아요.', effect: { kind: 'sumBonus', sums: [7], amount: 70 } },
  fox: { name: '흥정의 달인', desc: '증서를 10% 싸게 사요.', effect: { kind: 'buyDiscount', pct: 10 } },
  dragon: { name: '보물 수집', desc: '받는 통행료가 20% 늘어요. (은행이 추가로 지급)', effect: { kind: 'tollBonus', pct: 20 } },
  unicorn: { name: '행운의 뿔', desc: '황금열쇠 칸에 멈출 때마다 5만원을 받아요.', effect: { kind: 'keyBonus', amount: 50 } },
  ghost: { name: '통과', desc: '25% 확률로 통행료를 내지 않아요.', effect: { kind: 'tollDodge', chance: 25 } },
  wizard: { name: '연금술', desc: '통행료를 내고 나면 그중 30%를 은행에서 돌려받아요.', effect: { kind: 'tollCashback', pct: 30 } },
  knight: { name: '기사도', desc: '무인도에서 쉬는 턴마다 위로금 10만원을 받아요.', effect: { kind: 'islandAllowance', amount: 100 } },
  king: { name: '왕실 세금', desc: '대도시(도쿄·파리·로마·런던·뉴욕) 통행료를 30% 더 받아요.', effect: { kind: 'tollBonus', pct: 30, group: 3 } },
  tophat: { name: '신사의 품격', desc: '사회복지기금 납부가 면제돼요.', effect: { kind: 'fundExempt' } },
  dino: { name: '쥐라기 괴력', desc: '주사위 합이 11이나 12면 10만원을 받아요.', effect: { kind: 'sumBonus', sums: [11, 12], amount: 100 } },
  duck: { name: '꽥꽥 생일파티', desc: '생일 축하 카드를 뽑으면 모두에게서 10배를 받아요.', effect: { kind: 'birthdayBoost', mult: 10 } },
  firetruck: { name: '긴급 출동', desc: '더블이 나올 때마다 3만원을 받아요.', effect: { kind: 'doubleBonus', amount: 30 } },
  pirate: { name: '약탈', desc: '다른 플레이어와 같은 칸에 멈추면 그 사람들에게서 3만원씩 받아요.', effect: { kind: 'landOnOthers', amount: 30 } },
  astronaut: { name: '무중력 훈련', desc: '우주여행 탑승료가 면제되고 도착하면 5만원을 받아요.', effect: { kind: 'spaceFree', amount: 50 } },
  ninja: { name: '그림자 이동', desc: '20% 확률로 통행료를 내지 않아요.', effect: { kind: 'tollDodge', chance: 20 } },
  panda: { name: '느긋한 대나무', desc: '꼴찌일 때 내 차례가 올 때마다 5만원을 받아요.', effect: { kind: 'comeback', amount: 50 } },
  giraffe: { name: '높은 시야', desc: '주인 없는 땅에 멈추면 3만원을 받아요.', effect: { kind: 'emptyLand', amount: 30 } },
  turtle: { name: '단단한 등껍질', desc: '내는 통행료가 15% 줄어요.', effect: { kind: 'tollDiscount', pct: 15 } },
  slime: { name: '말랑말랑', desc: '통행료를 내고 나면 20%를 은행에서 돌려받아요.', effect: { kind: 'tollCashback', pct: 20 } },
  kimbapsaur: { name: '한 줄 더!', desc: '주사위 합이 8이면 김밥 값 8만원을 받아요.', effect: { kind: 'sumBonus', sums: [8], amount: 80 } },
  fanowl: { name: '선풍기 바람', desc: '주사위 한쪽이라도 6이 나오면 2만원을 받아요.', effect: { kind: 'sameFace', face: 6, amount: 20 } },
  bungeoppang: { name: '팥 가득', desc: '월급을 받을 때마다 붕어빵 값 3만원을 더 받아요.', effect: { kind: 'salaryBonus', amount: 30 } },
  ramenoctopus: { name: '여덟 다리 후루룩', desc: '더블이 나오면 8만원을 받아요.', effect: { kind: 'doubleBonus', amount: 80 } },
  ricecooker: { name: '취사 완료', desc: '2바퀴째마다 밥솥 보너스 15만원을 받아요.', effect: { kind: 'lapJackpot', every: 2, amount: 150 } },
};

/** 직접 그린 말의 기본 스킬 */
export const CUSTOM_SKILL: SkillDef = { name: '나만의 개성', desc: '더블이 나올 때마다 4만원을 받아요.', effect: { kind: 'doubleBonus', amount: 40 } };

export function skillForPiece(piece: { kind: string; id?: string }): SkillDef | null {
  if (piece.kind === 'preset' && piece.id) return SKILLS[piece.id] ?? null;
  if (piece.kind === 'custom') return CUSTOM_SKILL;
  return null;
}
