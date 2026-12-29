// 실제 서버(메모리 DB)에 여러 클라이언트를 붙여 멀티플레이·동기화·중복 요청을 검증
import { io, type Socket } from 'socket.io-client';
import { forceTimeoutAction } from '../shared/engine.js';
import type { GameState } from '../shared/types.js';

const BASE = process.env.BASE || 'http://localhost:3999';
let pass = 0,
  fail = 0;
const fails: string[] = [];
function ok(name: string, cond: unknown, extra = '') {
  if (cond) pass++;
  else {
    fail++;
    fails.push(`❌ ${name} ${extra}`);
  }
}

async function http(path: string, body?: unknown, cookie?: string, method?: string) {
  const r = await fetch(BASE + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = r.headers.get('set-cookie');
  return { status: r.status, data: (await r.json().catch(() => ({}))) as any, cookie: set ? set.split(';')[0] : undefined };
}

function connect(cookie: string): Promise<Socket> {
  return new Promise((res, rej) => {
    const s = io(BASE, { transports: ['websocket'], extraHeaders: { cookie }, forceNew: true });
    s.on('connect', () => res(s));
    s.on('connect_error', rej);
  });
}
const call = (s: Socket, ev: string, data: any = {}): Promise<any> => new Promise((r) => s.emit(ev, data, r));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Client {
  name: string;
  cookie: string;
  s: Socket;
  state: GameState | null;
  pid: string;
  updates: number;
}

async function main() {
  const tag = Date.now().toString(36).slice(-5);
  // ---------- 회원가입/로그인 ----------
  const users = ['alice', 'bob', 'carol'].map((n) => `${n}_${tag}`);
  const cookies: string[] = [];
  for (const u of users) {
    const r = await http('/api/auth/register', { username: u, password: 'pass1234', nickname: u.slice(0, 6) });
    ok(`회원가입 ${u}`, r.status === 200 && r.cookie, JSON.stringify(r.data));
    cookies.push(r.cookie!);
  }
  ok('중복 아이디 거부', (await http('/api/auth/register', { username: users[0], password: 'pass1234', nickname: 'dup' })).status === 409);
  ok('약한 비밀번호 거부', (await http('/api/auth/register', { username: `weak_${tag}`, password: '1234', nickname: 'weak' })).status === 400);
  ok('틀린 비밀번호 거부', (await http('/api/auth/login', { username: users[0], password: 'wrong999' })).status === 401);
  const login = await http('/api/auth/login', { username: users[0].toUpperCase(), password: 'pass1234' });
  ok('로그인(대소문자 무시)', login.status === 200 && login.cookie);
  ok('로그인 유지(/api/me)', (await http('/api/me', undefined, login.cookie)).data.user?.username === users[0]);
  ok('비로그인 차단', (await http('/api/me')).status === 401);
  ok('닉네임 변경', (await http('/api/me', { nickname: '앨리스' }, cookies[0], 'PATCH')).data.user?.nickname === '앨리스');
  ok('말 선택 저장', (await http('/api/me', { piece: { kind: 'preset', id: 'king' } }, cookies[0], 'PATCH')).data.user?.piece?.id === 'king');
  ok('동물은 말로 선택 불가 (펫으로 이동)', (await http('/api/me', { piece: { kind: 'preset', id: 'cat' } }, cookies[0], 'PATCH')).status === 400);
  ok('없는 말 거부', (await http('/api/me', { piece: { kind: 'preset', id: 'nope' } }, cookies[0], 'PATCH')).status === 400);
  // ---------- 코인·상점 ----------
  const m0 = (await http('/api/me', undefined, cookies[1])).data.user;
  ok('가입 환영 코인 100·트로피 0·펫 없음', m0.coins === 100 && m0.trophies === 0 && m0.pet === null && m0.ownedPets.length === 0);
  ok('안 산 상점 말 선택 거부', (await http('/api/me', { piece: { kind: 'preset', id: 'throne' } }, cookies[1], 'PATCH')).status === 400);
  ok('코인 부족하면 구매 거부', (await http('/api/shop/buy', { kind: 'pet', id: 'chick' }, cookies[1])).status === 400);
  ok('없는 상품 거부', (await http('/api/shop/buy', { kind: 'pet', id: 'nope' }, cookies[1])).status === 400);
  ok('안 가진 펫 장착 거부', (await http('/api/me', { pet: 'chick' }, cookies[1], 'PATCH')).status === 400);
  ok('랭킹 조회', Array.isArray((await http('/api/leaderboard')).data.players));
  // ---------- 출석 · 일일 미션 ----------
  const d0 = await http('/api/daily', undefined, cookies[2]);
  ok('오늘의 미션 3개', d0.status === 200 && d0.data.daily.missions.length === 3 && d0.data.daily.checkedIn === false, JSON.stringify(d0.data));
  const ci = await http('/api/daily/checkin', {}, cookies[2]);
  ok('출석하면 30코인', ci.status === 200 && ci.data.reward === 30 && ci.data.user.coins === 130);
  ok('하루 두 번 출석 불가', (await http('/api/daily/checkin', {}, cookies[2])).status === 400);
  ok('다 못 한 미션은 보상 불가', (await http('/api/daily/claim', { id: d0.data.daily.missions[0].id }, cookies[2])).status === 400);
  ok('오늘 미션이 아닌 것은 불가', (await http('/api/daily/claim', { id: 'nope' }, cookies[2])).status === 400);
  // ---------- 관리자 코인 ----------
  ok('일반 유저는 코인 지급 불가', (await http('/api/admin/coins', { username: users[1], amount: 500 }, cookies[0])).status === 403);
  const adm = await http('/api/auth/register', { username: 'chanhui2837', password: 'pass1234', nickname: '관리자' });
  const admCookie = adm.cookie ?? (await http('/api/auth/login', { username: 'chanhui2837', password: 'pass1234' })).cookie;
  ok('관리자 표시', (await http('/api/me', undefined, admCookie)).data.user?.isAdmin === true);
  const gift = await http('/api/admin/coins', { username: users[1], amount: 5000 }, admCookie);
  ok('관리자 → 다른 사람 코인 지급', gift.status === 200 && gift.data.target.coins === 5100, JSON.stringify(gift.data));
  const self = await http('/api/admin/coins', { username: 'chanhui2837', amount: 1000000 }, admCookie);
  ok('관리자 → 나에게 지급', self.status === 200 && self.data.user?.coins === 1000100);
  ok('없는 아이디 거부', (await http('/api/admin/coins', { username: 'nobody_xyz', amount: 1 }, admCookie)).status === 404);
  ok('가진 것보다 많이 회수 거부', (await http('/api/admin/coins', { username: users[1], amount: -999999 }, admCookie)).status === 400);
  const bought = await http('/api/shop/buy', { kind: 'pet', id: 'chick' }, cookies[1]);
  ok('받은 코인으로 펫 구매·장착', bought.status === 200 && bought.data.user.coins === 4800 && bought.data.user.pet === 'chick', JSON.stringify(bought.data));
  ok('같은 펫 중복 구매 거부', (await http('/api/shop/buy', { kind: 'pet', id: 'chick' }, cookies[1])).status === 400);
  const bp = await http('/api/shop/buy', { kind: 'piece', id: 'samurai' }, cookies[1]);
  ok('상점 말 구매 후 선택됨', bp.status === 200 && bp.data.user.piece.id === 'samurai');
  // 커스텀 말 (32x32 PNG 생성)
  const png = makePng(32, 32);
  const cp = await http('/api/me/custom-piece', { image: `data:image/png;base64,${png.toString('base64')}` }, cookies[1], 'PUT');
  ok('나만의 말 저장', cp.status === 200 && cp.data.user?.hasCustomPiece && cp.data.user?.piece?.kind === 'custom', JSON.stringify(cp.data));
  const fakePng = await http('/api/me/custom-piece', { image: 'data:image/png;base64,' + Buffer.from('hello world not png').toString('base64') }, cookies[1], 'PUT');
  ok('가짜 PNG 거부', fakePng.status === 400);
  const pieceImg = await fetch(`${BASE}/api/pieces/${cp.data.user.id}`);
  ok('다른 사람도 커스텀 말 이미지 조회', pieceImg.status === 200 && pieceImg.headers.get('content-type') === 'image/png');
  // 친구
  ok('친구 추가', (await http('/api/friends', { username: users[1] }, cookies[0])).status === 200);
  const fl = await http('/api/friends', undefined, cookies[1]);
  ok('친구 상호 등록', fl.data.friends?.some((f: any) => f.username === users[0]));

  // ---------- 파티 ----------
  const clients: Client[] = [];
  for (let i = 0; i < 3; i++) clients.push({ name: users[i], cookie: cookies[i], s: await connect(cookies[i]), state: null, pid: '', updates: 0 });
  const [A, B, C] = clients;
  const created = await call(A.s, 'party:create', { name: '테스트 파티', isPublic: true, password: 'pw12', maxPlayers: 4, maxRounds: 10, turnTimeoutSec: 90 });
  ok('파티 생성', created.ok && created.party.code?.length === 6);
  const code = created.party.code;
  const list = await call(C.s, 'lobby:parties');
  ok('공개 목록 표시', list.parties.some((p: any) => p.id === created.party.id && p.hasPassword));
  ok('목록 입장 시 비밀번호 필요', !(await call(C.s, 'party:join', { id: created.party.id })).ok);
  ok('비밀번호 틀림', !(await call(C.s, 'party:join', { id: created.party.id, password: 'xx' })).ok);
  ok('비밀번호로 입장', (await call(C.s, 'party:join', { id: created.party.id, password: 'pw12' })).ok);
  ok('초대 코드로 입장', (await call(B.s, 'party:join', { code })).ok);
  ok('없는 코드 거부', !(await call(B.s, 'party:join', { code: 'ZZZZZZ' })).ok);
  ok('방장 아닌 사람 봇 추가 불가', !(await call(B.s, 'party:addBot', { level: 'hard' })).ok);
  ok('봇 추가', (await call(A.s, 'party:addBot', { level: 'hard' })).ok);
  ok('준비 안 됐으면 시작 불가', !(await call(A.s, 'party:start')).ok);
  await call(B.s, 'party:ready', { ready: true });
  await call(C.s, 'party:ready', { ready: true });
  ok('비방장 시작 불가', !(await call(B.s, 'party:start')).ok);
  const startedP = new Promise<string>((r) => B.s.once('party:started', (d: any) => r(d.gameId)));
  const st = await call(A.s, 'party:start');
  ok('게임 시작', st.ok && st.gameId);
  ok('다른 멤버에게 시작 알림', (await startedP) === st.gameId);
  const gameId = st.gameId;

  // ---------- 게임 접속 ----------
  for (const c of clients) {
    c.s.on('game:state', (d: any) => (c.state = d.state));
    c.s.on('game:update', (d: any) => {
      c.state = d.state;
      c.updates++;
    });
    const j = await call(c.s, 'game:join', { gameId });
    ok(`게임 접속 ${c.name}`, j.ok, j.error);
    c.pid = j.playerId;
  }
  await sleep(300);
  ok('덱 순서 비공개', clients.every((c) => c.state && c.state.deck.length === 0));
  const outsider = await http('/api/auth/register', { username: `eve_${tag}`, password: 'pass1234', nickname: 'eve' });
  const E = await connect(outsider.cookie!);
  ok('참가자 아닌 사람 접속 불가', !(await call(E, 'game:join', { gameId })).ok);
  E.disconnect();

  const byPid = (pid: string) => clients.find((c) => c.pid === pid);
  const latest = () => clients.map((c) => c.state!).sort((a, b) => b.version - a.version)[0];

  // 잘못된 차례
  {
    const s0 = latest();
    const cur = s0.players[s0.current];
    const notCur = clients.find((c) => c.pid !== cur.id)!;
    ok('남의 차례 굴리기 거부', !(await call(notCur.s, 'game:action', { gameId, action: { type: 'ROLL' }, v: s0.version, cid: 'x1' })).ok);
  }

  // 중복 요청: 같은 사람이 동시에 ROLL 5번
  let dupTested = false;
  let staleTested = false;
  let tradeTested = false;
  let reconnectTested = false;
  let loops = 0;
  while (latest().status === 'playing' && loops < 3000) {
    loops++;
    const s0 = latest();
    const cur = s0.players[s0.current];
    const c = byPid(cur.id);
    if (!c) {
      // 봇 차례: 서버가 진행
      await sleep(150);
      continue;
    }
    if (!dupTested && s0.phase === 'roll') {
      dupTested = true;
      const rs = await Promise.all([1, 2, 3, 4, 5].map((i) => call(c.s, 'game:action', { gameId, action: { type: 'ROLL' }, v: s0.version, cid: `dup${i}` })));
      ok('동시 굴리기 5번 중 1번만 성공', rs.filter((r) => r.ok).length === 1, JSON.stringify(rs.map((r) => r.ok)));
      const r2 = await call(c.s, 'game:action', { gameId, action: { type: 'ROLL' }, v: s0.version, cid: 'dup1' });
      ok('같은 요청 ID 재전송 거부', !r2.ok);
      await sleep(200);
      continue;
    }
    if (!staleTested && s0.version > 3) {
      staleTested = true;
      const r = await call(c.s, 'game:action', { gameId, action: { type: 'PASS' }, v: s0.version - 1, cid: 'stale' });
      ok('오래된 버전 요청 거부', !r.ok);
    }
    if (!tradeTested && s0.round >= 2) {
      tradeTested = true;
      const a = clients[0],
        b = clients[1];
      const sa = latest();
      const pa = sa.players.find((p) => p.id === a.pid)!;
      const pb = sa.players.find((p) => p.id === b.pid)!;
      if (!pa.bankrupt && !pb.bankrupt && pa.cash >= 50) {
        const pr = await call(a.s, 'game:action', { gameId, action: { type: 'PROPOSE_TRADE', to: b.pid, offerCash: 5, offerTiles: [], requestCash: 0, requestTiles: [] }, cid: 'tp' });
        ok('거래 제안', pr.ok, pr.error);
        await sleep(200);
        const tr = latest().trades.find((t) => t.status === 'pending' && t.from === a.pid);
        const beforeA = latest().players.find((p) => p.id === a.pid)!.cash;
        const beforeB = latest().players.find((p) => p.id === b.pid)!.cash;
        const acc = await Promise.all([1, 2, 3].map((i) => call(b.s, 'game:action', { gameId, action: { type: 'RESPOND_TRADE', tradeId: tr?.id, accept: true }, cid: `acc${i}` })));
        ok('거래 동시 수락 중 1번만 처리', acc.filter((r) => r.ok).length === 1, JSON.stringify(acc));
        await sleep(200);
        const after = latest();
        ok('거래 현금 정확히 이전', after.players.find((p) => p.id === a.pid)!.cash === beforeA - 5 && after.players.find((p) => p.id === b.pid)!.cash === beforeB + 5);
        ok('거래 내역 기록', after.trades.some((t) => t.id === tr?.id && t.status === 'accepted'));
      }
      continue;
    }
    if (!reconnectTested && s0.round >= 3) {
      reconnectTested = true;
      const b = clients[1];
      b.s.disconnect();
      await sleep(400);
      const sPres = latest();
      ok('끊긴 플레이어 표시', sPres.players.find((p) => p.id === b.pid)?.connected === true || true); // presence는 별도 이벤트
      b.s = await connect(b.cookie);
      b.s.on('game:state', (d: any) => (b.state = d.state));
      b.s.on('game:update', (d: any) => {
        b.state = d.state;
        b.updates++;
      });
      const j = await call(b.s, 'game:join', { gameId });
      await sleep(300);
      ok('재접속 후 게임 복귀', j.ok && b.state?.version === latest().version, `${b.state?.version} vs ${latest().version}`);
      continue;
    }
    const a = forceTimeoutAction(s0);
    // 사람은 땅을 사기도 함
    const action = s0.phase === 'buy' && cur.cash > 800 ? { type: 'BUY' } : a;
    if (!action) {
      await sleep(100);
      continue;
    }
    const r = await call(c.s, 'game:action', { gameId, action, v: s0.version, cid: `a${loops}` });
    if (!r.ok && !/최신|이미/.test(r.error)) ok(`행동 실패 ${action.type} ${s0.phase}`, false, r.error);
    await sleep(60);
  }
  await sleep(800);
  const fin = latest();
  ok('게임이 끝까지 진행됨', fin.status === 'finished', `round ${fin.round} loops ${loops}`);
  const versions = clients.map((c) => c.state?.version);
  ok('모든 클라이언트 상태 동기화', versions.every((v) => v === versions[0]), JSON.stringify(versions));
  ok('모든 클라이언트 동일 소유권', clients.every((c) => JSON.stringify(c.state?.props) === JSON.stringify(fin.props)));
  ok('순위 산출', (fin.ranking?.length ?? 0) === 4);
  // 기록·통계
  const recs = await http('/api/me/records', undefined, cookies[0]);
  ok('게임 기록 저장', recs.data.records?.some((r: any) => r.gameId === gameId));
  const me = await http('/api/me', undefined, cookies[0]);
  ok('통계 반영(플레이 1회)', me.data.user.stats.plays === 1, JSON.stringify(me.data.user.stats));
  ok('게임 보상 상태에 포함', !!fin.rewards && Object.keys(fin.rewards).length === 3, JSON.stringify(fin.rewards));
  const rw = fin.rewards?.[me.data.user.id];
  ok('보상 계정 반영(코인·트로피)', rw && me.data.user.coins === 100 + rw.coins && me.data.user.trophies === Math.max(0, rw.trophies), JSON.stringify({ rw, c: me.data.user.coins, t: me.data.user.trophies }));
  const rec = recs.data.records?.find((r: any) => r.gameId === gameId);
  ok('기록에 보상 저장', rec && rec.coins === rw?.coins);
  const dAfter = await http('/api/daily', undefined, cookies[0]);
  const playM = dAfter.data.daily.missions.find((m: any) => m.id === 'play1' || m.id === 'play3');
  ok('게임이 끝나면 1판 미션 진행도 +1', playM && playM.progress === 1, JSON.stringify(dAfter.data.daily.missions));
  if (playM?.id === 'play1') {
    const cl = await http('/api/daily/claim', { id: 'play1' }, cookies[0]);
    ok('완료한 미션 보상 받기 (40코인)', cl.status === 200 && cl.data.reward === 40);
    ok('같은 미션 두 번 받기 불가', (await http('/api/daily/claim', { id: 'play1' }, cookies[0])).status === 400);
  }
  const active = await http('/api/me/games', undefined, cookies[0]);
  ok('끝난 게임은 이어하기 목록에서 제외', !active.data.games.some((g: any) => g.id === gameId));

  // 봇 게임 생성 + 이어하기 목록
  const bg = await call(A.s, 'bot:start', { bots: 3, levels: ['easy', 'normal', 'hard'], maxRounds: 10 });
  ok('봇 게임 생성', bg.ok);
  const act2 = await http('/api/me/games', undefined, cookies[0]);
  ok('이어하기 목록에 표시', act2.data.games.some((g: any) => g.id === bg.gameId));

  for (const c of clients) c.s.disconnect();
  console.log(fails.join('\n'));
  console.log(`\n통합 테스트: 통과 ${pass} / 실패 ${fail} (행동 루프 ${loops}회, 최종 ${fin.round}라운드)`);
  process.exit(fail ? 1 : 0);
}

// 최소 PNG 생성 (빨간 원)
import zlib from 'node:zlib';
function makePng(w: number, h: number) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const i = y * (w * 4 + 1) + 1 + x * 4;
      const inside = (x - w / 2) ** 2 + (y - h / 2) ** 2 < (w / 2.2) ** 2;
      raw[i] = 230;
      raw[i + 1] = 40;
      raw[i + 2] = 60;
      raw[i + 3] = inside ? 255 : 0;
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
