import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { connectRepo, DEFAULT_SETTINGS, type UserDoc } from './db.js';
import {
  COOKIE,
  USERNAME_RE,
  checkPassword,
  hashPassword,
  isAdmin,
  newUser,
  parseCookie,
  publicUser,
  rateLimited,
  requireAuth,
  setAuthCookie,
  signToken,
  validateNickname,
  validatePassword,
  verifyToken,
} from './auth.js';
import { GameManager, publicState } from './games.js';
import { PartyManager, petFor, pieceRefFor } from './parties.js';
import { isColorId } from '../shared/colors.js';
import { migrateShop } from './migrate.js';
import { checkIn, kstDate, missionById, prevDate, rollDaily, streakReward, type DailyState } from '../shared/daily.js';
import { withUserLock } from './locks.js';

import { SHOP_PIECES, WELCOME_COINS, canUsePiece, petById, tierOf } from '../shared/shop.js';
import { PIECE_IDS } from '../shared/pieces.js';
import type { BotLevel } from '../shared/types.js';
import type { NewPlayer } from '../shared/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

// ------------------------------------------------------------
// 이미지 검증 (프로필 사진, 직접 그린 말)
// ------------------------------------------------------------
function parseImage(dataUrl: unknown, maxBytes: number, maxDim: number, allowed: string[]): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof dataUrl !== 'string') return { ok: false, error: '이미지 데이터가 없습니다.' };
  const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return { ok: false, error: 'PNG, JPG, WEBP 이미지만 사용할 수 있습니다.' };
  if (!allowed.includes(m[1])) return { ok: false, error: '허용되지 않는 형식입니다.' };
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > maxBytes) return { ok: false, error: `이미지 용량이 너무 큽니다. (최대 ${Math.round(maxBytes / 1024)}KB)` };
  // 실제 파일 시그니처 확인
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
  const isWebp = buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  if ((m[1] === 'image/png' && !isPng) || (m[1] === 'image/jpeg' && !isJpg) || (m[1] === 'image/webp' && !isWebp))
    return { ok: false, error: '손상되었거나 형식이 맞지 않는 이미지입니다.' };
  if (isPng) {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w > maxDim || h > maxDim || w < 16 || h < 16) return { ok: false, error: `이미지 크기는 16~${maxDim}px이어야 합니다.` };
  }
  return { ok: true, url: dataUrl };
}

function sendDataUrl(res: express.Response, dataUrl: string) {
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(dataUrl);
  if (!m) return res.status(404).end();
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.end(Buffer.from(m[2], 'base64'));
}

async function main() {
  const repo = await connectRepo();
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: false }, maxHttpBufferSize: 1e6, pingInterval: 20000, pingTimeout: 20000 });
  const games = new GameManager(repo, io);
  const parties = new PartyManager(io, games);
  const online = new Map<string, number>(); // userId -> 소켓 수

  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const auth = requireAuth(repo);
  const wrap =
    (fn: (req: express.Request, res: express.Response) => Promise<unknown>) => (req: express.Request, res: express.Response) =>
      fn(req, res).catch((e) => {
        console.error(e);
        repo.logError({ at: new Date(), where: req.path, message: String(e?.message), stack: e?.stack }).catch(() => {});
        res.status(500).json({ error: '서버 오류가 발생했습니다. 잠시 후 다시 시도하세요.' });
      });
  const me = (req: express.Request) => (req as any).user as UserDoc;

  app.get('/api/health', wrap(async (_req, res) => {
    res.json({ ok: true, db: repo.mode, dbOk: await repo.ping(), time: Date.now() });
  }));

  // ---------------- 인증 ----------------
  app.post('/api/auth/register', wrap(async (req, res) => {
    const { username, password, nickname } = req.body ?? {};
    if (typeof username !== 'string' || !USERNAME_RE.test(username))
      return res.status(400).json({ error: '아이디는 영문/숫자/밑줄 4~16자여야 합니다.' });
    const pe = validatePassword(password);
    if (pe) return res.status(400).json({ error: pe });
    const ne = validateNickname(nickname);
    if (ne) return res.status(400).json({ error: ne });
    if (rateLimited(`reg:${req.ip}`)) return res.status(429).json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도하세요.' });
    if (await repo.findUserByUsername(username.toLowerCase())) return res.status(409).json({ error: '이미 사용 중인 아이디입니다.' });
    const u = newUser(username, await hashPassword(password), nickname);
    try {
      await repo.insertUser(u);
    } catch (e: any) {
      if (e?.code === 11000) return res.status(409).json({ error: '이미 사용 중인 아이디입니다.' });
      throw e;
    }
    setAuthCookie(res, signToken(u._id));
    res.json({ user: publicUser(u) });
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: '아이디와 비밀번호를 입력하세요.' });
    if (rateLimited(`login:${req.ip}:${username.toLowerCase()}`))
      return res.status(429).json({ error: '로그인 시도가 너무 많습니다. 10분 후 다시 시도하세요.' });
    const u = await repo.findUserByUsername(username.toLowerCase());
    if (!u || !(await checkPassword(password, u.passwordHash))) return res.status(401).json({ error: '아이디 또는 비밀번호가 올바르지 않습니다.' });
    await repo.updateUser(u._id, { lastLoginAt: new Date() });
    setAuthCookie(res, signToken(u._id));
    res.json({ user: publicUser(u) });
  }));

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie(COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/me', auth, wrap(async (req, res) => {
    let u = me(req);
    // 상점 기능 이전에 가입한 계정: 환영 코인 지급
    if (u.coins === undefined) {
      await repo.updateUser(u._id, { coins: WELCOME_COINS, trophies: 0, ownedPieces: [], ownedPets: [], pet: null });
      u = (await repo.findUser(u._id))!;
    }
    // 동물 말이 펫으로 바뀐 것 반영: 산 동물 말은 같은 펫으로, 예전 펫 id는 새 펫으로
    const mig = migrateShop(u);
    if (mig) {
      await repo.updateUser(u._id, mig);
      u = (await repo.findUser(u._id))!;
    }
    res.json({ user: publicUser(u), db: repo.mode });
  }));

  // ---------------- 상점 ----------------
  // ---------------- 관리자: 코인 지급 ----------------
  app.post('/api/admin/coins', auth, wrap(async (req, res) => {
    const admin = me(req);
    if (!isAdmin(admin)) return res.status(403).json({ error: '관리자만 할 수 있어요.' });
    const username = String(req.body?.username ?? '').trim().toLowerCase().replace(/^@/, '');
    const amount = Math.floor(Number(req.body?.amount));
    if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 1_000_000_000) return res.status(400).json({ error: '코인 수를 1 ~ 10억 사이로 입력해 주세요. (빼려면 음수)' });
    const target = username ? await repo.findUserByUsername(username) : admin;
    if (!target) return res.status(404).json({ error: `'${username}' 아이디를 가진 사람이 없어요.` });
    if (amount < 0 && (target.coins ?? 0) + amount < 0) return res.status(400).json({ error: `그 사람은 코인이 ${target.coins ?? 0}개뿐이라 그만큼 뺄 수 없어요.` });
    await repo.addRewards(target._id, amount, 0);
    const fresh = (await repo.findUser(target._id))!;
    console.log(`[admin] ${admin.username} → ${fresh.username} 코인 ${amount > 0 ? '+' : ''}${amount} (현재 ${fresh.coins})`);
    if (fresh._id !== admin._id) io.to(`user:${fresh._id}`).emit('coins', { coins: fresh.coins, by: admin.nickname, amount });
    res.json({ ok: true, target: { username: fresh.username, nickname: fresh.nickname, coins: fresh.coins }, user: fresh._id === admin._id ? publicUser(fresh) : undefined });
  }));

  app.post('/api/shop/buy', auth, wrap(async (req, res) => {
    const u = me(req);
    const kind = req.body?.kind;
    const id = String(req.body?.id ?? '');
    let price: number;
    let field: 'ownedPieces' | 'ownedPets';
    if (kind === 'piece' && SHOP_PIECES[id]) {
      price = SHOP_PIECES[id].price;
      field = 'ownedPieces';
    } else if (kind === 'pet' && petById(id)) {
      price = petById(id)!.price;
      field = 'ownedPets';
    } else return res.status(400).json({ error: '상점에 없는 상품입니다.' });
    if ((u[field] ?? []).includes(id)) return res.status(400).json({ error: '이미 가지고 있어요.' });
    if ((u.coins ?? 0) < price) return res.status(400).json({ error: `코인이 ${price - (u.coins ?? 0)}개 부족해요.` });
    const ok = await repo.purchase(u._id, field, id, price);
    if (!ok) return res.status(409).json({ error: '구매하지 못했어요. 코인과 보유 상품을 확인해 주세요.' });
    // 산 말·펫을 바로 장착
    const set: Partial<UserDoc> = req.body?.equip === false ? {} : kind === 'piece' ? { piece: { kind: 'preset', id } } : { pet: id };
    if (Object.keys(set).length) await repo.updateUser(u._id, set);
    const fresh = await repo.findUser(u._id);
    res.json({ user: publicUser(fresh!) });
  }));

  // ---------------- 출석 · 일일 미션 ----------------
  const dailyView = (d: DailyState) => ({
    ...d,
    today: kstDate(),
    checkedIn: d.lastCheckIn === kstDate(),
    nextReward: streakReward(d.lastCheckIn === kstDate() ? d.streak + 1 : d.lastCheckIn === prevDate(kstDate()) ? d.streak + 1 : 1),
  });
  app.get('/api/daily', auth, wrap(async (req, res) => {
    const uid = me(req)._id;
    const d = await withUserLock(uid, async () => {
      const u = (await repo.findUser(uid))!;
      const d = rollDaily(uid, u.daily);
      if (d !== u.daily) await repo.updateUser(uid, { daily: d });
      return d;
    });
    res.json({ daily: dailyView(d) });
  }));
  app.post('/api/daily/checkin', auth, wrap(async (req, res) => {
    const uid = me(req)._id;
    const out = await withUserLock(uid, async () => {
      const u = (await repo.findUser(uid))!;
      const r = checkIn(rollDaily(uid, u.daily));
      if (!r) return null;
      await repo.updateUser(uid, { daily: r.daily });
      await repo.addRewards(uid, r.reward, 0);
      return r;
    });
    if (!out) return res.status(400).json({ error: '오늘은 이미 출석했어요. 내일 또 와요!' });
    const u = (await repo.findUser(uid))!;
    res.json({ reward: out.reward, daily: dailyView(out.daily), user: publicUser(u) });
  }));
  app.post('/api/daily/claim', auth, wrap(async (req, res) => {
    const uid = me(req)._id;
    const id = String(req.body?.id ?? '');
    const out = await withUserLock(uid, async () => {
      const u = (await repo.findUser(uid))!;
      const d = rollDaily(uid, u.daily);
      const m = d.missions.find((x) => x.id === id);
      const def = missionById(id);
      if (!m || !def) return { error: '오늘의 미션이 아니에요.' };
      if (m.claimed) return { error: '이미 보상을 받았어요.' };
      if (m.progress < def.goal) return { error: `아직 ${m.progress}/${def.goal}이에요.` };
      const nd = { ...d, missions: d.missions.map((x) => (x.id === id ? { ...x, claimed: true } : x)) };
      await repo.updateUser(uid, { daily: nd });
      await repo.addRewards(uid, def.reward, 0);
      return { daily: nd, reward: def.reward };
    });
    if ('error' in out) return res.status(400).json({ error: out.error });
    const u = (await repo.findUser(uid))!;
    res.json({ reward: out.reward, daily: dailyView(out.daily), user: publicUser(u) });
  }));

  app.get('/api/leaderboard', wrap(async (_req, res) => {
    const top = await repo.topTrophies(50);
    res.json({
      players: top.map((u, i) => ({
        rank: i + 1,
        id: u._id,
        nickname: u.nickname,
        avatar: u.avatar ? `/api/avatar/${u._id}` : null,
        trophies: u.trophies ?? 0,
        tier: tierOf(u.trophies ?? 0).name,
        plays: u.stats.plays,
        wins: u.stats.wins,
      })),
    });
  }));

  app.post('/api/me/password', auth, wrap(async (req, res) => {
    const { current, next } = req.body ?? {};
    const u = me(req);
    if (typeof current !== 'string' || !(await checkPassword(current, u.passwordHash))) return res.status(400).json({ error: '현재 비밀번호가 올바르지 않습니다.' });
    const pe = validatePassword(next);
    if (pe) return res.status(400).json({ error: pe });
    await repo.updateUser(u._id, { passwordHash: await hashPassword(next) });
    res.json({ ok: true });
  }));

  // ---------------- 프로필 ----------------
  app.patch('/api/me', auth, wrap(async (req, res) => {
    const u = me(req);
    const set: Partial<UserDoc> = {};
    const b = req.body ?? {};
    if (b.nickname !== undefined) {
      const ne = validateNickname(b.nickname);
      if (ne) return res.status(400).json({ error: ne });
      set.nickname = String(b.nickname).trim();
    }
    if (b.piece !== undefined) {
      if (b.piece?.kind === 'custom') {
        if (!u.customPiece) return res.status(400).json({ error: '먼저 나만의 말을 그려서 저장하세요.' });
        set.piece = { kind: 'custom' };
      } else if (b.piece?.kind === 'preset' && PIECE_IDS.includes(b.piece.id)) {
        if (!canUsePiece(b.piece, u.ownedPieces ?? [])) return res.status(400).json({ error: '상점에서 먼저 구매해야 하는 말이에요.' });
        set.piece = { kind: 'preset', id: b.piece.id };
      } else return res.status(400).json({ error: '존재하지 않는 말입니다.' });
    }
    if (b.avatar !== undefined) {
      if (b.avatar === null) set.avatar = null;
      else {
        const r = parseImage(b.avatar, 120 * 1024, 512, ['image/png', 'image/jpeg', 'image/webp']);
        if (!r.ok) return res.status(400).json({ error: r.error });
        set.avatar = r.url;
      }
    }
    if (b.settings !== undefined) {
      const s = b.settings;
      const clamp = (v: unknown, d: number, lo = 0, hi = 1) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
      set.settings = {
        master: clamp(s.master, DEFAULT_SETTINGS.master),
        sfx: clamp(s.sfx, DEFAULT_SETTINGS.sfx),
        bgm: clamp(s.bgm, DEFAULT_SETTINGS.bgm),
        sfxOn: s.sfxOn !== false,
        bgmOn: s.bgmOn !== false,
        animSpeed: clamp(s.animSpeed, 1, 0.5, 2),
        showCustomPieces: s.showCustomPieces !== false,
        color: isColorId(s.color) ? s.color : null,
        boardFx: s.boardFx !== false,
      };
    }
    if (b.tutorialDone !== undefined) set.tutorialDone = !!b.tutorialDone;
    if (b.pet !== undefined) {
      if (b.pet === null) set.pet = null;
      else if ((u.ownedPets ?? []).includes(String(b.pet)) && petById(String(b.pet))) set.pet = String(b.pet);
      else return res.status(400).json({ error: '가지고 있지 않은 펫이에요.' });
    }
    await repo.updateUser(u._id, set);
    const fresh = await repo.findUser(u._id);
    res.json({ user: publicUser(fresh!) });
  }));

  app.put('/api/me/custom-piece', auth, wrap(async (req, res) => {
    const u = me(req);
    const r = parseImage(req.body?.image, 200 * 1024, 256, ['image/png']);
    if (!r.ok) return res.status(400).json({ error: r.error });
    const rev = (u.customRev || 0) + 1;
    await repo.updateUser(u._id, { customPiece: r.url, customRev: rev, piece: req.body?.use === false ? u.piece : { kind: 'custom' } });
    const fresh = await repo.findUser(u._id);
    res.json({ user: publicUser(fresh!) });
  }));

  app.delete('/api/me/custom-piece', auth, wrap(async (req, res) => {
    const u = me(req);
    await repo.updateUser(u._id, { customPiece: null, piece: { kind: 'preset', id: u.piece.kind === 'preset' ? u.piece.id : 'car' } });
    const fresh = await repo.findUser(u._id);
    res.json({ user: publicUser(fresh!) });
  }));

  app.get('/api/me/custom-piece', auth, wrap(async (req, res) => {
    const u = me(req);
    res.json({ image: u.customPiece });
  }));

  app.get('/api/pieces/:userId', wrap(async (req, res) => {
    const u = await repo.findUser(String(req.params.userId));
    if (!u?.customPiece) return res.status(404).end();
    sendDataUrl(res, u.customPiece);
  }));

  app.get('/api/avatar/:userId', wrap(async (req, res) => {
    const u = await repo.findUser(String(req.params.userId));
    if (!u?.avatar) return res.status(404).end();
    sendDataUrl(res, u.avatar);
  }));

  app.get('/api/me/records', auth, wrap(async (req, res) => {
    const recs = await repo.listRecords(me(req)._id, 30);
    res.json({ records: recs });
  }));

  app.get('/api/me/games', auth, wrap(async (req, res) => {
    const u = me(req);
    const docs = (await repo.listActiveGames(u._id)).filter((d) => !!d.state.heldCards);
    const list = docs.map((d) => {
      const live = games.live.get(d._id);
      const st = live?.state ?? d.state;
      return {
        id: st.id,
        mode: st.mode,
        partyName: st.partyName,
        round: st.round,
        maxRounds: st.settings.maxRounds,
        players: st.players.map((p) => ({ name: p.name, isBot: p.isBot, cash: p.cash, bankrupt: p.bankrupt, color: p.color, me: p.userId === u._id })),
        current: st.players[st.current]?.name,
        updatedAt: d.updatedAt,
      };
    });
    res.json({ games: list.filter((g) => !g.players.find((p) => p.me)?.bankrupt) });
  }));

  // ---------------- 친구 ----------------
  app.get('/api/friends', auth, wrap(async (req, res) => {
    const u = me(req);
    const fs = await repo.findUsers(u.friends);
    res.json({
      friends: fs.map((f) => ({ id: f._id, nickname: f.nickname, username: f.username, avatar: f.avatar ? `/api/avatar/${f._id}` : null, online: (online.get(f._id) ?? 0) > 0 })),
    });
  }));
  app.post('/api/friends', auth, wrap(async (req, res) => {
    const u = me(req);
    const name = String(req.body?.username ?? '').toLowerCase();
    const f = await repo.findUserByUsername(name);
    if (!f) return res.status(404).json({ error: '해당 아이디의 사용자가 없습니다.' });
    if (f._id === u._id) return res.status(400).json({ error: '자기 자신은 추가할 수 없습니다.' });
    if (u.friends.length >= 100) return res.status(400).json({ error: '친구는 최대 100명까지 추가할 수 있습니다.' });
    await repo.addFriend(u._id, f._id);
    await repo.addFriend(f._id, u._id); // 서로 친구로
    io.to(`user:${f._id}`).emit('friends:changed');
    res.json({ ok: true });
  }));
  app.delete('/api/friends/:id', auth, wrap(async (req, res) => {
    const u = me(req);
    await repo.removeFriend(u._id, String(req.params.id));
    await repo.removeFriend(String(req.params.id), u._id);
    io.to(`user:${req.params.id}`).emit('friends:changed');
    res.json({ ok: true });
  }));

  app.use('/api', (_req, res) => res.status(404).json({ error: '없는 API입니다.' }));

  // ---------------- 정적 파일 (클라이언트) ----------------
  const dist = [path.join(__dirname, 'public'), path.join(__dirname, '../dist/public')].find((p) => fs.existsSync(p));
  if (dist) {
    app.use(express.static(dist, { index: false, maxAge: '7d', setHeaders: (res, p) => p.endsWith('.html') && res.setHeader('Cache-Control', 'no-cache') }));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  // ---------------- Socket.IO ----------------
  io.use(async (socket, next) => {
    const uid = verifyToken(parseCookie(socket.handshake.headers.cookie, COOKIE));
    if (!uid) return next(new Error('unauthorized'));
    const u = await repo.findUser(uid).catch(() => null);
    if (!u) return next(new Error('unauthorized'));
    socket.data.userId = uid;
    next();
  });

  io.on('connection', (socket) => {
    const userId: string = socket.data.userId;
    socket.join(`user:${userId}`);
    socket.join('lobby');
    online.set(userId, (online.get(userId) ?? 0) + 1);
    const joinedGames = new Set<string>();
    const freshUser = () => repo.findUser(userId).then((u) => {
      if (!u) throw new Error('계정을 찾을 수 없습니다.');
      return u;
    });
    type Ack = (r: any) => void;
    const handle =
      (fn: (data: any) => Promise<any> | any) =>
      async (data: any, ack?: Ack) => {
        try {
          const r = await fn(data ?? {});
          if (typeof ack === 'function') ack({ ok: true, ...(r ?? {}) });
        } catch (e: any) {
          if (typeof ack === 'function') ack({ ok: false, error: e?.message ?? '오류가 발생했습니다.' });
        }
      };

    // 파티 복귀
    const back = parties.reattach(socket, userId);
    if (back) socket.emit('party:state', back);

    socket.on('lobby:parties', handle(() => ({ parties: parties.listPublic() })));
    socket.on('party:mine', handle(() => ({ party: parties.mine(userId) ? parties.view(parties.mine(userId)!) : null })));
    socket.on('party:create', handle(async (d) => ({ party: await parties.create(socket, await freshUser(), d) })));
    socket.on('party:join', handle(async (d) => ({ party: await parties.join(socket, await freshUser(), d) })));
    socket.on('party:quick', handle(async () => ({ party: await parties.quick(socket, await freshUser()) })));
    socket.on('party:leave', handle(() => parties.leave(socket, userId)));
    socket.on('party:ready', handle((d) => parties.setReady(userId, !!d.ready)));
    socket.on('party:addBot', handle((d) => parties.addBot(userId, d.level as BotLevel)));
    socket.on('party:removeBot', handle((d) => parties.removeBot(userId, String(d.id))));
    socket.on('party:kick', handle((d) => parties.kick(userId, String(d.userId))));
    socket.on('party:update', handle((d) => parties.update(userId, d)));
    socket.on('party:password', handle((d) => parties.setPassword(userId, d.password || null)));
    socket.on('party:start', handle(async () => ({ gameId: await parties.start(userId) })));
    socket.on('party:invite', handle(async (d) => {
      const u = await freshUser();
      const p = parties.mine(userId);
      if (!p) throw new Error('먼저 파티를 만드세요.');
      if (!u.friends.includes(String(d.userId))) throw new Error('친구에게만 초대를 보낼 수 있습니다.');
      if (!(online.get(String(d.userId)) ?? 0)) throw new Error('친구가 접속 중이 아닙니다.');
      io.to(`user:${d.userId}`).emit('invite', { from: u.nickname, code: p.code, partyName: p.name });
    }));
    socket.on('party:refresh', handle(async () => {
      // 프로필(말/닉네임) 변경을 파티에 반영
      const p = parties.mine(userId);
      if (!p) return;
      const u = await freshUser();
      const m = p.members.find((x) => x.userId === userId);
      if (m) {
        m.nickname = u.nickname;
        m.avatar = u.avatar;
        m.piece = pieceRefFor(u);
        m.pet = petFor(u);
        m.color = u.settings?.color ?? null;
      }
      io.to(`party:${p.id}`).emit('party:state', parties.view(p));
    }));

    // 봇과 플레이
    socket.on('bot:start', handle(async (d) => {
      const u = await freshUser();
      const count = Math.min(3, Math.max(1, Math.floor(Number(d.bots) || 3)));
      const levels: BotLevel[] = Array.isArray(d.levels) ? d.levels : [];
      const names = ['알파봇', '베타봇', '감마봇'];
      const pieces = ['robot', 'ufo', 'dragon'];
      const players: NewPlayer[] = [
        { id: u._id, userId: u._id, name: u.nickname, isBot: false, piece: pieceRefFor(u), pet: petFor(u), color: u.settings?.color ?? null, avatar: u.avatar ? `/api/avatar/${u._id}` : null },
        ...Array.from({ length: count }, (_, i) => {
          const lv: BotLevel = ['easy', 'normal', 'hard'].includes(levels[i]) ? levels[i] : 'normal';
          return { id: `bot-${i}-${Date.now().toString(36)}`, userId: null, name: names[i], isBot: true, botLevel: lv, piece: { kind: 'preset' as const, id: pieces[i] } };
        }),
      ];
      const maxRounds = [0, 10, 15, 20, 30].includes(Number(d.maxRounds)) ? Number(d.maxRounds) : 20;
      const st = await games.create(players, { maxRounds, turnTimeoutSec: 90, halves: d.halves !== false, special: !!d.special }, 'bot', d.special ? '봇과 플레이 · 스페셜' : '봇과 플레이');
      return { gameId: st.id };
    }));

    // 게임
    socket.on('game:join', handle(async (d) => {
      const gid = String(d.gameId);
      const pid = await games.join(socket, userId, gid);
      joinedGames.add(gid);
      return { playerId: pid };
    }));
    socket.on('game:leave', handle(async (d) => {
      const gid = String(d.gameId);
      if (joinedGames.delete(gid)) await games.leave(socket, userId, gid);
    }));
    socket.on('game:action', handle(async (d) => {
      const gid = String(d.gameId);
      if (!joinedGames.has(gid)) throw new Error('게임에 접속되어 있지 않습니다.');
      const r = await games.action(userId, gid, d.action, typeof d.v === 'number' ? d.v : undefined, typeof d.cid === 'string' ? d.cid.slice(0, 64) : undefined);
      if (!r.ok) {
        const e: any = new Error(r.error);
        throw e;
      }
      return { version: r.version };
    }));
    socket.on('game:sync', handle(async (d) => {
      const g = await games.get(String(d.gameId));
      if (!g || !g.state.players.some((p) => p.userId === userId)) throw new Error('게임을 찾을 수 없습니다.');
      return { state: publicState(g.state) };
    }));
    socket.on('game:chat', handle(async (d) => {
      const gid = String(d.gameId);
      if (!joinedGames.has(gid)) return;
      await games.chat(userId, gid, String(d.text ?? ''), !!d.quick);
    }));

    socket.on('game:emote', handle(async (d) => {
      const gid = String(d.gameId);
      if (!joinedGames.has(gid)) return;
      await games.emote(userId, gid, String(d.emoji ?? ''));
    }));

    socket.on('disconnect', () => {
      const n = (online.get(userId) ?? 1) - 1;
      if (n > 0) online.set(userId, n);
      else {
        online.delete(userId);
        parties.disconnected(userId);
      }
      for (const gid of joinedGames) games.leave(socket, userId, gid).catch(() => {});
    });
  });

  process.on('unhandledRejection', (e: any) => {
    console.error('unhandledRejection', e);
    repo.logError({ at: new Date(), where: 'unhandledRejection', message: String(e?.message ?? e), stack: e?.stack }).catch(() => {});
  });

  server.listen(PORT, () => console.log(`🎲 월드마블 서버 실행 중: http://localhost:${PORT} (db: ${repo.mode})`));
}

main().catch((e) => {
  console.error('서버 시작 실패:', e);
  process.exit(1);
});
