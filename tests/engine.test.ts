import { TILES, SALARY, START_CASH, ISLAND_INDEX, SPACE_INDEX, COLUMBIA_INDEX } from '../shared/board.js';
import { applyAction, createGame, tollFor, ownedTiles, totalAssets, type Rng } from '../shared/engine.js';
import type { GameAction, GameState } from '../shared/types.js';
import { botDecide, botEvaluateTrade, botProposeTrade } from '../server/bot.js';

let passed = 0;
let failed = 0;
export const results: string[] = [];
function check(name: string, cond: boolean, extra = '') {
  if (cond) {
    passed++;
  } else {
    failed++;
    results.push(`❌ ${name} ${extra}`);
  }
}

function seqRng(values: number[]): Rng {
  let i = 0;
  return (n) => {
    const v = values[i % values.length];
    i++;
    return Math.min(n - 1, v);
  };
}

const settings = { maxRounds: 0, turnTimeoutSec: 60 };
function twoPlayer(): GameState {
  // 셔플 고정: rng가 항상 0을 반환하면 순서는 [B, A]가 된다 -> 직접 순서 재정렬
  const st = createGame(
    'g1',
    [
      { id: 'A', userId: 'uA', name: 'A', isBot: false, piece: { kind: 'preset', id: 'car' } },
      { id: 'B', userId: 'uB', name: 'B', isBot: false, piece: { kind: 'preset', id: 'ship' } },
    ],
    settings,
    'party',
  );
  st.players.sort((a, b) => a.id.localeCompare(b.id));
  st.current = 0;
  return st;
}
// 주사위 값 a,b를 만드는 rng (rng(6)+1)
const dice = (a: number, b: number) => seqRng([a - 1, b - 1]);

function act(st: GameState, who: string, a: GameAction, rng?: Rng) {
  const r = applyAction(st, who, a, rng);
  return r;
}

export function runEngineTests() {
  // 1. 차례가 아닌 사람은 굴릴 수 없다
  {
    const st = twoPlayer();
    const r = act(st, 'B', { type: 'ROLL' });
    check('차례 아닌 굴리기 거부', !r.ok);
    check('거부 시 상태 불변', r.state === st && st.version === 1);
  }
  // 2. 주사위 결과와 이동 일치, 구매
  {
    let st = twoPlayer();
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 2)); // 3칸 -> 베이징
    check('굴리기 성공', r.ok);
    st = r.state;
    check('주사위 결과 저장', st.dice?.[0] === 1 && st.dice?.[1] === 2);
    check('이동 위치 = 주사위 합', st.players[0].pos === 3);
    const mv = r.events.find((e) => e.type === 'move');
    check('이동 경로 칸별', mv?.type === 'move' && mv.path.join(',') === '1,2,3');
    check('구매 단계', st.phase === 'buy');
    // 같은 요청 두 번 (중복 굴리기) 거부
    const dup = act(st, 'A', { type: 'ROLL' });
    check('구매 단계에서 굴리기 거부', !dup.ok);
    r = act(st, 'A', { type: 'BUY' });
    check('구매 성공', r.ok);
    st = r.state;
    check('소유권 반영', st.props['3']?.owner === 'A');
    check('구매 비용 차감', st.players[0].cash === START_CASH - TILES[3].price!);
    check('턴 넘어감', st.current === 1 && st.phase === 'roll');
    const again = act(st, 'A', { type: 'BUY' });
    check('중복 구매 거부', !again.ok);
    // B가 3칸 이동 -> A 땅 통행료
    r = act(st, 'B', { type: 'ROLL' }, dice(1, 2));
    st = r.state;
    const toll = tollFor(3, st.props['3']);
    check('통행료 계산', toll === TILES[3].landToll);
    check('통행료 지불', st.players[1].cash === START_CASH - toll && st.players[0].cash === START_CASH - TILES[3].price! + toll);
    // A 다시 베이징 도착은 불가하니 건설 확인을 위해 위치 조정
    st.players[0].pos = 0;
    r = act(st, 'A', { type: 'ROLL' }, dice(1, 2));
    st = r.state;
    check('자기 땅 도착 시 건설 단계', st.phase === 'build', st.phase);
    const tooMany = act(st, 'A', { type: 'BUILD', villas: 3, building: false, hotel: false });
    check('별장 3채 거부', !tooMany.ok);
    r = act(st, 'A', { type: 'BUILD', villas: 2, building: true, hotel: false });
    check('건설 성공', r.ok, r.error);
    st = r.state;
    const o = st.props['3'];
    check('건물 반영', o.villas === 2 && o.building && !o.hotel);
    check(
      '건물 포함 통행료',
      tollFor(3, o) === TILES[3].landToll! + 2 * TILES[3].villaToll! + TILES[3].buildingToll!,
    );
  }
  // 3. 출발지 통과 월급
  {
    let st = twoPlayer();
    st.players[0].pos = 36;
    const r = act(st, 'A', { type: 'ROLL' }, dice(3, 4)); // 36+7 = 43 -> 3
    st = r.state;
    check('출발 통과 월급', st.players[0].cash === START_CASH + SALARY, String(st.players[0].cash));
  }
  // 4. 더블 시 한 번 더, 3연속 더블 무인도
  {
    let st = twoPlayer();
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 1)); // 2칸 황금열쇠 -> 카드 영향 피하려 위치 조정
    st = r.state;
    if (st.phase === 'buy' || st.phase === 'build') st = act(st, 'A', { type: 'PASS' }).state;
    check('더블 후 같은 사람 차례', st.current === 0 && st.phase === 'roll', `${st.current} ${st.phase}`);
    st.players[0].pos = 0;
    st.players[0].doubles = 2;
    r = act(st, 'A', { type: 'ROLL' }, dice(2, 2));
    st = r.state;
    check('3연속 더블 무인도', st.players[0].pos === ISLAND_INDEX && st.players[0].islandTurns === 3);
    check('무인도 후 턴 넘어감', st.current === 1);
  }
  // 5. 무인도 탈출
  {
    let st = twoPlayer();
    st.players[0].pos = ISLAND_INDEX;
    st.players[0].islandTurns = 3;
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 2));
    st = r.state;
    check('무인도 실패 시 그대로', st.players[0].pos === ISLAND_INDEX && st.players[0].islandTurns === 2 && st.current === 1);
    st.current = 0;
    st.phase = 'roll';
    r = act(st, 'A', { type: 'ROLL' }, dice(3, 3));
    st = r.state;
    check('더블로 탈출 후 이동', st.players[0].pos === 16 && st.players[0].islandTurns === 0);
    if (st.phase === 'buy') st = act(st, 'A', { type: 'PASS' }).state;
    check('탈출 더블은 재굴림 없음', st.current === 1, `${st.current}`);
  }
  // 6. 우주여행
  {
    let st = twoPlayer();
    st.players[0].pos = SPACE_INDEX - 2;
    st.props[String(COLUMBIA_INDEX)] = { owner: 'B', villas: 0, building: false, hotel: false, boughtTurn: 0 };
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 1)); // 더블로 우주여행 도착 → 턴 종료
    st = r.state;
    check('우주여행 도착 후 턴 종료', st.current === 1 && st.players[0].spaceTravel);
    st = act(st, 'B', { type: 'ROLL' }, dice(1, 2)).state;
    if (st.phase !== 'roll' && st.phase !== 'space') st = act(st, 'B', { type: 'PASS' }).state;
    check('우주여행 단계', st.current === 0 && st.phase === 'space', `${st.current} ${st.phase}`);
    const bCash = st.players[1].cash;
    const aCash = st.players[0].cash;
    r = act(st, 'A', { type: 'SPACE_TRAVEL', target: 1 });
    check('우주여행 성공', r.ok, r.error);
    st = r.state;
    check('우주여행 위치', st.players[0].pos === 1);
    check('컬럼비아 소유자에게 비용', st.players[1].cash === bCash + 20);
    check('출발 통과 월급 포함', st.players[0].cash === aCash - 20 + SALARY);
  }
  // 7. 거래: 동시 이전, 중복 수락 방지, 조건 변경 시 무효
  {
    let st = twoPlayer();
    st.props['1'] = { owner: 'A', villas: 1, building: false, hotel: false, boughtTurn: 0 };
    st.props['6'] = { owner: 'B', villas: 0, building: false, hotel: false, boughtTurn: 0 };
    let r = act(st, 'A', { type: 'PROPOSE_TRADE', to: 'B', offerCash: 10, offerTiles: [1], requestCash: 0, requestTiles: [6] });
    check('거래 제안', r.ok, r.error);
    st = r.state;
    const id = st.trades[0].id;
    const bad = act(st, 'A', { type: 'RESPOND_TRADE', tradeId: id, accept: true });
    check('제안자 본인 수락 거부', !bad.ok);
    r = act(st, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true });
    check('거래 수락', r.ok, r.error);
    const st2 = r.state;
    check('부동산 동시 이전', st2.props['1'].owner === 'B' && st2.props['6'].owner === 'A' && st2.props['1'].villas === 1);
    check('현금 이전', st2.players[0].cash === START_CASH - 10 && st2.players[1].cash === START_CASH + 10);
    const twice = act(st2, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true });
    check('중복 수락 거부', !twice.ok);
    // 수락 전에 자산이 바뀌면 무효
    st.props['6'].owner = 'A';
    r = act(st, 'B', { type: 'RESPOND_TRADE', tradeId: id, accept: true });
    check('조건 무효 처리', r.ok && r.state.trades[0].status === 'invalid');
    // 수정 제안
    let st3 = twoPlayer();
    st3.props['1'] = { owner: 'A', villas: 0, building: false, hotel: false, boughtTurn: 0 };
    st3 = act(st3, 'A', { type: 'PROPOSE_TRADE', to: 'B', offerCash: 0, offerTiles: [1], requestCash: 50, requestTiles: [] }).state;
    const tid = st3.trades[0].id;
    r = act(st3, 'B', { type: 'COUNTER_TRADE', tradeId: tid, offerCash: 20, offerTiles: [], requestCash: 0, requestTiles: [1] });
    check('수정 제안', r.ok && r.state.trades[0].status === 'countered' && r.state.trades[1].from === 'B', r.error);
    const cnl = act(r.state, 'B', { type: 'CANCEL_TRADE', tradeId: r.state.trades[1].id });
    check('거래 취소', cnl.ok && cnl.state.trades[1].status === 'cancelled');
    const over = act(st3, 'A', { type: 'PROPOSE_TRADE', to: 'B', offerCash: 9999, offerTiles: [], requestCash: 0, requestTiles: [] });
    check('보유 현금 초과 제안 거부', !over.ok);
  }
  // 8. 빚, 매각, 파산
  {
    let st = twoPlayer();
    st.props['39'] = { owner: 'B', villas: 0, building: false, hotel: false, boughtTurn: 0 };
    st.props['1'] = { owner: 'A', villas: 2, building: false, hotel: false, boughtTurn: 0 };
    st.players[0].cash = 100;
    st.players[0].pos = 36;
    let r = act(st, 'A', { type: 'ROLL' }, dice(1, 2)); // 39 서울 통행료 200
    st = r.state;
    check('빚 단계', st.phase === 'debt' && st.pending?.kind === 'debt' && st.pending.amount === 200, st.phase);
    const early = act(st, 'A', { type: 'PAY_DEBT' });
    check('현금 부족 시 지불 거부', !early.ok);
    const cantBankrupt = st.players[0].cash + 0;
    r = act(st, 'A', { type: 'SELL', tile: 1, part: 'villa' });
    check('별장 매각', r.ok && r.state.props['1'].villas === 1 && r.state.players[0].cash === cantBankrupt + Math.floor(TILES[1].villaCost! / 2));
    st = r.state;
    r = act(st, 'A', { type: 'BANKRUPT' });
    check('파산 선언', r.ok, r.error);
    st = r.state;
    check('파산 후 게임 종료(2인)', st.status === 'finished' && st.winnerId === 'B');
    check('파산자 땅 반납', ownedTiles(st, 'A').length === 0);
    check('채권자에게 남은 돈 지급', st.players[1].cash > START_CASH);
  }
  // 9. 라운드 제한 종료
  {
    let st = twoPlayer();
    st.settings.maxRounds = 1;
    st = act(st, 'A', { type: 'ROLL' }, dice(1, 3)).state; // 4 마닐라
    if (st.phase === 'buy') st = act(st, 'A', { type: 'BUY' }).state;
    st = act(st, 'B', { type: 'ROLL' }, dice(2, 4)).state; // 6
    if (st.phase === 'buy') st = act(st, 'B', { type: 'PASS' }).state;
    check('라운드 제한 종료', st.status === 'finished' && !!st.ranking && st.ranking.length === 2, st.status);
    check('순위 = 총자산', totalAssets(st, st.ranking![0]) >= totalAssets(st, st.ranking![1]));
  }
}

/** 봇만으로 게임을 끝까지 진행하며 불변식 검사 */
export function runBotSimulations(n = 150) {
  const levels = ['easy', 'normal', 'hard'] as const;
  const wins: Record<string, number> = { easy: 0, normal: 0, hard: 0 };
  let finishedCount = 0;
  let maxActions = 0;
  for (let g = 0; g < n; g++) {
    const players = [0, 1, 2, 3].slice(0, 2 + (g % 3)).map((i) => ({
      id: `bot${i}`,
      userId: null,
      name: `봇${i}`,
      isBot: true,
      botLevel: levels[(i + g) % 3],
      piece: { kind: 'preset' as const, id: 'car' },
    }));
    let st = createGame(`sim${g}`, players, { maxRounds: g % 2 ? 30 : 0, turnTimeoutSec: 60 }, 'bot');
    let actions = 0;
    let lastVersion = st.version;
    while (st.status === 'playing' && actions < 6000) {
      // 가끔 봇끼리 거래
      if (actions % 7 === 0) {
        for (const p of st.players) {
          const pa = botProposeTrade(st, p.id);
          if (pa) {
            const r = applyAction(st, p.id, pa);
            if (r.ok) st = r.state;
          }
        }
        for (const tr of st.trades.filter((t) => t.status === 'pending')) {
          const accept = botEvaluateTrade(st, tr.to, tr);
          const r = applyAction(st, tr.to, { type: 'RESPOND_TRADE', tradeId: tr.id, accept });
          if (r.ok) st = r.state;
        }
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
      st = r.state;
      actions++;
      if (st.version <= lastVersion) check('버전 증가', false);
      lastVersion = st.version;
      for (const p of st.players) if (p.cash < 0) check(`현금 음수 ${p.name} ${p.cash}`, false);
      for (const [k, o] of Object.entries(st.props)) {
        const ow = st.players.find((p) => p.id === o.owner);
        if (!ow || ow.bankrupt) check(`파산자/없는 소유자 ${k}`, false);
        if (o.villas > 2 || o.villas < 0) check('별장 수 범위', false);
      }
      if (st.status === 'playing' && st.players[st.current].bankrupt) check('파산자 차례', false);
    }
    maxActions = Math.max(maxActions, actions);
    if (st.status === 'finished') {
      finishedCount++;
      const w = st.players.find((p) => p.id === st.winnerId);
      if (w?.botLevel) wins[w.botLevel]++;
    } else check(`게임 미종료 sim${g}`, false, `round=${st.round}`);
  }
  results.push(`봇 시뮬레이션 ${n}판 중 ${finishedCount}판 정상 종료, 최대 행동 수 ${maxActions}, 승리: 초급 ${wins.easy} / 중급 ${wins.normal} / 고급 ${wins.hard}`);
}

export function summary() {
  return { passed, failed, results };
}
