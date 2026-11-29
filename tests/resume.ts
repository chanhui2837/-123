// 서버 재시작 후 이어하기: 저장소에서 게임 상태를 그대로 복원하는지 검증
import { connectRepo } from '../server/db.js';
import { GameManager } from '../server/games.js';

const fakeIo: any = { to: () => ({ emit: () => {} }), in: () => ({ socketsLeave: () => {} }) };
const repo = await connectRepo();
const gm1 = new GameManager(repo, fakeIo);
const st = await gm1.create(
  [
    { id: 'u1', userId: 'u1', name: '사람', isBot: false, piece: { kind: 'preset', id: 'car' } },
    { id: 'b1', userId: null, name: '봇', isBot: true, botLevel: 'hard', piece: { kind: 'preset', id: 'robot' } },
  ],
  { maxRounds: 10, turnTimeoutSec: 60 },
  'bot',
);
const cur = st.players[st.current];
if (cur.userId) await gm1.action('u1', st.id, { type: 'ROLL' }, st.version, 'r1');
const before = gm1.live.get(st.id)!.state;
// "재시작": 새 매니저, 메모리 캐시 없음
const gm2 = new GameManager(repo, fakeIo);
const g = await gm2.get(st.id);
const same = g && g.state.version === before.version && JSON.stringify(g.state.players.map((p) => [p.cash, p.pos])) === JSON.stringify(before.players.map((p) => [p.cash, p.pos]));
const listed = (await repo.listActiveGames('u1')).some((d) => d._id === st.id);
console.log(same && listed ? '✅ 재시작 후 게임 복원 OK' : '❌ 복원 실패');
process.exit(same && listed ? 0 : 1);
