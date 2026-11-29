// 보드 데이터: 부루마불(1982) 원작의 40칸 구조와 칸 배치를 따른다.
// 금액 단위는 모두 "만원" 정수.

export type TileKind =
  | 'start'
  | 'city'
  | 'special' // 제주도·콩코드·부산·퀸엘리자베스·컬럼비아·서울: 건물 없이 고정 통행료
  | 'key' // 황금열쇠
  | 'island' // 무인도
  | 'fundReceive' // 사회복지기금 수령처
  | 'fundPay' // 사회복지기금 접수처
  | 'space'; // 우주여행

export interface TileDef {
  index: number;
  kind: TileKind;
  name: string;
  short?: string;
  /** 국가/지역 (표시용) */
  region?: string;
  group?: number; // 색상 그룹 0..7 (도시만)
  price?: number; // 대지 가격
  landToll?: number;
  villaCost?: number;
  villaToll?: number; // 별장 1채당
  buildingCost?: number;
  buildingToll?: number;
  hotelCost?: number;
  hotelToll?: number;
  /** special 칸의 고정 통행료 */
  toll?: number;
}

export const START_CASH = 300;
export const SALARY = 20;
export const FUND_PAY = 15;
export const SPACE_FEE = 20;
export const ISLAND_TURNS = 3;
export const BOARD_SIZE = 40;
export const ISLAND_INDEX = 10;
export const SPACE_INDEX = 30;
export const COLUMBIA_INDEX = 32;
export const JEJU_INDEX = 5;
export const SEOUL_INDEX = 39;
export const BUSAN_INDEX = 25;
export const QE_INDEX = 28;
export const CONCORDE_INDEX = 15;
export const FUND_PAY_INDEX = 38;

export const GROUP_COLORS = [
  '#c084fc', // 0 아시아 1
  '#f472b6', // 1 아시아/중동
  '#fb923c', // 2 남유럽/북유럽
  '#facc15', // 3 중부유럽/북미
  '#4ade80', // 4 남미/오세아니아
  '#2dd4bf', // 5 태평양/이베리아
  '#60a5fa', // 6 동아시아/서유럽
  '#f87171', // 7 영미권
];

function city(index: number, name: string, region: string, group: number, price: number): TileDef {
  const r = (n: number) => Math.max(1, Math.round(n));
  return {
    index,
    kind: 'city',
    name,
    region,
    group,
    price,
    landToll: r(price * 0.1),
    villaCost: r(price * 0.5),
    villaToll: r(price * 0.3),
    buildingCost: r(price * 1.5),
    buildingToll: r(price * 0.9),
    hotelCost: r(price * 2.5),
    hotelToll: r(price * 1.5),
  };
}

function special(index: number, name: string, region: string, price: number, toll: number): TileDef {
  return { index, kind: 'special', name, region, price, toll };
}

export const TILES: TileDef[] = [
  { index: 0, kind: 'start', name: '출발' },
  city(1, '타이베이', '대만', 0, 5),
  { index: 2, kind: 'key', name: '황금열쇠' },
  city(3, '베이징', '중국', 0, 8),
  city(4, '마닐라', '필리핀', 0, 8),
  special(5, '제주도', '대한민국', 20, 30),
  city(6, '싱가포르', '싱가포르', 1, 10),
  { index: 7, kind: 'key', name: '황금열쇠' },
  city(8, '카이로', '이집트', 1, 10),
  city(9, '이스탄불', '튀르키예', 1, 12),
  { index: 10, kind: 'island', name: '무인도' },
  city(11, '아테네', '그리스', 2, 14),
  { index: 12, kind: 'key', name: '황금열쇠' },
  city(13, '코펜하겐', '덴마크', 2, 16),
  city(14, '스톡홀름', '스웨덴', 2, 16),
  special(15, '콩코드 여객기', '하늘길', 20, 30),
  city(16, '취리히', '스위스', 3, 18),
  { index: 17, kind: 'key', name: '황금열쇠' },
  city(18, '베를린', '독일', 3, 18),
  city(19, '몬트리올', '캐나다', 3, 20),
  { index: 20, kind: 'fundReceive', name: '사회복지기금 수령처', short: '기금 수령' },
  city(21, '부에노스아이레스', '아르헨티나', 4, 22),
  { index: 22, kind: 'key', name: '황금열쇠' },
  city(23, '상파울루', '브라질', 4, 24),
  city(24, '시드니', '호주', 4, 24),
  special(25, '부산', '대한민국', 50, 60),
  city(26, '하와이', '미국', 5, 26),
  city(27, '리스본', '포르투갈', 5, 26),
  special(28, '퀸 엘리자베스호', '바닷길', 30, 25),
  city(29, '마드리드', '스페인', 5, 28),
  { index: 30, kind: 'space', name: '우주여행' },
  city(31, '도쿄', '일본', 6, 30),
  special(32, '컬럼비아호', '우주정거장', 45, 30),
  city(33, '파리', '프랑스', 6, 32),
  city(34, '로마', '이탈리아', 6, 32),
  { index: 35, kind: 'key', name: '황금열쇠' },
  city(36, '런던', '영국', 7, 35),
  city(37, '뉴욕', '미국', 7, 35),
  { index: 38, kind: 'fundPay', name: '사회복지기금 접수처', short: '기금 납부' },
  special(39, '서울', '대한민국', 100, 200),
];

export function isProperty(t: TileDef) {
  return t.kind === 'city' || t.kind === 'special';
}

export function groupTiles(group: number) {
  return TILES.filter((t) => t.group === group).map((t) => t.index);
}

// ------------------------------------------------------------
// 황금열쇠 카드
// ------------------------------------------------------------
export type CardEffect =
  | { type: 'gain'; amount: number }
  | { type: 'pay'; amount: number; to: 'bank' | 'fund' }
  | { type: 'collectAll'; amount: number }
  | { type: 'perBuilding'; villa: number; building: number; hotel: number }
  | { type: 'halfSale' }
  | { type: 'keep'; item: 'escape' | 'waiver' }
  | { type: 'moveTo'; tile: number }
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
  { id: 0, title: '복권 당첨', text: '복권에 당첨되었습니다. 은행에서 20만원을 받으세요.', effect: { type: 'gain', amount: 20 }, tone: 'good' },
  { id: 1, title: '노벨평화상', text: '노벨평화상을 수상했습니다. 상금 30만원을 받으세요.', effect: { type: 'gain', amount: 30 }, tone: 'good' },
  { id: 2, title: '장학금', text: '장학금 혜택을 받았습니다. 10만원을 받으세요.', effect: { type: 'gain', amount: 10 }, tone: 'good' },
  { id: 3, title: '연금 혜택', text: '연금이 지급되었습니다. 5만원을 받으세요.', effect: { type: 'gain', amount: 5 }, tone: 'good' },
  { id: 4, title: '자동차 경주 우승', text: '자동차 경주에서 우승! 상금 10만원을 받으세요.', effect: { type: 'gain', amount: 10 }, tone: 'good' },
  { id: 5, title: '생일 축하', text: '생일을 축하합니다! 모든 플레이어에게서 1만원씩 받으세요.', effect: { type: 'collectAll', amount: 1 }, tone: 'good' },
  { id: 6, title: '해외 유학', text: '해외 유학을 떠납니다. 학비 10만원을 은행에 내세요.', effect: { type: 'pay', amount: 10, to: 'bank' }, tone: 'bad' },
  { id: 7, title: '병원비', text: '병원비 5만원을 은행에 내세요.', effect: { type: 'pay', amount: 5, to: 'bank' }, tone: 'bad' },
  { id: 8, title: '과속 벌금', text: '과속 운전 벌금 5만원을 사회복지기금에 내세요.', effect: { type: 'pay', amount: 5, to: 'fund' }, tone: 'bad' },
  { id: 9, title: '정기 종합소득세', text: '보유 건물에 세금이 부과됩니다. 별장 3만, 빌딩 5만, 호텔 10만원.', effect: { type: 'perBuilding', villa: 3, building: 5, hotel: 10 }, tone: 'bad' },
  { id: 10, title: '건물 수리비', text: '건물 수리비를 내세요. 별장 2만, 빌딩 6만, 호텔 10만원.', effect: { type: 'perBuilding', villa: 2, building: 6, hotel: 10 }, tone: 'bad' },
  { id: 11, title: '반액 대매출', text: '가장 비싼 부동산을 은행에 반값으로 팔아야 합니다.', effect: { type: 'halfSale' }, tone: 'bad' },
  { id: 12, title: '우대권', text: '상대방 땅에 도착했을 때 통행료를 한 번 면제받습니다. (보관 가능)', effect: { type: 'keep', item: 'waiver' }, tone: 'item' },
  { id: 13, title: '무인도 탈출권', text: '무인도에 갇혔을 때 즉시 탈출할 수 있습니다. (보관 가능)', effect: { type: 'keep', item: 'escape' }, tone: 'item' },
  { id: 14, title: '고속도로', text: '출발지까지 고속도로로 이동합니다. 월급을 받으세요.', effect: { type: 'moveTo', tile: 0 }, tone: 'move' },
  { id: 15, title: '관광 여행', text: '제주도로 관광 여행을 떠납니다.', effect: { type: 'moveTo', tile: 5 }, tone: 'move' },
  { id: 16, title: '올림픽 관람', text: '서울로 올림픽을 보러 갑니다.', effect: { type: 'moveTo', tile: 39 }, tone: 'move' },
  { id: 17, title: '부산 여행', text: '부산으로 여행을 떠납니다.', effect: { type: 'moveTo', tile: 25 }, tone: 'move' },
  { id: 18, title: '유람선 여행', text: '퀸 엘리자베스호를 타고 유람선 여행을 떠납니다.', effect: { type: 'moveTo', tile: 28 }, tone: 'move' },
  { id: 19, title: '항공 여행', text: '콩코드 여객기를 타고 여행을 떠납니다.', effect: { type: 'moveTo', tile: 15 }, tone: 'move' },
  { id: 20, title: '우주여행 초청장', text: '우주여행 칸으로 이동합니다.', effect: { type: 'moveTo', tile: 30 }, tone: 'move' },
  { id: 21, title: '폭풍 표류', text: '폭풍을 만나 무인도에 표류합니다.', effect: { type: 'island' }, tone: 'bad' },
  { id: 22, title: '뒤로 두 칸', text: '길을 잘못 들었습니다. 뒤로 두 칸 이동하세요.', effect: { type: 'back', steps: 2 }, tone: 'move' },
  { id: 23, title: '뒤로 세 칸', text: '길을 잘못 들었습니다. 뒤로 세 칸 이동하세요.', effect: { type: 'back', steps: 3 }, tone: 'move' },
  { id: 24, title: '기부 요청', text: '사회복지기금 접수처로 이동합니다.', effect: { type: 'moveTo', tile: 38 }, tone: 'move' },
  { id: 25, title: '세계 일주', text: '세계 일주 초대권! 한 바퀴를 돌아 월급을 받습니다.', effect: { type: 'worldTrip' }, tone: 'good' },
  { id: 26, title: '도쿄 출장', text: '도쿄로 출장을 갑니다.', effect: { type: 'moveTo', tile: 31 }, tone: 'move' },
  { id: 27, title: '우대권', text: '상대방 땅에 도착했을 때 통행료를 한 번 면제받습니다. (보관 가능)', effect: { type: 'keep', item: 'waiver' }, tone: 'item' },
  { id: 28, title: '방범비', text: '방범비 5만원을 은행에 내세요.', effect: { type: 'pay', amount: 5, to: 'bank' }, tone: 'bad' },
  { id: 29, title: '주식 배당금', text: '보유 주식의 배당금 15만원을 받으세요.', effect: { type: 'gain', amount: 15 }, tone: 'good' },
];

export const QUICK_CHATS = [
  '안녕하세요! 👋',
  '잘 부탁해요 🙏',
  '나이스! 👍',
  '아깝다 😭',
  '거래하실래요? 🤝',
  '통행료 감사합니다 💰',
  '빨리빨리~ ⏰',
  'GG 🎉',
];

export function formatMoney(man: number): string {
  const sign = man < 0 ? '-' : '';
  const v = Math.abs(man);
  if (v >= 10000) {
    const eok = Math.floor(v / 10000);
    const rest = v % 10000;
    return `${sign}${eok}억${rest ? ` ${rest.toLocaleString()}만` : ''}`;
  }
  return `${sign}${v.toLocaleString()}만`;
}
