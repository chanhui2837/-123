import crypto from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  addChat,
  applyAction,
  createGame,
  estimateAnimMs,
  expireLoanRequest,
  forceTimeoutAction,
  playerById,
  totalAssets,
  type NewPlayer,
  type Rng,
} from '../shared/engine.js';
import type { GameAction, GameEvent, GameSettings, GameState } from '../shared/types.js';
import { botDecide, botEvaluateLoan, botEvaluateTrade, botProposeTrade } from './bot.js';
import type { Repo } from './db.js';
import { computeRewards } from '../shared/shop.js';
import { EMOTES } from '../shared/board.js';
import { applyGameToDaily, rollDaily } from '../shared/daily.js';
import { withUserLock } from './locks.js';

/** 주사위·셔플은 서버의 암호학적 난수로만 결정 */
export const secureRng: Rng = (n) => crypto.randomInt(0, n);

const TURN_ACTIONS = new Set(['ROLL', 'USE_ESCAPE', 'BUY', 'PASS', 'BUILD', 'USE_WAIVER', 'SPACE_TRAVEL', 'SELL', 'SELL_CARD', 'GIVE_DEED', 'REQUEST_LOAN', 'REPAY_LOAN', 'PAY_DEBT', 'BANKRUPT', 'USE_ITEM']);

interface LiveGame {
  state: GameState;
  turnTimer?: NodeJS.Timeout;
  botTimer?: NodeJS.Timeout;
  loanTimer?: NodeJS.Timeout;
  loanBotTimers: Map<string, NodeJS.Timeout>;
  tradeTimers: Map<string, NodeJS.Timeout>;
  lock: Promise<unknown>;
  seen: Map<string, number>; // clientActionId -> 시간
  presence: Map<string, number>; // userId -> 연결 소켓 수
  joinedAt: Map<string, number>; // socket.id -> 입장 시각 (플레이 시간 집계)
  botProposedTurn: Map<string, number>;
  lastTouched: number;
  saveQueued: boolean;
}

/** 클라이언트에 보낼 상태: 카드 덱 순서 등 숨길 정보 제거 */
export function publicState(st: GameState) {
  const { deck, ...rest } = st;
  return { ...rest, deck: [], deckLeft: deck.length - st.deckPos } as GameState & { deckLeft: number };
}

export class GameManager {
  live = new Map<string, LiveGame>();
  constructor(private repo: Repo, private io: Server) {
    // 오래 비활성인 게임은 메모리에서 내린다(DB에는 저장되어 있음)
    setInterval(() => this.evict(), 5 * 60_000).unref();
  }

  private room(id: string) {
    return `game:${id}`;
  }

  private async withLock<T>(g: LiveGame, fn: () => Promise<T>): Promise<T> {
    const run = g.lock.then(fn, fn);
    g.lock = run.catch(() => undefined);
    return run;
  }

  async get(id: string): Promise<LiveGame | null> {
    const cached = this.live.get(id);
    if (cached) return cached;
    const doc = await this.repo.loadGame(id);
    if (!doc) return null;
    // 원작 금액표(천원 단위) 적용 전 버전의 게임은 복원하지 않음
    if (!doc.state.heldCards) return null;
    // 동시 로드 경쟁 방지
    const again = this.live.get(id);
    if (again) return again;
    const st = doc.state;
    // 복구 시 사람 플레이어는 모두 미접속으로 시작
    for (const p of st.players) if (!p.isBot) p.connected = false;
    const g: LiveGame = {
      state: st,
      tradeTimers: new Map(),
      loanBotTimers: new Map(),
      lock: Promise.resolve(),
      seen: new Map(),
      presence: new Map(),
      joinedAt: new Map(),
      botProposedTurn: new Map(),
      lastTouched: Date.now(),
      saveQueued: false,
    };
    this.live.set(id, g);
    return g;
  }

  async create(players: NewPlayer[], settings: Partial<GameSettings> & { maxRounds: number; turnTimeoutSec: number }, mode: GameState['mode'], partyName?: string) {
    const id = crypto.randomUUID();
    const st = createGame(id, players, settings, mode, secureRng, partyName);
    const g: LiveGame = {
      state: st,
      tradeTimers: new Map(),
      loanBotTimers: new Map(),
      lock: Promise.resolve(),
      seen: new Map(),
      presence: new Map(),
      joinedAt: new Map(),
      botProposedTurn: new Map(),
      lastTouched: Date.now(),
      saveQueued: false,
    };
    this.live.set(id, g);
    await this.persist(g);
    return st;
  }

  private async persist(g: LiveGame) {
    const st = g.state;
    await this.repo.saveGame({
      _id: st.id,
      state: st,
      userIds: st.players.filter((p) => p.userId).map((p) => p.userId!),
      status: st.status,
      mode: st.mode,
      updatedAt: new Date(),
    });
  }

  /** 채팅/접속 상태처럼 잦은 변경은 묶어서 저장 */
  private persistSoon(g: LiveGame) {
    if (g.saveQueued) return;
    g.saveQueued = true;
    setTimeout(() => {
      g.saveQueued = false;
      this.withLock(g, () => this.persist(g)).catch((e) => this.err('persistSoon', e));
    }, 1500);
  }

  private err(where: string, e: unknown) {
    const er = e as Error;
    console.error(`[${where}]`, er?.message);
    this.repo.logError({ at: new Date(), where, message: String(er?.message ?? e), stack: er?.stack }).catch(() => {});
  }

  humansConnected(g: LiveGame) {
    return g.state.players.some((p) => !p.isBot && !p.bankrupt && p.connected);
  }

  // ------------------------------------------------------------
  // 접속 / 퇴장
  // ------------------------------------------------------------
  async join(socket: Socket, userId: string, gameId: string) {
    const g = await this.get(gameId);
    if (!g) throw new Error('게임을 찾을 수 없습니다.');
    const me = g.state.players.find((p) => p.userId === userId);
    if (!me) throw new Error('이 게임의 참가자가 아닙니다.');
    await socket.join(this.room(gameId));
    g.presence.set(userId, (g.presence.get(userId) ?? 0) + 1);
    g.joinedAt.set(socket.id, Date.now());
    g.lastTouched = Date.now();
    const was = me.connected;
    me.connected = true;
    if (!was) {
      this.io.to(this.room(gameId)).emit('game:presence', { gameId, player: me.id, connected: true });
      this.persistSoon(g);
    }
    socket.emit('game:state', { state: publicState(g.state), events: [], you: me.id });
    this.schedule(g, []);
    return me.id;
  }

  async leave(socket: Socket, userId: string, gameId: string) {
    const g = this.live.get(gameId);
    if (!g) return;
    socket.leave(this.room(gameId));
    const started = g.joinedAt.get(socket.id);
    if (started) {
      g.joinedAt.delete(socket.id);
      const ms = Math.min(Date.now() - started, 12 * 3600_000);
      this.repo.incUserStats(userId, { playMs: ms }).catch((e) => this.err('playMs', e));
    }
    const n = (g.presence.get(userId) ?? 1) - 1;
    if (n > 0) {
      g.presence.set(userId, n);
      return;
    }
    g.presence.delete(userId);
    const me = g.state.players.find((p) => p.userId === userId);
    if (me && me.connected) {
      me.connected = false;
      this.io.to(this.room(gameId)).emit('game:presence', { gameId, player: me.id, connected: false });
      this.persistSoon(g);
      this.schedule(g, []);
    }
  }

  // ------------------------------------------------------------
  // 행동 처리
  // ------------------------------------------------------------
  async action(userId: string, gameId: string, action: GameAction, expectedVersion?: number, clientActionId?: string) {
    const g = await this.get(gameId);
    if (!g) return { ok: false, error: '게임을 찾을 수 없습니다.' };
    return this.withLock(g, async () => {
      const me = g.state.players.find((p) => p.userId === userId);
      if (!me) return { ok: false, error: '이 게임의 참가자가 아닙니다.' };
      if (!action || typeof action !== 'object' || typeof (action as any).type !== 'string') return { ok: false, error: '잘못된 요청입니다.' };
      if (clientActionId) {
        if (g.seen.has(clientActionId)) return { ok: false, error: '이미 처리된 요청입니다.', duplicate: true };
        g.seen.set(clientActionId, Date.now());
        if (g.seen.size > 500) {
          const cut = Date.now() - 10 * 60_000;
          for (const [k, t] of g.seen) if (t < cut) g.seen.delete(k);
        }
      }
      if (TURN_ACTIONS.has(action.type) && typeof expectedVersion === 'number' && expectedVersion !== g.state.version) {
        return { ok: false, error: '화면이 최신 상태가 아닙니다. 다시 시도하세요.', stale: true, version: g.state.version };
      }
      return this.applyAndBroadcast(g, me.id, action);
    });
  }

  private async applyAndBroadcast(g: LiveGame, playerId: string, action: GameAction) {
    const r = applyAction(g.state, playerId, action, secureRng);
    if (!r.ok) return { ok: false, error: r.error };
    const wasPlaying = g.state.status === 'playing';
    g.state = r.state;
    if (wasPlaying && g.state.status === 'finished') g.state.rewards = computeRewards(g.state);
    g.lastTouched = Date.now();
    try {
      await this.persist(g);
    } catch (e) {
      this.err('persist', e);
    }
    this.io.to(this.room(g.state.id)).emit('game:update', { state: publicState(g.state), events: r.events });
    if (wasPlaying && g.state.status === 'finished') await this.onFinished(g);
    this.schedule(g, r.events);
    return { ok: true, version: g.state.version };
  }

  async chat(userId: string, gameId: string, text: string, quick: boolean) {
    const g = await this.get(gameId);
    if (!g) return;
    const me = g.state.players.find((p) => p.userId === userId);
    if (!me) return;
    const entry = addChat(g.state, me.id, text, quick);
    if (!entry) return;
    this.io.to(this.room(gameId)).emit('game:chat', { gameId, entry });
    this.persistSoon(g);
  }

  private lastEmote = new Map<string, number>();
  async emote(userId: string, gameId: string, emoji: string) {
    if (!EMOTES.includes(emoji)) return;
    const now = Date.now();
    if (now - (this.lastEmote.get(userId) ?? 0) < 800) return;
    this.lastEmote.set(userId, now);
    const g = await this.get(gameId);
    const me = g?.state.players.find((p) => p.userId === userId);
    if (!g || !me || me.bankrupt) return;
    this.io.to(this.room(gameId)).emit('game:emote', { gameId, player: me.id, emoji });
  }

  private botChat(g: LiveGame, botId: string, text: string) {
    const entry = addChat(g.state, botId, text, true);
    if (entry) this.io.to(this.room(g.state.id)).emit('game:chat', { gameId: g.state.id, entry });
  }

  // ------------------------------------------------------------
  // 스케줄: 봇 행동, 턴 시간 초과, 봇의 거래 응답
  // ------------------------------------------------------------
  private schedule(g: LiveGame, events: GameEvent[]) {
    clearTimeout(g.turnTimer);
    clearTimeout(g.botTimer);
    const st = g.state;
    if (st.status !== 'playing') return;
    const anim = estimateAnimMs(events);
    const active = this.humansConnected(g);

    // 봇에게 온 거래 제안 응답
    for (const tr of st.trades) {
      if (tr.status !== 'pending' || g.tradeTimers.has(tr.id)) continue;
      const to = playerById(st, tr.to);
      if (!to?.isBot) continue;
      const t = setTimeout(() => {
        g.tradeTimers.delete(tr.id);
        this.withLock(g, async () => {
          const cur = g.state.trades.find((x) => x.id === tr.id);
          if (!cur || cur.status !== 'pending') return;
          const accept = botEvaluateTrade(g.state, to.id, cur);
          this.botChat(g, to.id, accept ? '좋아요, 거래합시다! 🤝' : '그 조건은 어렵겠네요 🙅');
          await this.applyAndBroadcast(g, to.id, { type: 'RESPOND_TRADE', tradeId: tr.id, accept });
        }).catch((e) => this.err('botTrade', e));
      }, 1800 + anim);
      g.tradeTimers.set(tr.id, t);
    }

    // 대출 신청: 봇은 판단해서 응답, 45초가 지나면 자동 취소
    clearTimeout(g.loanTimer);
    const lr = st.loanRequest;
    if (lr) {
      for (const p of st.players) {
        if (!p.isBot || p.bankrupt || p.id === lr.player || lr.responses[p.id] !== undefined) continue;
        const key = `${lr.id}:${p.id}`;
        if (g.loanBotTimers.has(key)) continue;
        g.loanBotTimers.set(
          key,
          setTimeout(() => {
            this.withLock(g, async () => {
              const cur = g.state.loanRequest;
              if (!cur || cur.id !== lr.id || cur.responses[p.id] !== undefined) return;
              const accept = botEvaluateLoan(g.state, p.id, cur);
              this.botChat(g, p.id, accept ? '대출 찬성합니다 👍' : '대출은 반대예요 🙅');
              await this.applyAndBroadcast(g, p.id, { type: 'RESPOND_LOAN', accept });
            }).catch((e) => this.err('botLoan', e));
          }, 1500 + anim + secureRng(1500)),
        );
      }
      const left = Math.max(1000, 45_000 - (Date.now() - lr.createdAt));
      g.loanTimer = setTimeout(() => {
        this.withLock(g, async () => {
          const r = expireLoanRequest(g.state, 44_000);
          if (!r) return;
          g.state = r.state;
          await this.persist(g).catch((e) => this.err('persist', e));
          this.io.to(this.room(g.state.id)).emit('game:update', { state: publicState(g.state), events: r.events });
          this.schedule(g, r.events);
        }).catch((e) => this.err('loanExpire', e));
      }, left);
    }

    const cur = st.players[st.current];
    if (cur.isBot) {
      if (!active) return; // 지켜보는 사람이 없으면 일시정지 (이어하기 시 재개)
      g.botTimer = setTimeout(() => {
        this.withLock(g, async () => {
          if (g.state.status !== 'playing') return;
          const now = g.state.players[g.state.current];
          if (now.id !== cur.id) return;
          // 가끔 굴리기 전에 거래 제안
          if (g.state.phase === 'roll' && g.botProposedTurn.get(now.id) !== g.state.turnCounter) {
            g.botProposedTurn.set(now.id, g.state.turnCounter);
            if (secureRng(100) < 25) {
              const pa = botProposeTrade(g.state, now.id);
              if (pa) {
                const r = await this.applyAndBroadcast(g, now.id, pa);
                if (r.ok) return; // 다음 스케줄에서 굴림
              }
            }
          }
          const a = botDecide(g.state, now.id);
          if (a) await this.applyAndBroadcast(g, now.id, a);
        }).catch((e) => this.err('bot', e));
      }, anim + 900);
      return;
    }

    // 사람 플레이어 시간 초과
    let limit: number | null = st.settings.turnTimeoutSec * 1000 + anim;
    if (!cur.connected) limit = st.mode === 'bot' ? null : 25_000 + anim;
    if (limit == null) return;
    g.turnTimer = setTimeout(() => {
      this.withLock(g, async () => {
        if (g.state.status !== 'playing') return;
        const now = g.state.players[g.state.current];
        if (now.id !== cur.id) return;
        const a = forceTimeoutAction(g.state);
        if (!a) {
          this.schedule(g, []);
          return;
        }
        g.state.log.push({ t: Date.now(), text: `⏰ ${now.name}님의 시간이 초과되어 자동으로 진행합니다.`, kind: 'system', player: now.id });
        await this.applyAndBroadcast(g, now.id, a);
      }).catch((e) => this.err('timeout', e));
    }, limit);
  }

  private async onFinished(g: LiveGame) {
    const st = g.state;
    const ranking = st.ranking ?? [];
    const dur = (st.finishedAt ?? Date.now()) - st.startedAt;
    const players = ranking.map((pid, i) => {
      const p = playerById(st, pid)!;
      return { name: p.name, isBot: p.isBot, rank: i + 1, assets: totalAssets(st, pid) };
    });
    for (const p of st.players) {
      if (!p.userId) continue;
      const rank = ranking.indexOf(p.id) + 1;
      try {
        const inserted = await this.repo.insertRecord({
          _id: `${st.id}:${p.userId}`,
          gameId: st.id,
          userId: p.userId,
          rank,
          playerCount: st.players.length,
          won: rank === 1,
          mode: st.mode,
          durationMs: dur,
          finalAssets: totalAssets(st, p.id),
          players,
          finishedAt: new Date(st.finishedAt ?? Date.now()),
          coins: st.rewards?.[p.id]?.coins ?? 0,
          trophies: st.rewards?.[p.id]?.trophies ?? 0,
        });
        // 기록이 새로 생길 때만 통계·보상 반영 → 중복 지급 방지
        if (inserted) {
          await this.repo.incUserStats(p.userId, { plays: 1, wins: rank === 1 ? 1 : 0 });
          const rw = st.rewards?.[p.id];
          if (rw) await this.repo.addRewards(p.userId, rw.coins, rw.trophies);
          // 일일 미션 진행도
          const uid = p.userId;
          await withUserLock(uid, async () => {
            const u = await this.repo.findUser(uid);
            if (!u) return;
            const d = applyGameToDaily(rollDaily(uid, u.daily), st, p.id);
            await this.repo.updateUser(uid, { daily: d });
          });
        }
      } catch (e) {
        this.err('record', e);
      }
    }
  }

  private evict() {
    const cut = Date.now() - 30 * 60_000;
    for (const [id, g] of this.live) {
      if (g.presence.size === 0 && g.lastTouched < cut) {
        clearTimeout(g.turnTimer);
        clearTimeout(g.botTimer);
        clearTimeout(g.loanTimer);
        for (const t of g.tradeTimers.values()) clearTimeout(t);
        for (const t of g.loanBotTimers.values()) clearTimeout(t);
        this.withLock(g, () => this.persist(g))
          .catch((e) => this.err('evict', e))
          .finally(() => this.live.delete(id));
      }
    }
  }
}
