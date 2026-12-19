import { TILES, SALARY, START_CASH, START_CASH_2P, ISLAND_INDEX, SPACE_INDEX, COLUMBIA_INDEX, SEOUL_INDEX, JEJU_INDEX, CARDS, LOAN_ROUNDS } from '../shared/board.js';
import { applyAction, createGame, tollFor, ownedTiles, totalAssets, type Rng } from '../shared/engine.js';
import type { GameAction, GameState } from '../shared/types.js';
import { botDecide, botEvaluateLoan, botEvaluateTrade, botProposeTrade } from '../server/bot.js';
import { PIECES } from '../shared/pieces.js';
import { SKILLS } from '../shared/skills.js';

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
    check('갚을 수 있으면 파산 거부', !act(rich, 'A', { type: 'BANKRUPT' }).ok);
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
    check('모두 반대 → 거절, 다시 신청 가능', !all.loanRequest && !P(all, 'A').loanUsed);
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
  const sp = (pieceA: string, pieceB = 'tophat') => {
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
  check('말 43종 모두 스킬 보유', PIECES.every((p) => !!SKILLS[p.id]) && PIECES.length === 43);
  // 더블 보너스 (자동차 5만)
  {
    let st = sp('car');
    st.deck = [4, ...st.deck.filter((c) => c !== 4)];
    const r = act(st, 'A', { type: 'ROLL' }, dice(1, 1)); // 2칸 황금열쇠(노후연금 5만)
    check('자동차: 더블이면 5만원', P(r.state, 'A').cash === START_CASH_2P + 50 + 50 && r.events.some((e) => e.type === 'skill'));
    const normal = game();
    normal.deck = [4, ...normal.deck.filter((c) => c !== 4)];
    check('일반 모드에서는 스킬 없음', P(act(normal, 'A', { type: 'ROLL' }, dice(1, 1)).state, 'A').cash === START_CASH_2P + 50);
  }
  // 통행료 할인 (탱크 20%)
  {
    let st = sp('tank');
    own(st, 3, 'B', { hotel: true }); // 45만
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('탱크: 통행료 20% 할인', P(st, 'A').cash === START_CASH_2P - 360 && P(st, 'B').cash === START_CASH_2P + 360);
  }
  // 통행료 보너스 (드래곤 소유자 20% 추가)
  {
    let st = sp('tophat', 'dragon');
    own(st, 3, 'B', { hotel: true });
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('드래곤: 받는 통행료 20% 추가(은행 지급)', P(st, 'A').cash === START_CASH_2P - 450 && P(st, 'B').cash === START_CASH_2P + 450 + 90);
  }
  // 통행료 회피 (UFO 30%): rng 순서 = 주사위2, 회피 판정
  {
    let st = sp('ufo');
    own(st, 3, 'B', { hotel: true });
    const dodged = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 5])).state; // 1,2 → 회피 값 5 < 30
    check('UFO: 확률로 통행료 회피', P(dodged, 'A').cash === START_CASH_2P);
    const hit = act(st, 'A', { type: 'ROLL' }, seqRng([0, 1, 80])).state;
    check('UFO: 실패하면 통행료', P(hit, 'A').cash === START_CASH_2P - 450);
  }
  // 무인도 1턴 (잠수함)
  {
    let st = sp('sub');
    P(st, 'A').doubles = 2;
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 2)).state;
    check('잠수함: 무인도 1턴', P(st, 'A').islandTurns === 1);
  }
  // 구매 할인과 매각 값 (여우 10%)
  {
    let st = sp('fox');
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    st = act(st, 'A', { type: 'BUY' }).state;
    check('여우: 증서 10% 할인', P(st, 'A').cash === START_CASH_2P - 72);
    st.current = 0;
    st.phase = 'roll';
    const sold = act(st, 'A', { type: 'SELL', tile: 3, part: 'all' }).state;
    check('여우: 할인가로 되팔아 차익 없음', P(sold, 'A').cash === START_CASH_2P);
  }
  // 건설 할인 (로봇 20%)
  {
    let st = sp('robot');
    own(st, 3, 'A');
    const r = act(st, 'A', { type: 'BUILD', tile: 3, kind: 'hotel' });
    check('로봇: 호텔 20% 할인', r.ok && P(r.state, 'A').cash === START_CASH_2P - 200, r.error);
    const s2 = act(r.state, 'A', { type: 'SELL', tile: 3, part: 'hotel' }).state;
    check('로봇: 되팔아도 차익 없음', P(s2, 'A').cash === START_CASH_2P);
  }
  // 기금 면제 (신사 모자), 카드 방어 (메카)
  {
    let st = sp('tophat');
    P(st, 'A').pos = 35;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 2)).state;
    check('신사 모자: 기금 납부 면제', P(st, 'A').cash === START_CASH_2P && st.fund === 0);
    st = sp('mecha');
    st.deck = [12, ...st.deck.filter((c) => c !== 12)]; // 해외유학 10만
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 1)).state;
    check('메카: 지출 황금열쇠 방어', P(st, 'A').cash === START_CASH_2P);
  }
  // 월급 보너스 (버스), 럭키세븐 (토끼)
  {
    let st = sp('bus');
    P(st, 'A').pos = 36;
    st = act(st, 'A', { type: 'ROLL' }, dice(3, 4)).state;
    check('버스: 월급 +5만', P(st, 'A').cash === START_CASH_2P + 200 + 50);
    st = sp('rabbit');
    P(st, 'A').pos = 1;
    st = act(st, 'A', { type: 'ROLL' }, dice(3, 4)).state;
    check('토끼: 합 7이면 7만', P(st, 'A').cash === START_CASH_2P + 70);
  }
  // 약탈 (해적선)
  {
    let st = sp('pirate');
    P(st, 'B').pos = 6;
    st = act(st, 'A', { type: 'ROLL' }, dice(2, 4)).state;
    check('해적선: 같은 칸 플레이어에게서 3만원', P(st, 'A').cash === START_CASH_2P + 30 && P(st, 'B').cash === START_CASH_2P - 30);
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
