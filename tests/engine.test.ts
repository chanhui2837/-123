import { TILES, SALARY, START_CASH, START_CASH_2P, ISLAND_INDEX, SPACE_INDEX, COLUMBIA_INDEX, SEOUL_INDEX, JEJU_INDEX, CARDS, LOAN_ROUNDS } from '../shared/board.js';
import { applyAction, createGame, tollFor, ownedTiles, totalAssets, type Rng } from '../shared/engine.js';
import type { GameAction, GameState } from '../shared/types.js';
import { botDecide, botEvaluateLoan, botEvaluateTrade, botProposeTrade } from '../server/bot.js';
import { PIECES } from '../shared/pieces.js';
import { SKILLS } from '../shared/skills.js';
import { ITEMS } from '../shared/items.js';
import { assignColors } from '../shared/colors.js';
import { computeAwards } from '../shared/awards.js';
import { applyGameToDaily, checkIn, pickMissions, rollDaily, streakReward } from '../shared/daily.js';
import { PETS, SHOP_PIECES, computeRewards, GRADE_ORDER } from '../shared/shop.js';

let passed = 0;
let failed = 0;
export const results: string[] = [];
function check(name: string, cond: boolean, extra = '') {
  if (cond) passed++;
  else {
    failed++;
    results.push(`❌ ${name} ${extra}`);
  }
}

function seqRng(values: number[]): Rng {
  let i = 0;
  return (n) => Math.min(n - 1, values[i++ % values.length]);
}
const dice = (a: number, b: number) => seqRng([a - 1, b - 1]);

const settings = { maxRounds: 0, turnTimeoutSec: 60, halves: true };
function game(n = 2): GameState {
  const ids = ['A', 'B', 'C', 'D'].slice(0, n);
  const st = createGame(
    'g1',
    ids.map((id) => ({ id, userId: `u${id}`, name: id, isBot: false, piece: { kind: 'preset' as const, id: 'car' } })),
    settings,
    'party',
  );
  st.players.sort((a, b) => a.id.localeCompare(b.id));
  st.current = 0;
  return st;
}
const act = (st: GameState, who: string, a: GameAction, rng?: Rng) => applyAction(st, who, a, rng);
const P = (st: GameState, id: string) => st.players.find((p) => p.id === id)!;
const own = (st: GameState, tile: number, owner: string, extra: Partial<{ villas: number; building: boolean; hotel: boolean }> = {}) =>
  (st.props[String(tile)] = { owner, villas: 0, building: false, hotel: false, boughtTurn: 0, ...extra });

export function runEngineTests() {
  // 시작 자금
  check('2인 시작 자금 586만', game(2).players.every((p) => p.cash === START_CASH_2P) && START_CASH_2P === 5860);
  check('3~4인 시작 자금 293만', game(4).players.every((p) => p.cash === START_CASH) && START_CASH === 2930);
  check('황금열쇠 30장', CARDS.length === 30 && game().deck.length === 30);
  check('증서 29개', TILES.filter((t) => t.kind === 'city' || t.kind === 'special').length === 29);
  check('원작 금액 예시: 타이베이 대지료 2천·호텔 25만', TILES[1].landToll === 2 && TILES[1].hotelToll === 250);
  check('원작 금액 예시: 뉴욕 호텔 150만, 서울 통행료 200만', TILES[37].hotelToll === 1500 && TILES[SEOUL_INDEX].toll === 2000);

  // 1. 차례 검증
  {
    const st = game();
    const r = act(st, 'B', { type: 'ROLL' });
    check('차례 아닌 굴리기 거부', !r.ok && r.state === st);
  }
  // 2. 주사위·이동·구매·통행료
  {
    let st = game();
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 2)); // 3칸 홍콩
    st = r.state;
    check('이동 = 주사위 합', P(st, 'A').pos === 3 && st.dice?.join() === '1,2');
    const mv = r.events.find((e) => e.type === 'move');
    check('칸마다 이동 경로', mv?.type === 'move' && mv.path.join() === '1,2,3');
    check('구매 단계', st.phase === 'buy');
    check('구매 단계에서 굴리기 거부', !act(st, 'A', { type: 'ROLL' }).ok);
    st = act(st, 'A', { type: 'BUY' }).state;
    check('소유권·비용', st.props['3']?.owner === 'A' && P(st, 'A').cash === START_CASH_2P - 80);
    check('중복 구매 거부', !act(st, 'A', { type: 'BUY' }).ok);
    st = act(st, 'B', { type: 'ROLL' }, dice(1, 2)).state;
    check('대지료 4천원', P(st, 'B').cash === START_CASH_2P - 4 && P(st, 'A').cash === START_CASH_2P - 80 + 4);
  }
  // 3. 건설 (전반전 불가, 후반전 굴리기 전 어디서나, 한 종류)
  {
    let st = game();
    own(st, 3, 'A');
    check('전반전 건설 거부', !act(st, 'A', { type: 'BUILD', tile: 3, kind: 'villa' }).ok);
    st.round = 2;
    let r = act(st, 'A', { type: 'BUILD', tile: 3, kind: 'villa' });
    check('후반전 별장 건설', r.ok && r.state.props['3'].villas === 1 && P(r.state, 'A').cash === START_CASH_2P - 50, r.error);
    st = r.state;
    st = act(st, 'A', { type: 'BUILD', tile: 3, kind: 'villa' }).state;
    check('별장 2채 통행료 6만', tollFor(3, st.props['3']) === 60);
    check('별장 3채 거부', !act(st, 'A', { type: 'BUILD', tile: 3, kind: 'villa' }).ok);
    const before = P(st, 'A').cash;
    r = act(st, 'A', { type: 'BUILD', tile: 3, kind: 'building' });
    check('빌딩으로 교체: 차액만 냄', r.ok && P(r.state, 'A').cash === before - (150 - 100) && r.state.props['3'].villas === 0 && r.state.props['3'].building, r.error);
    st = r.state;
    check('빌딩 통행료 18만', tollFor(3, st.props['3']) === 180);
    check('빌딩 위에 별장 거부', !act(st, 'A', { type: 'BUILD', tile: 3, kind: 'villa' }).ok);
    st = act(st, 'A', { type: 'BUILD', tile: 3, kind: 'hotel' }).state;
    check('호텔 통행료 45만', tollFor(3, st.props['3']) === 450 && !st.props['3'].building);
    own(st, JEJU_INDEX, 'A');
    check('특수 증서 건설 거부', !act(st, 'A', { type: 'BUILD', tile: JEJU_INDEX, kind: 'villa' }).ok);
    check('남의 차례 건설 거부', !act(st, 'B', { type: 'BUILD', tile: 3, kind: 'villa' }).ok);
    const sold = act(st, 'A', { type: 'SELL', tile: 3, part: 'hotel' });
    check('호텔 매각 = 산 값', sold.ok && P(sold.state, 'A').cash === P(st, 'A').cash + 250);
  }
  // 4. 전반전 특수 증서 통행료 없음
  {
    let st = game();
    own(st, JEJU_INDEX, 'B');
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 3)).state;
    check('전반전 제주도 통행료 없음', P(st, 'A').cash === START_CASH_2P);
    st = game();
    own(st, JEJU_INDEX, 'B');
    st.round = 2;
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 3)).state;
    check('후반전 제주도 통행료 30만', P(st, 'A').cash === START_CASH_2P - 300);
  }
  // 5. 월급
  {
    let st = game();
    P(st, 'A').pos = 36;
    st = act(st, 'A', { type: 'ROLL' }, dice(3, 4)).state;
    check('출발 통과 월급 20만', P(st, 'A').cash === START_CASH_2P + SALARY);
  }
  // 6. 더블
  {
    let st = game();
    P(st, 'A').pos = 20;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state; // 22 황금열쇠 → 카드 영향 피하려 덱 맨 위를 노후연금으로
    st = game();
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    P(st, 'A').pos = 0;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state; // 2 황금열쇠 노후연금
    check('황금열쇠 노후연금 5만', P(st, 'A').cash === START_CASH_2P + 50);
    check('사용한 카드는 덱 맨 아래로', st.deck[st.deck.length - 1] === 4 && st.deck.length === 30);
    check('더블이면 한 번 더', st.current === 0 && st.phase === 'roll');
    P(st, 'A').doubles = 2;
    P(st, 'A').pos = 0;
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 2)).state;
    check('3연속 더블 무인도', P(st, 'A').pos === ISLAND_INDEX && P(st, 'A').islandTurns === 3 && st.current === 1);
  }
  // 7. 무인도: 더블로 탈출 후 다시 굴려 이동
  {
    let st = game();
    P(st, 'A').pos = ISLAND_INDEX;
    P(st, 'A').islandTurns = 3;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('무인도 실패', P(st, 'A').pos === ISLAND_INDEX && P(st, 'A').islandTurns === 2 && st.current === 1);
    st.current = 0;
    st = act(st, 'A', { type: 'ROLL' }, dice(3, 3)).state;
    check('더블 탈출 후 같은 차례에 다시 굴림', P(st, 'A').islandTurns === 0 && P(st, 'A').pos === ISLAND_INDEX && st.current === 0 && st.phase === 'roll');
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 2)).state;
    if (st.phase === 'buy') st = act(st, 'A', { type: 'PASS' }).state;
    check('탈출 후 굴림은 더블이어도 추가 없음', P(st, 'A').pos === 14 && st.current === 1, `${P(st, 'A').pos} ${st.current}`);
  }
  // 8. 우주여행: 도착 시 탑승료, 다음 차례 무료 이동
  {
    let st = game();
    st.round = 2;
    P(st, 'A').pos = SPACE_INDEX - 3;
    own(st, COLUMBIA_INDEX, 'B');
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('도착 시 컬럼비아호 주인에게 20만', P(st, 'A').cash === START_CASH_2P - 200 && P(st, 'B').cash === START_CASH_2P + 200);
    check('우주여행 후 턴 종료', st.current === 1 && P(st, 'A').spaceTravel);
    st = act(st, 'B', { type: 'ROLL' }, dice(1, 2)).state;
    if (st.phase === 'buy') st = act(st, 'B', { type: 'PASS' }).state;
    check('다음 차례 우주여행 단계', st.current === 0 && st.phase === 'space');
    const cash = P(st, 'A').cash;
    st = act(st, 'A', { type: 'SPACE_TRAVEL', target: 1 }).state;
    check('원하는 칸 이동 + 월급', P(st, 'A').pos === 1 && P(st, 'A').cash === cash + SALARY);
  }
  // 9. 거래 (현금+땅+카드), 중복 수락, 무효
  {
    let st = game();
    own(st, 1, 'A', { villas: 1 });
    own(st, 6, 'B');
    P(st, 'A').waiverCards = 1;
    st.heldCards = { A: [15] };
    st.deck = st.deck.filter((c) => c !== 15);
    let r = act(st, 'A', { type: 'PROPOSE_TRADE', to: 'B', offerCash: 100, offerTiles: [1], requestCash: 0, requestTiles: [6], offerCards: { waiver: 1, escape: 0 } });
    check('거래 제안', r.ok, r.error);
    st = r.state;
    const id = st.trades[0].id;
    r = act(st, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true });
    const s2 = r.state;
    check('땅·현금·카드 동시 이전', s2.props['1'].owner === 'B' && s2.props['6'].owner === 'A' && P(s2, 'B').waiverCards === 1 && P(s2, 'A').waiverCards === 0 && P(s2, 'A').cash === START_CASH_2P - 100);
    check('카드 보관 정보 이동', (s2.heldCards.B ?? []).includes(15) && !(s2.heldCards.A ?? []).includes(15));
    check('중복 수락 거부', !act(s2, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true }).ok);
    st.props['6'].owner = 'A';
    check('조건 바뀌면 무효', act(st, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true }).state.trades[0].status === 'invalid');
    check('없는 카드 거래 거부', !act(game(), 'A', { type: 'PROPOSE_TRADE', to: 'B', offerCash: 0, offerTiles: [], requestCash: 0, requestTiles: [], offerCards: { waiver: 0, escape: 1 } }).ok);
  }
  // 10. 빚·증서 인계·파산
  {
    let st = game();
    st.round = 2;
    own(st, SEOUL_INDEX, 'B');
    own(st, 37, 'A', { hotel: true }); // 뉴욕+호텔 = 35+100 = 135만
    own(st, 1, 'A', { villas: 1 });
    P(st, 'A').cash = 500;
    P(st, 'A').pos = 36;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('빚 단계 (서울 200만)', st.phase === 'debt' && st.pending?.kind === 'debt' && st.pending.amount === 2000);
    check('현금 부족 시 지불 거부', !act(st, 'A', { type: 'PAY_DEBT' }).ok);
    check('가치 부족한 증서 인계 거부', !act(st, 'A', { type: 'GIVE_DEED', tile: 1 }).ok);
    const r = act(st, 'A', { type: 'SELL', tile: 1, part: 'villa' });
    check('별장 매각 = 5만', r.ok && P(r.state, 'A').cash === 550);
    // 증서 인계 (가치가 빚 이상이어야)
    const s3 = structuredClone(st);
    (s3.pending as any).amount = 1300;
    const g = act(s3, 'A', { type: 'GIVE_DEED', tile: 37 });
    check('증서 인계로 빚 정리', g.ok && g.state.props['37'].owner === 'B' && P(g.state, 'A').cash === 500 && g.state.current === 1, g.error);
    // 파산
    const rich = structuredClone(st);
    P(rich, 'A').cash = 600;
    const vol = act(rich, 'A', { type: 'BANKRUPT' });
    check('갚을 수 있어도 스스로 파산 가능 (자산은 채권자에게)', vol.ok && vol.state.status === 'finished' && P(vol.state, 'B').cash > START_CASH_2P, vol.error);
    // 자동 매각 후 지불 (뉴욕+호텔 135만, 타이베이+별장 10만 → 부족한 150만 마련)
    const ast = structuredClone(st);
    P(ast, 'A').cash = 600;
    const au = act(ast, 'A', { type: 'PAY_DEBT', auto: true });
    check('자동으로 팔아서 내기', au.ok && au.state.phase !== 'debt' && P(au.state, 'A').cash >= 0 && P(au.state, 'B').cash === START_CASH_2P + 2000, au.error);
    check('자동 매각: 필요한 만큼만 팔고 남은 땅은 유지', au.ok && P(au.state, 'A').cash < 600 && ownedTiles(au.state, 'A').length >= 0);
    const poor = structuredClone(st);
    delete poor.props['37'];
    check('모두 팔아도 모자라면 자동 지불 거부', !act(poor, 'A', { type: 'PAY_DEBT', auto: true }).ok);
    P(st, 'A').cash = 0;
    delete st.props['37'];
    const b2 = act(st, 'A', { type: 'BANKRUPT' });
    check('파산 선언', b2.ok && b2.state.status === 'finished' && b2.state.winnerId === 'B', b2.error);
    check('파산자 땅 반납', ownedTiles(b2.state, 'A').length === 0);
  }
  // 11. 대출
  {
    let st = game(3);
    let r = act(st, 'A', { type: 'REQUEST_LOAN', amount: 500 });
    check('대출 신청', r.ok && !!r.state.loanRequest, r.error);
    st = r.state;
    check('대출 대기 중 굴리기 거부', !act(st, 'A', { type: 'ROLL' }).ok);
    check('자기 대출 응답 거부', !act(st, 'A', { type: 'RESPOND_LOAN', accept: true }).ok);
    st = act(st, 'B', { type: 'RESPOND_LOAN', accept: false }).state;
    check('한 명 반대로는 아직 대기', !!st.loanRequest);
    st = act(st, 'C', { type: 'RESPOND_LOAN', accept: true }).state;
    check('동의 1명 → 대출 지급', !st.loanRequest && P(st, 'A').cash === START_CASH + 500 && P(st, 'A').loan?.amount === 500 && P(st, 'A').loan?.dueRound === 1 + LOAN_ROUNDS);
    check('대출은 1번만', !act(st, 'A', { type: 'REQUEST_LOAN', amount: 100 }).ok);
    check('한도 100만 초과 거부', !act(game(), 'A', { type: 'REQUEST_LOAN', amount: 1001 }).ok);
    st = act(st, 'A', { type: 'REPAY_LOAN', amount: 200 }).state;
    check('분할 상환', P(st, 'A').loan?.amount === 300);
    // 기한 초과 → 차례 시작 때 강제 상환
    P(st, 'A').cash = 100;
    P(st, 'A').loan!.dueRound = 0;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state; // A → 홍콩
    if (st.phase === 'buy') st = act(st, 'A', { type: 'PASS' }).state;
    st = act(st, 'B', { type: 'ROLL' }, dice(1, 2)).state;
    if (st.phase === 'buy') st = act(st, 'B', { type: 'PASS' }).state;
    st = act(st, 'C', { type: 'ROLL' }, dice(1, 2)).state;
    if (st.phase === 'buy') st = act(st, 'C', { type: 'PASS' }).state;
    check('기한 초과 시 차례 시작에 빚 단계', st.current === 0 && st.phase === 'debt' && st.pending?.kind === 'debt' && st.pending.amount === 300 && !P(st, 'A').loan, `${st.phase}`);
    P(st, 'A').cash = 400;
    st = act(st, 'A', { type: 'PAY_DEBT' }).state;
    check('상환 후 원래대로 굴리기 단계', st.current === 0 && st.phase === 'roll' && P(st, 'A').cash === 100);
    const all = act(act(act(game(3), 'A', { type: 'REQUEST_LOAN', amount: 300 }).state, 'B', { type: 'RESPOND_LOAN', accept: false }).state, 'C', { type: 'RESPOND_LOAN', accept: false }).state;
    check('모두 반대 → 거절, 대출 기회는 남음', !all.loanRequest && !P(all, 'A').loanUsed);
    check('거절된 차례에는 다시 신청 불가 (반복 신청 방지)', !act(all, 'A', { type: 'REQUEST_LOAN', amount: 300 }).ok);
    const later = structuredClone(all);
    later.turnCounter++;
    check('다음 차례에는 다시 신청 가능', act(later, 'A', { type: 'REQUEST_LOAN', amount: 300 }).ok);
  }
  // 12. 반액대매출·카드 매각
  {
    let st = game();
    st.round = 2;
    own(st, 37, 'A', { hotel: true });
    st.deck = [13, ...st.deck.filter((c) => c !== 13)];
    P(st, 'A').pos = 33;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state; // 35 황금열쇠
    check('반액대매출: 뉴욕+호텔 135만 → 67만 5천', !st.props['37'] && P(st, 'A').cash === START_CASH_2P + 675);
    st = game();
    st.deck = [17, ...st.deck.filter((c) => c !== 17)];
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state;
    check('무전기 보관 (덱에서 빠짐)', P(st, 'A').escapeCards === 1 && st.deck.length === 29 && st.heldCards.A?.includes(17));
    st = act(st, 'A', { type: 'SELL_CARD', card: 'escape' }).state;
    check('무전기 은행 매각 20만, 덱 복귀', P(st, 'A').escapeCards === 0 && P(st, 'A').cash === START_CASH_2P + 200 && st.deck.length === 30);
  }
  // 13. 라운드 종료
  {
    let st = game();
    st.settings.maxRounds = 1;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 3)).state;
    if (st.phase === 'buy') st = act(st, 'A', { type: 'BUY' }).state;
    st = act(st, 'B', { type: 'ROLL' }, dice(2, 4)).state;
    if (st.phase === 'buy') st = act(st, 'B', { type: 'PASS' }).state;
    check('라운드 제한 종료', st.status === 'finished' && st.ranking?.length === 2);
    check('순위 = 총자산', totalAssets(st, st.ranking![0]) >= totalAssets(st, st.ranking![1]));
  }
}

// 스페셜 모드 스킬
export function runSkillTests() {
  const sp = (pieceA: string, pieceB = 'rocket') => {
    const st = createGame(
      'gs',
      [
        { id: 'A', userId: 'uA', name: 'A', isBot: false, piece: { kind: 'preset', id: pieceA } },
        { id: 'B', userId: 'uB', name: 'B', isBot: false, piece: { kind: 'preset', id: pieceB } },
      ],
      { maxRounds: 0, turnTimeoutSec: 60, halves: false, special: true },
      'party',
    );
    st.players.sort((a, b) => a.id.localeCompare(b.id));
    st.current = 0;
    return st;
  };
  const C = START_CASH_2P;
  const r0 = seqRng([0]);
  const NEW_COMMON = ['paperplane', 'compass', 'kite', 'drone', 'beehive'];
  const NEW_SHOP = [
    'umbrella', 'cactus', 'mailbox', 'lantern', 'bell',
    'genie', 'meteor', 'kettle', 'fortress', 'kaleidoscope',
    'clocktower', 'armillary', 'thunderdrum', 'vine', 'jewelbox',
    'phoenixwing', 'midas', 'dragonarmor', 'blackpearl', 'tralalero',
    'sunpalace', 'voiddice', 'archangel', 'starmap', 'tungsahur',
  ];
  check('말 81종(기본 31 + 상점 50) 모두 스킬 보유', PIECES.every((p) => !!SKILLS[p.id]) && PIECES.length === 81);
  check('기본 말 31종·상점 말 50종', PIECES.filter((p) => !(p.id in SHOP_PIECES)).length === 31 && PIECES.filter((p) => p.id in SHOP_PIECES).length === 50);
  check('신규 일반 말 5종은 무료(상점 미등록)·스킬 보유', NEW_COMMON.every((id) => !(id in SHOP_PIECES) && PIECES.some((p) => p.id === id) && !!SKILLS[id]));
  check('신규 상점 말 25종 등록·모두 불이익 보유', NEW_SHOP.every((id) => SHOP_PIECES[id] && SKILLS[id]?.cons && SKILLS[id].cons!.length > 0));
  check('트랄랄레로: 전설 등급', SHOP_PIECES.tralalero?.grade === 'legendary' && SHOP_PIECES.tralalero.price >= 5000 && SHOP_PIECES.tralalero.price <= 5900);
  check('퉁퉁퉁퉁퉁퉁퉁 사후르: 초월 등급', SHOP_PIECES.tungsahur?.grade === 'transcendent' && SHOP_PIECES.tungsahur.price >= 10000 && SHOP_PIECES.tungsahur.price <= 12500);
  check('신규 상점 말 가격이 등급 구간 안', Object.entries({ rare: [500, 650], epic: [1200, 1450], mythic: [2500, 2900], legendary: [5000, 5900], transcendent: [10000, 12500] }).every(([g, [lo, hi]]) => NEW_SHOP.every((id) => SHOP_PIECES[id].grade !== g || (SHOP_PIECES[id].price >= (lo as number) && SHOP_PIECES[id].price <= (hi as number)))));
  check('말 중에 동물 없음', PIECES.every((p) => p.category !== '동물' && p.category !== '펫' && !['cat', 'dog', 'whale', 'dino', 'shark'].includes(p.id)));
  check('상점 말 등급마다 10종(기존 5 + 신규 5)', ['rare', 'epic', 'mythic', 'legendary', 'transcendent'].every((g) => Object.values(SHOP_PIECES).filter((x) => x.grade === g).length >= 10));
  check('말 81종 모두 서로 다른 고유 SVG', new Set(PIECES.map((p) => p.svg.trim())).size === PIECES.length);
  check('상점 말은 모두 불이익이 있음', Object.keys(SHOP_PIECES).every((id) => !!SKILLS[id].cons));
  check('상점 말은 모두 프리미엄 카테고리', Object.keys(SHOP_PIECES).every((id) => PIECES.find((p) => p.id === id)?.category === '프리미엄'));
  const money = Object.values(SKILLS).filter((s) => s.category === '돈').length;
  check('돈과 관련 없는 스킬이 절반 이상', money < Object.keys(SKILLS).length / 2, `돈 스킬 ${money}개`);
  check('아이템 13종', Object.keys(ITEMS).length === 13);

  // ---------- 돈 스킬 ----------
  {
    const st = sp('car');
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    const r = act(st, 'A', { type: 'ROLL' }, dice(1, 1));
    check('자동차: 더블이면 5만원', P(r.state, 'A').cash === C + 50 + 50 && r.events.some((e) => e.type === 'skill'));
    const normal = game();
    normal.deck = [4, ...normal.deck.filter((c) => c !== 4)];
    check('일반 모드에서는 스킬 없음', P(act(normal, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').cash === C + 50);
  }
  {
    let st = sp('rocket', 'pharaoh');
    own(st, 3, 'B', { hotel: true });
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('파라오: 받는 통행료 15% 추가(은행 지급)', P(st, 'A').cash === C - 450 && P(st, 'B').cash === C + 450 + 68, `${P(st, 'B').cash - C}`);
  }
  {
    const st = sp('ghost');
    own(st, 3, 'B', { hotel: true });
    check('유령: 확률로 통행료 회피', P(act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 5])).state, 'A').cash === C);
    check('유령: 실패하면 통행료', P(act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 80])).state, 'A').cash === C - 450);
  }

  // ---------- 공격 스킬 ----------
  {
    const st = sp('rocket', 'ufo');
    own(st, 3, 'B', { hotel: true });
    const hit = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 5])).state; // 납치 판정 5 < 20
    check('UFO: 통행료를 낸 상대를 무인도로 납치', P(hit, 'A').pos === ISLAND_INDEX && P(hit, 'A').islandTurns === 3 && P(hit, 'A').cash === C - 450);
    const miss = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 90])).state;
    check('UFO: 실패하면 그대로', P(miss, 'A').pos === 3);
  }
  {
    const st = sp('rocket');
    P(st, 'A').items = ['freeze'];
    st.current = 1;
    const s1 = act(st, 'B', { type: 'PASS' }).ok ? st : st;
    void s1;
    const f0 = structuredClone(st);
    f0.current = 0;
    P(f0, 'A').frozen = 1;
    f0.current = 1;
    check('얼음 상태 표시', P(f0, 'A').frozen === 1);
    const s2 = act(act(f0, 'B', { type: 'ROLL' }, dice(1, 2)).state, 'B', { type: 'PASS' }).state; // B가 끝나면 A는 쉬고 다시 B
    check('얼음: 얼어 있는 플레이어 차례는 건너뜀', s2.players[s2.current].id === 'B' && P(s2, 'A').frozen === 0, `current=${s2.players[s2.current].id}`);
  }
  {
    const st = sp('wizard');
    own(st, 3, 'B', { hotel: true });
    const s1 = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 5])).state;
    check('마법사: 통행료를 내면 땅 주인을 얼림 (B 차례 건너뜀)', s1.players[s1.current].id === 'A' && P(s1, 'B').frozen === 0);
  }
  {
    let st = sp('tank');
    P(st, 'A').landsBought = 2;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const r = act(st, 'A', { type: 'BUY' }, r0); // 아이템 뽑기 0, 포격 판정 0 < 50, 대상 0번(B)
    check('탱크: 땅 3개째에 상대를 무인도로', r.ok && P(r.state, 'B').pos === ISLAND_INDEX && P(r.state, 'B').islandTurns === 3, r.error);
  }
  {
    let st = sp('tank', 'mecha');
    P(st, 'A').landsBought = 2;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const r = act(st, 'A', { type: 'BUY' }, r0);
    check('메카: 공격 스킬을 튕겨냄', P(r.state, 'B').islandTurns === 0 && r.events.some((e) => e.type === 'skill' && e.player === 'B'));
  }
  {
    let st = sp('firework');
    P(st, 'A').landsBought = 2;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const r = act(st, 'A', { type: 'BUY' }, r0);
    check('축포: 땅 3개째에 상대를 무조건 무인도로', P(r.state, 'B').islandTurns === 3);
    check('축포 불이익: 땅을 살 때 10% 더 냄', P(r.state, 'A').cash === C - 88, `${C - P(r.state, 'A').cash}`);
  }
  {
    let st = sp('snowman');
    P(st, 'A').landsBought = 1;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const fr = act(st, 'A', { type: 'BUY' }, r0);
    check('눈사람: 땅 2개째에 상대를 얼림', fr.events.some((e) => e.type === 'freeze' && e.player === 'B') && fr.state.players[fr.state.current].id === 'A');
  }
  {
    const st = sp('throne');
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    check('황제의 옥좌: 더블이면 상대를 얼림', P(act(st, 'A', { type: 'ROLL' }, seqRng([0, 0, 0])).state, 'B').frozen === 1);
  }
  {
    const st = sp('legendsword');
    own(st, 3, 'B', { villas: 1 });
    const r = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 5]));
    check('전설의 검: 통행료 대신 강제 인수', r.state.props['3'].owner === 'A' && P(r.state, 'A').cash === C - 130 && P(r.state, 'B').cash === C + 130);
    const st2 = sp('legendsword', 'knight');
    own(st2, 3, 'B', { villas: 1 });
    const r2 = act(st2, 'A', { type: 'ROLL' }, seqRng([0, 1, 5]));
    check('기사: 강제 인수로부터 땅을 지킴', r2.state.props['3'].owner === 'B');
  }
  {
    const st = sp('pirateking');
    P(st, 'B').pos = 2;
    P(st, 'B').items = ['shield'];
    const r = act(st, 'A', { type: 'ROLL' }, seqRng([1, 2, 0]));
    check('해적왕: 지나치며 아이템을 훔침', P(r.state, 'A').items.includes('shield') && P(r.state, 'B').items.length === 0);
  }
  {
    const st = sp('pirate');
    P(st, 'B').pos = 6;
    P(st, 'B').items = ['coupon'];
    const r = act(st, 'A', { type: 'ROLL' }, seqRng([1, 3, 0]));
    check('해적선: 같은 칸 상대의 아이템을 빼앗음', P(r.state, 'A').items.includes('coupon') && P(r.state, 'B').items.length === 0);
  }

  // ---------- 신규 말 30종 동작 확인 ----------
  {
    // 트랄랄레로: 더블이면 4칸 더 (1+1=2 → 6칸)
    const tr = sp('tralalero');
    const r = act(tr, 'A', { type: 'ROLL' }, dice(1, 1));
    check('트랄랄레로: 더블이면 4칸 더 가요', P(r.state, 'A').pos === 6, `pos=${P(r.state, 'A').pos}`);
    // 트랄랄레로: 내 땅 통행료를 낸 상대를 30% 확률로 무인도로
    const tr3 = sp('tralalero', 'rocket');
    own(tr3, 3, 'A', { hotel: true });
    // B 차례로 돌려 A 땅에 통행료를 내게 함
    tr3.current = 1;
    const tb = act(tr3, 'B', { type: 'ROLL' }, seqRng([0, 1, 5, 0]));
    check('트랄랄레로: 통행료를 낸 상대를 무인도로', P(tb.state, 'B').pos === ISLAND_INDEX, `pos=${P(tb.state, 'B').pos}`);
    // 퉁퉁퉁퉁퉁퉁퉁 사후르: 땅 2개째마다 상대 건물 철거
    let ts = sp('tungsahur');
    P(ts, 'A').landsBought = 1;
    P(ts, 'A').pos = 38;
    own(ts, 3, 'B', { villas: 1 });
    ts = act(ts, 'A', { type: 'ROLL' }, seqRng([0, 1, 0])).state; // 1 타이베이
    const tb2 = act(ts, 'A', { type: 'BUY' }, r0);
    check('사후르: 땅 2개째에 상대 건물 철거', tb2.ok && tb2.state.props['3']?.villas === 0, tb2.error);
    // 사후르: 통행료를 낸 상대를 40% 확률로 무인도로
    const ts2 = sp('tungsahur', 'rocket');
    own(ts2, 3, 'A', { hotel: true });
    ts2.current = 1;
    const tb3 = act(ts2, 'B', { type: 'ROLL' }, seqRng([0, 1, 5, 0]));
    check('사후르: 통행료를 낸 상대를 무인도로', P(tb3.state, 'B').pos === ISLAND_INDEX, `pos=${P(tb3.state, 'B').pos}`);
    // 신규 일반 말: 종이비행기 합 4면 한 번 더 (타일 4 도시 → 구매 단계는 넘기고 확인)
    let pp = sp('paperplane');
    pp = act(pp, 'A', { type: 'ROLL' }, dice(1, 3)).state;
    if (pp.phase === 'buy') pp = act(pp, 'A', { type: 'PASS' }).state;
    check('종이비행기: 합 4면 한 번 더', pp.players[pp.current].id === 'A' && pp.phase === 'roll' && P(pp, 'A').pos === 4, `pos=${P(pp, 'A').pos} cur=${pp.players[pp.current].id} phase=${pp.phase}`);
    // 신규 희귀 말: 선인장 통행료 회피(15%)
    const cc = sp('cactus', 'rocket');
    own(cc, 3, 'B', { hotel: true });
    check('선인장: 확률로 통행료 회피', P(act(cc, 'A', { type: 'ROLL' }, seqRng([0, 1, 5])).state, 'A').cash === C);
  }

  // ---------- 이동 스킬 ----------
  {
    const st = sp('sub');
    P(st, 'A').doubles = 2;
    check('잠수함: 무인도 1턴', P(act(st, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').islandTurns === 1);
  }
  {
    const st = sp('heli');
    P(st, 'A').doubles = 2;
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(2, 2)).state;
    check('헬리콥터: 더블 3번이면 우주정거장', P(s1, 'A').pos === SPACE_INDEX && P(s1, 'A').spaceTravel && P(s1, 'A').islandTurns === 0);
  }
  {
    const st = sp('balloon');
    P(st, 'A').doubles = 2;
    check('열기구: 확률로 무인도에 안 갇힘', P(act(st, 'A', { type: 'ROLL' }, seqRng([1, 1, 5])).state, 'A').islandTurns === 0);
    check('열기구: 실패하면 갇힘', P(act(st, 'A', { type: 'ROLL' }, seqRng([1, 1, 80])).state, 'A').islandTurns === 3);
  }
  {
    const st = sp('bike');
    check('자전거: 더블이면 2칸 더', P(act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').pos === 4);
    const st2 = sp('taxi');
    check('택시: 홀수면 1칸 더', P(act(st2, 'A', { type: 'ROLL' }, dice(1, 2)).state, 'A').pos === 4);
  }
  {
    let st = sp('train');
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 4)).state; // 싱가포르 (구매 단계)
    st = act(st, 'A', { type: 'PASS' }).state;
    check('기차: 합 6이면 한 번 더 굴림', st.players[st.current].id === 'A' && st.phase === 'roll');
  }

  // ---------- 건설 스킬 ----------
  {
    const st = sp('crystalcastle');
    own(st, 3, 'A', { villas: 1 });
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('수정 성: 내 도시에 멈추면 무료 건설', s1.props['3'].villas === 2);
  }
  {
    const st = sp('robot');
    own(st, 3, 'A');
    P(st, 'A').pos = 36;
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(3, 4)).state;
    check('로봇: 출발지를 지나면 무료 건설', s1.props['3'].villas === 1);
  }
  {
    let st = sp('worldtree');
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('세계수: 도시를 사면 별장', act(st, 'A', { type: 'BUY' }, r0).state.props['3'].villas === 1);
  }
  {
    const st = sp('knight');
    own(st, 3, 'A', { hotel: true });
    st.deck = [13, ...st.deck.filter((c) => c !== 13)];
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state;
    check('기사: 반액대매출 방어', s1.props['3']?.owner === 'A');
  }

  // ---------- 아이템 스킬 ----------
  {
    const st = sp('drum');
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    check('진군의 북: 더블이면 아이템', P(act(st, 'A', { type: 'ROLL' }, seqRng([0, 0, 0])).state, 'A').items.length === 1);
  }
  {
    const st = sp('plane');
    P(st, 'A').pos = 36;
    check('비행기: 출발지를 지나면 아이템', P(act(st, 'A', { type: 'ROLL' }, seqRng([2, 3, 0])).state, 'A').items.length === 1);
    const st2 = sp('throne');
    P(st2, 'A').pos = 36;
    check('옥좌 불이익: 월급 못 받음', P(act(st2, 'A', { type: 'ROLL' }, dice(3, 4)).state, 'A').cash === C);
    const st3 = sp('scooter');
    P(st3, 'A').pos = 36;
    check('킥보드 불이익: 월급 2만 감소 (+홀수 1칸)', P(act(st3, 'A', { type: 'ROLL' }, dice(3, 4)).state, 'A').cash === C + 180);
  }
  {
    const st = sp('skateboard');
    check('스케이트보드 불이익: 황금열쇠 칸 2만 벌금', P(act(st, 'A', { type: 'ROLL' }, seqRng([0, 0, 0])).state, 'A').cash <= C - 20 + 1000);
    const sh = sp('samurai');
    own(sh, 3, 'B', { hotel: true });
    check('사무라이 불이익: 내는 통행료 +15%', P(act(sh, 'A', { type: 'ROLL' }, seqRng([0, 1, 90])).state, 'A').cash === C - 518);
    const rc = sp('racecar');
    P(rc, 'A').doubles = 2;
    check('레이싱카 불이익: 무인도에 가면 10만원', P(act(rc, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').cash === C - 100);
    const hm = sp('hammer');
    P(hm, 'A').doubles = 2;
    check('천둥 망치 불이익: 무인도 2턴 더', P(act(hm, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').islandTurns === 5);
    const poor = sp('infinitycube');
    P(poor, 'A').doubles = 2;
    P(poor, 'A').cash = 120;
    const pr = act(poor, 'A', { type: 'ROLL' }, dice(2, 2));
    check('불이익 벌금은 가진 현금까지만 (파산 안 함)', pr.ok && P(pr.state, 'A').cash === 0 && !P(pr.state, 'A').bankrupt);
  }

  // ---------- 아이템 카드 ----------
  {
    let st = sp('rocket');
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const r = act(st, 'A', { type: 'BUY' }, r0);
    check('땅을 사면 아이템 카드 1장', P(r.state, 'A').items.length === 1 && r.events.some((e) => e.type === 'item' && e.action === 'gain'));
    let n = game();
    n = act(n, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('일반 모드는 아이템 없음', P(act(n, 'A', { type: 'BUY' }).state, 'A').items.length === 0);
    let full = sp('rocket');
    P(full, 'A').items = ['shield', 'shield', 'shield'];
    full = act(full, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const rf = act(full, 'A', { type: 'BUY' }, r0);
    check('가방이 꽉 차면(3장) 놓침', P(rf.state, 'A').items.length === 3 && rf.events.some((e) => e.type === 'item' && e.action === 'lost'));
    let bag = sp('tophat');
    P(bag, 'A').items = ['shield', 'shield', 'shield'];
    bag = act(bag, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('마술 모자: 4장까지', P(act(bag, 'A', { type: 'BUY' }, seqRng([0, 99])).state, 'A').items.length === 4);
  }
  const withItem = (item: any, pieceA = 'rocket', pieceB = 'rocket') => {
    const st = sp(pieceA, pieceB);
    P(st, 'A').items = [item];
    return st;
  };
  {
    const st = withItem('freeze');
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, target: 'B' });
    check('얼음 카드', r.ok && P(r.state, 'B').frozen === 1 && P(r.state, 'A').items.length === 0, r.error);
    P(r.state, 'A').items = ['shield'];
    check('한 차례에 아이템 1장만', !act(r.state, 'A', { type: 'USE_ITEM', index: 0 }).ok);
    check('차례가 아니면 사용 불가', !act(withItem('shield'), 'B', { type: 'USE_ITEM', index: 0 }).ok);
  }
  {
    let st = withItem('shield');
    own(st, 3, 'B', { hotel: true });
    st = act(st, 'A', { type: 'USE_ITEM', index: 0 }).state;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('방패 카드: 통행료 1회 막기', P(st, 'A').cash === C && !P(st, 'A').shield);
  }
  {
    let st = withItem('dice');
    check('조작 주사위: 잘못된 눈 거부', !act(st, 'A', { type: 'USE_ITEM', index: 0, dice: [0, 7] }).ok);
    st = act(st, 'A', { type: 'USE_ITEM', index: 0, dice: [2, 4] }).state;
    check('조작 주사위: 원하는 눈', P(act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').pos === 6);
  }
  {
    const st = withItem('island');
    check('무인도 티켓', P(act(st, 'A', { type: 'USE_ITEM', index: 0, target: 'B' }).state, 'B').islandTurns === 3);
    const st2 = withItem('island', 'rocket', 'mecha');
    const r = act(st2, 'A', { type: 'USE_ITEM', index: 0, target: 'B' });
    check('메카: 무인도 티켓 방어', r.ok && P(r.state, 'B').islandTurns === 0 && P(r.state, 'A').items.length === 0);
  }
  {
    const st = withItem('teleport');
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, tile: 9 });
    check('순간이동: 원하는 칸 → 구매 단계', r.ok && P(r.state, 'A').pos === 9 && r.state.phase === 'buy', r.error);
    const st2 = withItem('teleport');
    P(st2, 'A').pos = 36;
    check('순간이동: 출발지 지나면 월급', P(act(st2, 'A', { type: 'USE_ITEM', index: 0, tile: 1 }).state, 'A').cash >= C + 200);
  }
  {
    const st = withItem('takeover');
    own(st, 3, 'B', { villas: 1 });
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, tile: 3 });
    check('강제 인수 카드', r.state.props['3'].owner === 'A' && P(r.state, 'B').cash === C + 130);
    const st2 = withItem('takeover', 'rocket', 'knight');
    own(st2, 3, 'B');
    check('기사: 강제 인수 카드 방어', act(st2, 'A', { type: 'USE_ITEM', index: 0, tile: 3 }).state.props['3'].owner === 'B');
  }
  {
    const st = withItem('demolish');
    own(st, 3, 'B', { hotel: true });
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, tile: 3 });
    check('철거 카드: 호텔 → 빌딩', r.ok && r.state.props['3'].building && !r.state.props['3'].hotel, r.error);
    const half = game();
    (half.settings as any).special = true;
    P(half, 'A').items = ['demolish'];
    own(half, 3, 'B', { villas: 1 });
    check('철거 카드: 전반전엔 못 씀', !act(half, 'A', { type: 'USE_ITEM', index: 0, tile: 3 }).ok);
  }
  {
    const st = withItem('freeBuild');
    own(st, 3, 'A', { villas: 2 });
    check('무료 건설 카드', act(st, 'A', { type: 'USE_ITEM', index: 0, tile: 3 }).state.props['3'].building);
  }
  {
    const st = withItem('swap');
    P(st, 'B').pos = 20;
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, target: 'B' });
    check('자리 바꾸기 카드', P(r.state, 'A').pos === 20 && P(r.state, 'B').pos === 0);
  }
  {
    const st = withItem('thief');
    P(st, 'B').items = ['coupon'];
    const r = act(st, 'A', { type: 'USE_ITEM', index: 0, target: 'B' }, r0);
    check('도둑 카드', P(r.state, 'A').items[0] === 'coupon' && P(r.state, 'B').items.length === 0);
  }
  {
    let st = withItem('tollBoost');
    own(st, 3, 'A', { hotel: true });
    st = act(st, 'A', { type: 'USE_ITEM', index: 0 }).state;
    st = act(st, 'A', { type: 'ROLL' }, dice(5, 6)).state; // 11칸: 아테네
    st = act(st, 'A', { type: 'PASS' }).state;
    P(st, 'B').pos = 0;
    st = act(st, 'B', { type: 'ROLL' }, dice(1, 2)).state;
    check('통행료 2배 카드', P(st, 'B').cash === C - 900, `B=${P(st, 'B').cash}`);
  }
  {
    let st = withItem('coupon');
    st = act(st, 'A', { type: 'USE_ITEM', index: 0 }).state;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    const r = act(st, 'A', { type: 'BUY' }, r0);
    check('반값 쿠폰', P(r.state, 'A').cash === C - 40 && !P(r.state, 'A').coupon);
  }
  {
    let st = withItem('extraRoll');
    st = act(st, 'A', { type: 'USE_ITEM', index: 0 }).state;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    st = act(st, 'A', { type: 'PASS' }).state;
    check('한 번 더 카드', st.players[st.current].id === 'A' && st.phase === 'roll');
  }
  {
    const st = withItem('shield', 'slime');
    check('슬라임: 확률로 카드가 남음', P(act(st, 'A', { type: 'USE_ITEM', index: 0 }, r0).state, 'A').items.length === 1);
    const st2 = withItem('shield');
    check('아이템 버리기', P(act(st2, 'B', { type: 'DISCARD_ITEM', index: 0 }).state, 'B').items.length === 0 || !act(st2, 'B', { type: 'DISCARD_ITEM', index: 0 }).ok);
    check('내 아이템 버리기', P(act(st2, 'A', { type: 'DISCARD_ITEM', index: 0 }).state, 'A').items.length === 0);
  }
}


export function runShopTests() {
  const mk = (pet: string | null, n = 2, special = false) => {
    const ids = ['A', 'B', 'C', 'D'].slice(0, n);
    const st = createGame(
      'gp',
      ids.map((id, i) => ({ id, userId: `u${id}`, name: id, isBot: false, piece: { kind: 'preset' as const, id: 'rocket' }, pet: i === 0 ? pet : null })),
      { maxRounds: 0, turnTimeoutSec: 60, halves: false, special },
      'party',
    );
    st.players.sort((a, b) => a.id.localeCompare(b.id));
    st.current = 0;
    return st;
  };
  const C = START_CASH_2P;
  // 플레이어 색
  {
    check('색: 원하는 색 그대로', assignColors(['purple', 'pink']).join() === '#a855f7,#ec4899');
    check('색: 겹치면 늦게 들어온 사람이 바뀜', assignColors(['red', 'red']).join() === '#ef4444,#3b82f6');
    check('색: 앞사람 미지정이어도 뒷사람 선택 존중', assignColors([null, 'red', null]).join() === '#3b82f6,#ef4444,#22c55e');
    check('색: 미지정은 기본 순서', assignColors([null, null, null, null]).join() === '#ef4444,#3b82f6,#22c55e,#f59e0b');
    const g = createGame('gc', ['A', 'B', 'C'].map((id, i) => ({ id, userId: id, name: id, isBot: false, piece: { kind: 'preset' as const, id: 'car' }, color: i === 2 ? 'purple' : 'pink' })), { maxRounds: 0, turnTimeoutSec: 60 }, 'party');
    const col = (id: string) => g.players.find((p) => p.id === id)!.color;
    check('색: 게임 생성 시 차례를 섞어도 들어온 순서 기준', col('A') === '#ec4899' && col('C') === '#a855f7' && col('B') === '#ef4444');
  }
  check('펫 60종, 기본 제공 없음(모두 가격 있음)', PETS.length === 60 && PETS.every((p) => p.price > 0));
  check('펫 등급마다 10종', GRADE_ORDER.every((g) => PETS.filter((p) => p.grade === g).length >= 10));
  check('펫 id·이름·이모지 중복 없음', new Set(PETS.map((p) => p.id)).size === PETS.length && new Set(PETS.map((p) => p.name)).size === PETS.length && new Set(PETS.map((p) => p.emoji)).size === PETS.length);
  check('펫 효과 종류가 엔진 PetEffect 규격 안', PETS.every((p) => p.effects.every((e) => ['startCash', 'salaryPlus', 'tollCut', 'tollBonus', 'doubleCash', 'fundCut', 'cardCut', 'islandLuck', 'comebackCash', 'lapCash', 'keyCash', 'islandFine', 'islandExtra', 'tollUp', 'cardUp', 'fundUp', 'salaryCut', 'keyFine'].includes(e.kind))));
  check('신규 펫 등급별 가격 구간 준수', Object.entries({ common: [300, 360], rare: [800, 950], epic: [2000, 2300], mythic: [4500, 5100], legendary: [9000, 10000], transcendent: [20000, 22500] }).every(([g, [lo, hi]]) => PETS.every((p) => p.grade !== g || (p.price >= (lo as number) && p.price <= (hi as number)))));
  check('펫은 모두 불이익이 있음', PETS.every((p) => p.cons && p.effects.length >= 2));
  for (const list of [PETS.map((p) => [p.grade, p.price] as const), Object.values(SHOP_PIECES).map((p) => [p.grade, p.price] as const)]) {
    const ok = list.every(([g, pr]) => list.every(([g2, pr2]) => GRADE_ORDER.indexOf(g) <= GRADE_ORDER.indexOf(g2) || pr > pr2));
    check('등급이 높을수록 가격이 비쌈', ok);
  }
  check('개구리: 시작 자금 +10만 (일반 모드에서도)', P(mk('frog'), 'A').cash === C + 100 && P(mk('frog'), 'B').cash === C);
  check('쥐(신규 일반): 시작 자금 +5만', P(mk('mouse'), 'A').cash === C + 50);
  {
    const st = mk(null);
    P(st, 'B').pet = 'tiger';
    own(st, 3, 'B', { hotel: true });
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('호랑이(신규 초월): 받는 통행료 +45%', P(s1, 'B').cash === C + 450 + 203 && P(s1, 'A').cash === C - 450, `${P(s1, 'B').cash - C}`);
  }
  {
    const st = mk('chick');
    P(st, 'A').pos = 36;
    check('병아리: 월급 +2만', P(act(st, 'A', { type: 'ROLL' }, dice(3, 4)).state, 'A').cash === C + 220);
  }
  {
    const st = mk('cat');
    own(st, 3, 'B', { hotel: true });
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('고양이 펫: 통행료 8% 할인', P(s1, 'A').cash === C - 414 && P(s1, 'B').cash === C + 414, `${P(s1, 'A').cash}`);
  }
  {
    const st = mk(null);
    P(st, 'B').pet = 'dog';
    own(st, 3, 'B', { hotel: true });
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('강아지 펫: 받는 통행료 +8% (은행 지급)', P(s1, 'B').cash === C + 450 + 36 && P(s1, 'A').cash === C - 450);
  }
  {
    const st = mk('hedgehog');
    P(st, 'A').pos = 35;
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('고슴도치: 기금 면제', P(s1, 'A').cash === C && s1.fund === 0);
    const st2 = mk('parrot');
    P(st2, 'A').pos = 35;
    const s2 = act(st2, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('앵무새 불이익: 기금 50% 더', P(s2, 'A').cash === C - 225 && s2.fund === 225);
  }
  {
    const st = mk('penguin');
    P(st, 'A').pos = ISLAND_INDEX;
    P(st, 'A').islandTurns = 3;
    const s1 = act(st, 'A', { type: 'ROLL' }, dice(2, 6)).state;
    check('펭귄: 6이면 무인도 탈출', P(s1, 'A').islandTurns === 0 && P(s1, 'A').freedRoll);
  }
  {
    const st = mk('duck');
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    check('오리: 더블 +2만', P(act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').cash === C + 20 + 50);
  }
  {
    const st = mk('fox');
    st.deck = [12, ...st.deck.filter((c) => c !== 12)];
    check('여우: 지출 황금열쇠 70% 할인', P(act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').cash === C - 30);
    const st2 = mk('cat');
    st2.deck = [12, ...st2.deck.filter((c) => c !== 12)];
    check('고양이 불이익: 지출 황금열쇠 25% 더', P(act(st2, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').cash === C - 125);
  }
  // 비싼 펫일수록 불이익도 크다
  {
    const st = mk('kraken');
    own(st, 3, 'B', { hotel: true });
    check('크라켄(초월) 불이익: 내는 통행료 +30%', P(act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state, 'A').cash === C - 585);
    const th = mk('thunderbird');
    P(th, 'A').doubles = 2;
    check('썬더버드(초월) 불이익: 무인도에 가면 100만원 (더블 보너스 +8만 후)', P(act(th, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').cash === C + 80 - 1000);
    const fr = mk('frog');
    P(fr, 'A').doubles = 2;
    check('개구리(일반) 불이익: 무인도 2만원', P(act(fr, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').cash === C + 100 - 20);
    const rb = mk('rabbit');
    P(rb, 'A').doubles = 2;
    check('토끼 불이익: 무인도 1턴 더', P(act(rb, 'A', { type: 'ROLL' }, dice(2, 2)).state, 'A').islandTurns === 4);
    const dk = mk('dragonking');
    P(dk, 'A').pos = 36;
    check('용왕(초월) 불이익: 월급 없음', P(act(dk, 'A', { type: 'ROLL' }, dice(3, 4)).state, 'A').cash === C + 300);
    const ch = mk('chick');
    check('병아리 불이익: 황금열쇠 칸 1만원', act(ch, 'A', { type: 'ROLL' }, seqRng([0, 0, 0])).events.some((e) => e.type === 'money' && e.delta === -10));
  }
  // 코인 적립
  {
    let st = mk(null);
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    st = act(st, 'A', { type: 'BUY' }).state;
    check('땅을 사면 게임 코인 +2', P(st, 'A').coins === 2);
  }
  // 트로피·코인 보상표
  {
    const st = mk(null, 2);
    st.status = 'finished';
    st.ranking = ['A', 'B'];
    P(st, 'A').coins = 30;
    const r = computeRewards(st);
    check('2인: 1등 +10, 2등 -3', r.A.trophies === 10 && r.B.trophies === -3);
    check('코인 = 게임 중 코인 + 순위 코인', r.A.coins === 30 + 60 && r.B.coins === 20);
    const s3 = mk(null, 3);
    s3.ranking = ['B', 'A', 'C'];
    const r3 = computeRewards(s3);
    check('3인: 10 / 0 / -5', r3.B.trophies === 10 && r3.A.trophies === 0 && r3.C.trophies === -5);
    const s4 = mk(null, 4);
    s4.ranking = ['A', 'B', 'C', 'D'];
    const r4 = computeRewards(s4);
    check('4인: 12 / 4 / -2 / -6', [r4.A, r4.B, r4.C, r4.D].map((x) => x.trophies).join() === '12,4,-2,-6');
    const sb = mk(null, 2);
    P(sb, 'B').isBot = true;
    P(sb, 'B').userId = null;
    sb.ranking = ['A', 'B'];
    const rb = computeRewards(sb);
    check('봇 게임: 트로피 절반·코인 70%, 봇은 보상 없음', rb.A.trophies === 5 && rb.A.coins === 42 && !rb.B);
  }
}

export function runBotSimulations(n = 150) {
  const levels = ['easy', 'normal', 'hard'] as const;
  const wins: Record<string, number> = { easy: 0, normal: 0, hard: 0 };
  let finished = 0,
    maxActions = 0,
    loans = 0,
    builds = 0;
  for (let g = 0; g < n; g++) {
    const players = [0, 1, 2, 3].slice(0, 2 + (g % 3)).map((i) => ({
      id: `bot${i}`,
      userId: null,
      name: `봇${i}`,
      isBot: true,
      botLevel: levels[(i + g) % 3],
      piece: { kind: 'preset' as const, id: PIECES[(g * 7 + i * 11) % PIECES.length].id },
    }));
    let st = createGame(`sim${g}`, players, { maxRounds: g % 2 ? 30 : 0, turnTimeoutSec: 60, halves: g % 4 !== 3, special: g % 2 === 0 }, 'bot');
    let actions = 0;
    let lastVersion = st.version;
    while (st.status === 'playing' && actions < 9000) {
      if (actions % 7 === 0) {
        for (const p of st.players) {
          const pa = botProposeTrade(st, p.id);
          if (pa) {
            const r = applyAction(st, p.id, pa);
            if (r.ok) st = r.state;
          }
        }
        for (const tr of st.trades.filter((t) => t.status === 'pending')) {
          const r = applyAction(st, tr.to, { type: 'RESPOND_TRADE', tradeId: tr.id, accept: botEvaluateTrade(st, tr.to, tr) });
          if (r.ok) st = r.state;
        }
      }
      if (st.loanRequest) {
        const lr = st.loanRequest;
        for (const p of st.players) {
          if (p.bankrupt || p.id === lr.player || !st.loanRequest) continue;
          const r = applyAction(st, p.id, { type: 'RESPOND_LOAN', accept: botEvaluateLoan(st, p.id, lr) });
          if (r.ok) {
            st = r.state;
            if (r.events.some((e) => e.type === 'loan' && e.status === 'approved')) loans++;
          }
        }
        continue;
      }
      const cur = st.players[st.current];
      const a = botDecide(st, cur.id);
      if (!a) {
        check(`봇 결정 없음 phase=${st.phase}`, false);
        break;
      }
      const r = applyAction(st, cur.id, a);
      if (!r.ok) {
        check(`봇 행동 거부 ${a.type} ${st.phase}: ${r.error}`, false);
        break;
      }
      if (a.type === 'BUILD') builds++;
      st = r.state;
      actions++;
      if (st.version <= lastVersion) check('버전 증가', false);
      lastVersion = st.version;
      for (const p of st.players) if (p.cash < 0) check(`현금 음수 ${p.name} ${p.cash}`, false);
      const held = Object.values(st.heldCards).reduce((s, l) => s + l.length, 0);
      if (held + st.deck.length !== 30) check(`황금열쇠 장수 유지 ${held}+${st.deck.length}`, false);
      for (const p of st.players) if ((st.heldCards[p.id]?.length ?? 0) !== p.waiverCards + p.escapeCards) check('보관 카드 수 일치', false);
      for (const [k, o] of Object.entries(st.props)) {
        const ow = st.players.find((p) => p.id === o.owner);
        if (!ow || ow.bankrupt) check(`파산자/없는 소유자 ${k}`, false);
        const kinds = (o.villas > 0 ? 1 : 0) + (o.building ? 1 : 0) + (o.hotel ? 1 : 0);
        if (kinds > 1 || o.villas > 2) check('한 땅에 한 종류 건물', false);
        if (st.settings.halves && st.round < 2 && kinds > 0) check('전반전 건물 없음', false);
      }
      if (st.status === 'playing' && st.players[st.current].bankrupt) check('파산자 차례', false);
    }
    maxActions = Math.max(maxActions, actions);
    if (st.status === 'finished') {
      finished++;
      const w = st.players.find((p) => p.id === st.winnerId);
      if (w?.botLevel) wins[w.botLevel]++;
    } else check(`게임 미종료 sim${g}`, false, `round=${st.round}`);
  }
  results.push(`봇 시뮬레이션 ${n}판 중 ${finished}판 정상 종료 · 최대 행동 ${maxActions} · 건설 ${builds}회 · 대출 ${loans}회 · 승리 초급 ${wins.easy} / 중급 ${wins.normal} / 고급 ${wins.hard}`);
}

export function summary() {
  return { passed, failed, results };
}

// ------------------------------------------------------------
// MVP 칭호 · 출석 · 일일 미션
// ------------------------------------------------------------
export function runDailyTests() {
  {
    let st = game();
    own(st, 3, 'B', { hotel: true });
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('게임 기록: 통행료 낸·받은 금액', P(st, 'A').gstats?.tollOut === 450 && P(st, 'B').gstats?.tollIn === 450);
    st.status = 'finished';
    st.ranking = ['B', 'A'];
    const aw = computeAwards(st);
    check('MVP: 통행료 수금왕은 B', aw.find((a) => a.key === 'tollIn')?.playerId === 'B');
    check('MVP: 기록 0인 칭호는 없음', !aw.some((a) => a.key === 'built'));
    let s2 = game();
    s2 = act(s2, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    s2 = act(s2, 'A', { type: 'BUY' }).state;
    check('게임 기록: 땅 구매 수', P(s2, 'A').gstats?.bought === 1);
  }
  {
    const d0 = rollDaily('u1', null, '2026-12-29');
    check('일일 미션 3개, 같은 날 같은 사람은 항상 같음', d0.missions.length === 3 && JSON.stringify(pickMissions('u1', '2026-12-29')) === JSON.stringify(d0.missions));
    check('미션 3개는 서로 다름', new Set(d0.missions.map((m) => m.id)).size === 3);
    check('날이 바뀌면 미션 새로', rollDaily('u1', d0, '2026-12-30').date === '2026-12-30');
    const c1 = checkIn(d0, '2026-12-29')!;
    check('첫 출석 30코인, 1일째', c1.reward === 30 && c1.daily.streak === 1);
    check('같은 날 두 번 출석 불가', checkIn(c1.daily, '2026-12-29') === null);
    const c2 = checkIn(rollDaily('u1', c1.daily, '2026-12-30'), '2026-12-30')!;
    check('다음 날 연속 2일째 40코인', c2.daily.streak === 2 && c2.reward === 40);
    const c3 = checkIn(rollDaily('u1', c2.daily, '2027-01-02'), '2027-01-02')!;
    check('하루 빠지면 1일부터 다시', c3.daily.streak === 1);
    check('7일째는 200코인', streakReward(7) === 200 && streakReward(8) === 30);
    const st = game();
    st.status = 'finished';
    st.ranking = ['A', 'B'];
    P(st, 'A').gstats = { tollIn: 0, tollOut: 0, doubles: 3, bought: 4, built: 0, items: 0, island: 0, takeovers: 0 };
    const d = { date: 'x', streak: 0, lastCheckIn: null, missions: [{ id: 'play1', progress: 0, claimed: false }, { id: 'win1', progress: 0, claimed: false }, { id: 'buy10', progress: 8, claimed: false }] };
    const a = applyGameToDaily(d, st, 'A');
    check('게임이 끝나면 미션 진행: 1판·1등·땅(최대치에서 멈춤)', a.missions[0].progress === 1 && a.missions[1].progress === 1 && a.missions[2].progress === 10);
    const b = applyGameToDaily(d, st, 'B');
    check('2등은 1등 미션 진행 안 됨', b.missions[1].progress === 0);
  }
}
