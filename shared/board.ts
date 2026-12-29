// 보드 데이터: 씨앗사 부루마불(구판, 대형판 29개 증서) 기준.
// 금액 단위는 모두 "천원" 정수. (예: 20 = 2만원, 2930 = 293만원)
// 출처: 씨앗사 증서 금액표(부루마블게임을 사랑하는 사람들의 모임), 규칙서 요약(WING Board Game), 나무위키 부루마불 항목

export type TileKind =
  | 'start'
  | 'city'
  | 'special' // 건물을 지을 수 없는 증서: 제주도·부산·서울, 콩코드 여객기·퀸 엘리자베스호·컬럼비아호
  | 'key' // 황금열쇠
  | 'island' // 무인도
  | 'fundReceive' // 사회복지기금 수령처
  | 'fundPay' // 사회복지기금 접수처
  | 'space'; // 우주여행

export interface TileDef {
  index: number;
  kind: TileKind;
  name: string;
  region?: string;
  group?: number; // 0 아시아·아프리카, 1 유럽·북미, 2 남미·태평양·이베리아, 3 대도시(G7)
  price?: number;
  // 도시: 건축비
  villaCost?: number;
  buildingCost?: number;
  hotelCost?: number;
  // 도시: 통행요금 (대지료 / 별장 1채 / 별장 2채 / 빌딩 / 호텔)
  landToll?: number;
  villa1Toll?: number;
  villa2Toll?: number;
  buildingToll?: number;
  hotelToll?: number;
  // 건물 없는 증서의 통행료
  toll?: number;
}

/** 3~4인: 50만×3 + 10만×10 + 5만·2만·1만·5천·1천 각 5장 = 293만원. 2인은 2배 */
export const START_CASH = 2930;
export const START_CASH_2P = 5860;
export const SALARY = 200;
export const FUND_PAY = 150;
export const SPACE_FEE = 200;
export const ISLAND_TURNS = 3;
export const LOAN_MAX = 1000;
export const LOAN_ROUNDS = 3;
export const ESCAPE_CARD_SELL = 200;
export const WAIVER_CARD_SELL = 300;
export const BOARD_SIZE = 40;
export const START_INDEX = 0;
export const TAIPEI_INDEX = 1;
export const HONGKONG_INDEX = 3;
export const JEJU_INDEX = 5;
export const ISLAND_INDEX = 10;
export const CONCORDE_INDEX = 15;
export const FUND_RECEIVE_INDEX = 20;
export const BUSAN_INDEX = 25;
export const QE_INDEX = 28;
export const SPACE_INDEX = 30;
export const COLUMBIA_INDEX = 32;
export const FUND_PAY_INDEX = 38;
export const SEOUL_INDEX = 39;

export const GROUP_COLORS = ['#f87171', '#facc15', '#4ade80', '#60a5fa'];
export const GROUP_NAMES = ['아시아·아프리카', '유럽·북미', '남미·태평양', '대도시'];

const BUILD_COST: Record<number, [number, number, number]> = {
  0: [50, 150, 250],
  1: [100, 300, 500],
  2: [150, 450, 750],
  3: [200, 600, 1000],
};

/** price, [대지료, 별장1, 별장2, 빌딩, 호텔] */
function city(index: number, name: string, region: string, group: number, price: number, t: [number, number, number, number, number]): TileDef {
  const [v, b, h] = BUILD_COST[group];
  return {
    index,
    kind: 'city',
    name,
    region,
    group,
    price,
    villaCost: v,
    buildingCost: b,
    hotelCost: h,
    landToll: t[0],
    villa1Toll: t[1],
    villa2Toll: t[2],
    buildingToll: t[3],
    hotelToll: t[4],
  };
}

function special(index: number, name: string, region: string, price: number, toll: number): TileDef {
  return { index, kind: 'special', name, region, price, toll };
}

export const TILES: TileDef[] = [
  { index: 0, kind: 'start', name: '출발' },
  city(1, '타이베이', '대만', 0, 50, [2, 10, 30, 90, 250]),
  { index: 2, kind: 'key', name: '황금열쇠' },
  city(3, '홍콩', '중국', 0, 80, [4, 20, 60, 180, 450]),
  city(4, '마닐라', '필리핀', 0, 80, [4, 20, 60, 180, 450]),
  special(5, '제주도', '대한민국', 200, 300),
  city(6, '싱가포르', '싱가포르', 0, 100, [6, 30, 90, 270, 550]),
  { index: 7, kind: 'key', name: '황금열쇠' },
  city(8, '카이로', '이집트', 0, 100, [6, 30, 90, 270, 550]),
  city(9, '이스탄불', '튀르키예', 0, 120, [8, 40, 100, 300, 600]),
  { index: 10, kind: 'island', name: '무인도' },
  city(11, '아테네', '그리스', 1, 140, [10, 50, 150, 450, 750]),
  { index: 12, kind: 'key', name: '황금열쇠' },
  city(13, '코펜하겐', '덴마크', 1, 160, [12, 60, 180, 500, 900]),
  city(14, '스톡홀름', '스웨덴', 1, 160, [12, 60, 180, 500, 900]),
  special(15, '콩코드 여객기', '영국·프랑스', 200, 300),
  city(16, '취리히', '스위스', 1, 180, [14, 70, 200, 550, 950]),
  { index: 17, kind: 'key', name: '황금열쇠' },
  city(18, '베를린', '독일', 1, 180, [14, 70, 200, 550, 950]),
  city(19, '몬트리올', '캐나다', 1, 200, [16, 80, 220, 600, 1000]),
  { index: 20, kind: 'fundReceive', name: '사회복지기금 수령처' },
  city(21, '부에노스아이레스', '아르헨티나', 2, 220, [18, 90, 250, 700, 1050]),
  { index: 22, kind: 'key', name: '황금열쇠' },
  city(23, '상파울루', '브라질', 2, 240, [20, 100, 300, 750, 1100]),
  city(24, '시드니', '호주', 2, 240, [20, 100, 300, 750, 1100]),
  special(25, '부산', '대한민국', 500, 600),
  city(26, '하와이', '미국', 2, 260, [22, 110, 330, 800, 1150]),
  city(27, '리스본', '포르투갈', 2, 260, [22, 110, 330, 800, 1150]),
  special(28, '퀸 엘리자베스호', '영국', 300, 250),
  city(29, '마드리드', '스페인', 2, 280, [24, 120, 360, 860, 1200]),
  { index: 30, kind: 'space', name: '우주여행' },
  city(31, '도쿄', '일본', 3, 300, [26, 130, 390, 900, 1200]),
  special(32, '컬럼비아호', '미국', 450, 400),
  city(33, '파리', '프랑스', 3, 320, [28, 150, 450, 1000, 1400]),
  city(34, '로마', '이탈리아', 3, 320, [28, 150, 450, 1000, 1400]),
  { index: 35, kind: 'key', name: '황금열쇠' },
  city(36, '런던', '영국', 3, 350, [35, 170, 500, 1100, 1500]),
  city(37, '뉴욕', '미국', 3, 350, [35, 170, 500, 1100, 1500]),
  { index: 38, kind: 'fundPay', name: '사회복지기금 접수처' },
  special(39, '서울', '대한민국', 1000, 2000),
];

export function isProperty(t: TileDef) {
  return t.kind === 'city' || t.kind === 'special';
}

export function groupTiles(group: number) {
  return TILES.filter((t) => t.group === group).map((t) => t.index);
}

// ------------------------------------------------------------
// 황금열쇠 30장 (원작 구성: 수입 7, 지출 6, 반액대매출 2, 우대권 2, 무전기 1, 이동 12)
// 뽑은 카드는 맨 아래로 돌아가고, 보관 카드는 사용한 뒤 맨 아래로 돌아간다.
// ------------------------------------------------------------
export type CardEffect =
  | { type: 'gain'; amount: number }
  | { type: 'pay'; amount: number }
  | { type: 'collectAll'; amount: number }
  | { type: 'perBuilding'; villa: number; building: number; hotel: number }
  | { type: 'halfSale' }
  | { type: 'keep'; item: 'escape' | 'waiver' }
  | { type: 'moveTo'; tile: number; via?: number; free?: boolean }
  | { type: 'back'; steps: number }
  | { type: 'island' }
  | { type: 'worldTrip' };

export interface CardDef {
  id: number;
  title: string;
  text: string;
  effect: CardEffect;
  tone: 'good' | 'bad' | 'move' | 'item';
}

export const CARDS: CardDef[] = [
  // 수입 7장
  { id: 0, title: '노벨평화상', text: '노벨평화상을 수상했습니다. 상금 30만원을 받으세요.', effect: { type: 'gain', amount: 300 }, tone: 'good' },
  { id: 1, title: '복권 당첨', text: '축하합니다! 복권에 당첨되었습니다. 20만원을 받으세요.', effect: { type: 'gain', amount: 200 }, tone: 'good' },
  { id: 2, title: '자동차 경주 우승', text: '자동차 경주에서 우승했습니다. 상금 10만원을 받으세요.', effect: { type: 'gain', amount: 100 }, tone: 'good' },
  { id: 3, title: '장학금', text: '장학금 혜택을 받았습니다. 10만원을 받으세요.', effect: { type: 'gain', amount: 100 }, tone: 'good' },
  { id: 4, title: '노후연금', text: '노후연금이 나왔습니다. 5만원을 받으세요.', effect: { type: 'gain', amount: 50 }, tone: 'good' },
  { id: 5, title: '생일 축하', text: '생일을 축하합니다! 모든 사람에게서 1천원씩 받으세요.', effect: { type: 'collectAll', amount: 1 }, tone: 'good' },
  { id: 6, title: '파티 초대권', text: '파티에 초대되어 장기자랑을 했습니다. 은행에서 상금 5만원을 받으세요.', effect: { type: 'gain', amount: 50 }, tone: 'good' },
  // 지출 6장
  { id: 7, title: '정기 종합소득세', text: '건물에 종합소득세가 부과됩니다. 호텔 15만, 빌딩 10만, 별장 3만원씩 은행에 내세요. (후반전부터)', effect: { type: 'perBuilding', villa: 30, building: 100, hotel: 150 }, tone: 'bad' },
  { id: 8, title: '건물 수리비', text: '건물을 정기적으로 수리해야 합니다. 호텔 10만, 빌딩 6만, 별장 3만원씩 은행에 내세요. (후반전부터)', effect: { type: 'perBuilding', villa: 30, building: 60, hotel: 100 }, tone: 'bad' },
  { id: 9, title: '건물 방범비', text: '건물 방범비를 내세요. 호텔 5만, 빌딩 3만, 별장 1만원씩 은행에 내세요. (후반전부터)', effect: { type: 'perBuilding', villa: 10, building: 30, hotel: 50 }, tone: 'bad' },
  { id: 10, title: '과속운전 벌금', text: '과속운전을 하였으므로 벌금 5만원을 내세요.', effect: { type: 'pay', amount: 50 }, tone: 'bad' },
  { id: 11, title: '병원비', text: '병원에서 건강진단을 받았습니다. 병원비 5만원을 은행에 내세요.', effect: { type: 'pay', amount: 50 }, tone: 'bad' },
  { id: 12, title: '해외 유학', text: '해외로 유학을 떠납니다. 학교 등록금 10만원을 내세요.', effect: { type: 'pay', amount: 100 }, tone: 'bad' },
  // 반액대매출 2장
  { id: 13, title: '반액대매출', text: '가지고 있는 부동산 중 가장 비싼 곳을 (건물 포함) 은행에 반값으로 파세요.', effect: { type: 'halfSale' }, tone: 'bad' },
  { id: 14, title: '반액대매출', text: '가지고 있는 부동산 중 가장 비싼 곳을 (건물 포함) 은행에 반값으로 파세요.', effect: { type: 'halfSale' }, tone: 'bad' },
  // 보관 카드 3장
  { id: 15, title: '우대권', text: '상대방 땅에 도착했을 때 통행료를 한 번 면제받습니다. 필요 없으면 은행에 30만원에 팔 수 있습니다.', effect: { type: 'keep', item: 'waiver' }, tone: 'item' },
  { id: 16, title: '우대권', text: '상대방 땅에 도착했을 때 통행료를 한 번 면제받습니다. 필요 없으면 은행에 30만원에 팔 수 있습니다.', effect: { type: 'keep', item: 'waiver' }, tone: 'item' },
  { id: 17, title: '무인도 탈출 (특수무전기)', text: '무인도에 갇혀 있을 때 사용할 수 있습니다. 다른 사람에게 팔거나 은행에 20만원에 팔 수 있습니다.', effect: { type: 'keep', item: 'escape' }, tone: 'item' },
  // 이동 12장
  { id: 18, title: '고속도로', text: '출발지까지 고속도로로 곧장 가세요. 월급을 받습니다.', effect: { type: 'moveTo', tile: 0 }, tone: 'move' },
  { id: 19, title: '관광여행', text: '제주도로 관광여행을 떠나세요. 주인이 있으면 통행료를 냅니다. 출발지를 지나면 월급을 받습니다.', effect: { type: 'moveTo', tile: 5 }, tone: 'move' },
  { id: 20, title: '관광여행', text: '부산으로 관광여행을 떠나세요. 주인이 있으면 통행료를 냅니다. 출발지를 지나면 월급을 받습니다.', effect: { type: 'moveTo', tile: 25 }, tone: 'move' },
  { id: 21, title: '관광여행', text: '서울로 올림픽을 보러 가세요. 주인이 있으면 통행료를 냅니다. 출발지를 지나면 월급을 받습니다.', effect: { type: 'moveTo', tile: 39 }, tone: 'move' },
  { id: 22, title: '우주여행 초청장', text: '우주항공국에서 초청장이 왔습니다. 컬럼비아호 탑승료 없이 우주정거장으로 가세요.', effect: { type: 'moveTo', tile: 30, free: true }, tone: 'move' },
  { id: 23, title: '무인도로 가시오', text: '폭풍을 만났습니다. 무인도로 곧장 가세요. 출발지를 지나도 월급을 받지 못합니다.', effect: { type: 'island' }, tone: 'bad' },
  { id: 24, title: '사회복지기금 배당', text: '사회복지기금 수령처로 가서 모인 기금을 받으세요.', effect: { type: 'moveTo', tile: 20 }, tone: 'move' },
  { id: 25, title: '세계일주 초대권', text: '세계일주에 초대되었습니다. 한 바퀴 돌아 제자리로 오며 월급과 사회복지기금을 받습니다.', effect: { type: 'worldTrip' }, tone: 'good' },
  { id: 26, title: '뒤로 두 칸', text: '뒤로 두 칸 옮기세요.', effect: { type: 'back', steps: 2 }, tone: 'move' },
  { id: 27, title: '뒤로 세 칸', text: '뒤로 세 칸 옮기세요.', effect: { type: 'back', steps: 3 }, tone: 'move' },
  { id: 28, title: '항공여행', text: '콩코드 여객기를 타고 타이베이로 가세요. 콩코드 주인에게 탑승료(통행료)를 내고, 출발지를 지나면 월급을 받습니다.', effect: { type: 'moveTo', tile: 1, via: 15 }, tone: 'move' },
  { id: 29, title: '관광여행 (유람선)', text: '퀸 엘리자베스호를 타고 홍콩으로 가세요. 퀸 엘리자베스호 주인에게 승선료(통행료)를 내고, 출발지를 지나면 월급을 받습니다.', effect: { type: 'moveTo', tile: 3, via: 28 }, tone: 'move' },
];

export const QUICK_CHATS = [
  '안녕하세요! 👋',
  '잘 부탁해요 🙏',
  '나이스! 👍',
  '아깝다 😭',
  '거래하실래요? 🤝',
  '대출 좀 도와주세요 🙏',
  '빨리빨리~ ⏰',
  'GG 🎉',
];

/** 천원 단위 금액 → "29만 3천" (뒤에 "원"은 붙이지 않음) */
export function formatMoney(v: number): string {
  const sign = v < 0 ? '-' : '';
  let x = Math.abs(Math.round(v));
  const eok = Math.floor(x / 100000);
  x %= 100000;
  const man = Math.floor(x / 10);
  const cheon = x % 10;
  const parts: string[] = [];
  if (eok) parts.push(`${eok}억`);
  if (man) parts.push(`${man.toLocaleString()}만`);
  if (cheon) parts.push(`${cheon}천`);
  if (!parts.length) return '0';
  return sign + parts.join(' ');
}

/** 보드 위 말 머리 위에 띄우는 감정 표현 */
export const EMOTES = ['😂', '😎', '😭', '😡', '😱', '👍', '🙏', '🔥', '💸', '🤑'];
