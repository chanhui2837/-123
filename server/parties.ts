import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Server, Socket } from 'socket.io';
import type { BotLevel, PieceRef } from '../shared/types.js';
import type { NewPlayer } from '../shared/engine.js';
import type { GameManager } from './games.js';
import type { UserDoc } from './db.js';
import { canUsePiece, petById } from '../shared/shop.js';
import { PIECE_IDS } from '../shared/pieces.js';

export interface Member {
  userId: string;
  nickname: string;
  avatar: string | null;
  piece: PieceRef;
  pet: string | null;
  color: string | null;
  ready: boolean;
  online: boolean;
  goneTimer?: NodeJS.Timeout;
}

export interface Party {
  id: string;
  code: string;
  name: string;
  isPublic: boolean;
  passwordHash: string | null;
  maxPlayers: number;
  hostId: string;
  members: Member[];
  bots: { id: string; level: BotLevel; name: string; piece: string }[];
  settings: { maxRounds: number; turnTimeoutSec: number; halves: boolean; special: boolean };
  createdAt: number;
  quick: boolean;
}

const BOT_NAMES = ['알파봇', '베타봇', '감마봇', '델타봇', '오메가봇', '시그마봇'];
const BOT_PIECES = ['robot', 'ufo', 'dragon', 'rocket', 'tank', 'penguin'];

export function pieceRefFor(u: UserDoc): PieceRef {
  if (u.piece.kind === 'custom' && u.customPiece) return { kind: 'custom', userId: u._id, rev: u.customRev };
  const id = u.piece.kind === 'preset' ? u.piece.id : 'car';
  return { kind: 'preset', id: PIECE_IDS.includes(id) && canUsePiece({ kind: 'preset', id }, u.ownedPieces ?? []) ? id : 'car' };
}

/** 장착한 펫 (가지고 있을 때만) */
export function petFor(u: UserDoc): string | null {
  return u.pet && (u.ownedPets ?? []).includes(u.pet) && petById(u.pet) ? u.pet : null;
}

function newCode(existing: Set<string>) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = '';
    for (let i = 0; i < 6; i++) c += chars[crypto.randomInt(0, chars.length)];
    if (!existing.has(c)) return c;
  }
}

export class PartyManager {
  parties = new Map<string, Party>();
  byUser = new Map<string, string>(); // userId -> partyId
  constructor(private io: Server, private games: GameManager) {}

  private room(p: Party) {
    return `party:${p.id}`;
  }

  view(p: Party) {
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      isPublic: p.isPublic,
      hasPassword: !!p.passwordHash,
      maxPlayers: p.maxPlayers,
      hostId: p.hostId,
      members: p.members.map(({ goneTimer, ...m }) => m),
      bots: p.bots,
      settings: p.settings,
      quick: p.quick,
    };
  }

  listPublic() {
    return [...this.parties.values()]
      .filter((p) => p.isPublic)
      .map((p) => ({
        id: p.id,
        name: p.name,
        hasPassword: !!p.passwordHash,
        count: p.members.length + p.bots.length,
        maxPlayers: p.maxPlayers,
        host: p.members.find((m) => m.userId === p.hostId)?.nickname ?? '',
        maxRounds: p.settings.maxRounds,
        special: p.settings.special,
      }));
  }

  private broadcast(p: Party) {
    this.io.to(this.room(p)).emit('party:state', this.view(p));
    this.io.to('lobby').emit('party:list', this.listPublic());
  }

  mine(userId: string) {
    const id = this.byUser.get(userId);
    return id ? this.parties.get(id) ?? null : null;
  }

  async create(socket: Socket, u: UserDoc, opts: any, quick = false) {
    if (this.mine(u._id)) this.leave(socket, u._id);
    const name = String(opts?.name ?? '').trim().slice(0, 20) || `${u.nickname}님의 파티`;
    const maxPlayers = Math.min(4, Math.max(2, Math.floor(Number(opts?.maxPlayers) || 4)));
    const pw = typeof opts?.password === 'string' && opts.password.length > 0 ? opts.password.slice(0, 20) : null;
    const codes = new Set([...this.parties.values()].map((p) => p.code));
    const p: Party = {
      id: crypto.randomUUID(),
      code: newCode(codes),
      name,
      isPublic: opts?.isPublic !== false,
      passwordHash: pw ? await bcrypt.hash(pw, 8) : null,
      maxPlayers,
      hostId: u._id,
      members: [],
      bots: [],
      settings: {
        maxRounds: [0, 10, 15, 20, 30].includes(Number(opts?.maxRounds)) ? Number(opts.maxRounds) : 20,
        turnTimeoutSec: [30, 60, 90].includes(Number(opts?.turnTimeoutSec)) ? Number(opts.turnTimeoutSec) : 60,
        halves: opts?.halves !== false,
        special: !!opts?.special,
      },
      createdAt: Date.now(),
      quick,
    };
    this.parties.set(p.id, p);
    this.addMember(socket, p, u);
    return this.view(p);
  }

  private addMember(socket: Socket, p: Party, u: UserDoc) {
    let m = p.members.find((x) => x.userId === u._id);
    if (!m) {
      m = { userId: u._id, nickname: u.nickname, avatar: u.avatar, piece: pieceRefFor(u), pet: petFor(u), color: u.settings?.color ?? null, ready: u._id === p.hostId, online: true };
      p.members.push(m);
    }
    clearTimeout(m.goneTimer);
    m.online = true;
    this.byUser.set(u._id, p.id);
    socket.join(this.room(p));
    this.broadcast(p);
  }

  async join(socket: Socket, u: UserDoc, q: { code?: string; id?: string; password?: string }) {
    const p = q.id
      ? this.parties.get(String(q.id))
      : [...this.parties.values()].find((x) => x.code === String(q.code ?? '').trim().toUpperCase());
    if (!p) throw new Error('파티를 찾을 수 없습니다. 초대 코드를 확인하세요.');
    const already = p.members.some((m) => m.userId === u._id);
    if (!already) {
      if (p.members.length + p.bots.length >= p.maxPlayers) throw new Error('파티 인원이 가득 찼습니다.');
      // 초대 코드로 들어오면 비밀번호 면제, 목록에서 들어오면 비밀번호 확인
      if (p.passwordHash && !q.code) {
        if (!q.password || !(await bcrypt.compare(String(q.password), p.passwordHash))) throw new Error('비밀번호가 틀렸습니다.');
      }
      const prev = this.mine(u._id);
      if (prev && prev.id !== p.id) this.leave(socket, u._id);
    }
    this.addMember(socket, p, u);
    return this.view(p);
  }

  /** 소켓 재연결 시 기존 파티 방 복귀 */
  reattach(socket: Socket, userId: string) {
    const p = this.mine(userId);
    if (!p) return null;
    const m = p.members.find((x) => x.userId === userId);
    if (m) {
      clearTimeout(m.goneTimer);
      m.online = true;
    }
    socket.join(this.room(p));
    this.broadcast(p);
    return this.view(p);
  }

  leave(socket: Socket | null, userId: string) {
    const p = this.mine(userId);
    if (!p) return;
    this.byUser.delete(userId);
    p.members = p.members.filter((m) => m.userId !== userId);
    socket?.leave(this.room(p));
    if (p.members.length === 0) {
      this.parties.delete(p.id);
      this.io.to('lobby').emit('party:list', this.listPublic());
      return;
    }
    if (p.hostId === userId) {
      p.hostId = p.members[0].userId;
      p.members[0].ready = true;
    }
    this.broadcast(p);
  }

  /** 연결이 끊긴 멤버는 40초 후 자동 퇴장 */
  disconnected(userId: string) {
    const p = this.mine(userId);
    if (!p) return;
    const m = p.members.find((x) => x.userId === userId);
    if (!m) return;
    m.online = false;
    this.broadcast(p);
    m.goneTimer = setTimeout(() => {
      if (!m.online) {
        this.leave(null, userId);
        this.io.in(`user:${userId}`).socketsLeave(this.room(p));
      }
    }, 40_000);
  }

  private requireHost(userId: string) {
    const p = this.mine(userId);
    if (!p) throw new Error('파티에 참가하고 있지 않습니다.');
    if (p.hostId !== userId) throw new Error('방장만 할 수 있습니다.');
    return p;
  }

  setReady(userId: string, ready: boolean) {
    const p = this.mine(userId);
    if (!p) throw new Error('파티에 참가하고 있지 않습니다.');
    const m = p.members.find((x) => x.userId === userId)!;
    m.ready = p.hostId === userId ? true : !!ready;
    this.broadcast(p);
  }

  addBot(userId: string, level: BotLevel) {
    const p = this.requireHost(userId);
    if (p.members.length + p.bots.length >= p.maxPlayers) throw new Error('인원이 가득 찼습니다.');
    const lv: BotLevel = ['easy', 'normal', 'hard'].includes(level) ? level : 'normal';
    const used = new Set(p.bots.map((b) => b.name));
    const name = BOT_NAMES.find((n) => !used.has(n)) ?? `봇${p.bots.length + 1}`;
    p.bots.push({ id: `bot-${crypto.randomUUID().slice(0, 8)}`, level: lv, name, piece: BOT_PIECES[p.bots.length % BOT_PIECES.length] });
    this.broadcast(p);
  }

  removeBot(userId: string, botId: string) {
    const p = this.requireHost(userId);
    p.bots = p.bots.filter((b) => b.id !== botId);
    this.broadcast(p);
  }

  kick(userId: string, target: string) {
    const p = this.requireHost(userId);
    if (target === userId) throw new Error('자기 자신은 내보낼 수 없습니다.');
    if (!p.members.some((m) => m.userId === target)) throw new Error('멤버가 아닙니다.');
    this.leave(null, target);
    this.io.in(`user:${target}`).socketsLeave(this.room(p));
    this.io.to(`user:${target}`).emit('party:kicked', { name: p.name });
  }

  update(userId: string, opts: any) {
    const p = this.requireHost(userId);
    if (opts.name !== undefined) p.name = String(opts.name).trim().slice(0, 20) || p.name;
    if (opts.isPublic !== undefined) p.isPublic = !!opts.isPublic;
    if (opts.maxPlayers !== undefined) {
      const n = Math.min(4, Math.max(2, Math.floor(Number(opts.maxPlayers) || 4)));
      if (n < p.members.length + p.bots.length) throw new Error('현재 인원보다 적게 설정할 수 없습니다.');
      p.maxPlayers = n;
    }
    if (opts.maxRounds !== undefined && [0, 10, 15, 20, 30].includes(Number(opts.maxRounds))) p.settings.maxRounds = Number(opts.maxRounds);
    if (opts.turnTimeoutSec !== undefined && [30, 60, 90].includes(Number(opts.turnTimeoutSec))) p.settings.turnTimeoutSec = Number(opts.turnTimeoutSec);
    if (opts.halves !== undefined) p.settings.halves = !!opts.halves;
    if (opts.special !== undefined) p.settings.special = !!opts.special;
    this.broadcast(p);
  }

  async setPassword(userId: string, pw: string | null) {
    const p = this.requireHost(userId);
    p.passwordHash = pw ? await bcrypt.hash(String(pw).slice(0, 20), 8) : null;
    this.broadcast(p);
  }

  async start(userId: string) {
    const p = this.requireHost(userId);
    const total = p.members.length + p.bots.length;
    if (total < 2) throw new Error('2명 이상이어야 시작할 수 있습니다. 봇을 추가해 보세요.');
    const notReady = p.members.filter((m) => !m.ready);
    if (notReady.length) throw new Error(`${notReady.map((m) => m.nickname).join(', ')}님이 아직 준비하지 않았습니다.`);
    const offline = p.members.filter((m) => !m.online);
    if (offline.length) throw new Error(`${offline.map((m) => m.nickname).join(', ')}님의 연결이 끊겨 있습니다.`);
    const players: NewPlayer[] = [
      ...p.members.map((m) => ({ id: m.userId, userId: m.userId, name: m.nickname, isBot: false, piece: m.piece, pet: m.pet, color: m.color, avatar: m.avatar ? `/api/avatar/${m.userId}` : null })),
      ...p.bots.map((b) => ({ id: b.id, userId: null, name: b.name, isBot: true, botLevel: b.level, piece: { kind: 'preset' as const, id: b.piece } })),
    ];
    const st = await this.games.create(players, p.settings, p.quick ? 'quick' : 'party', p.name);
    for (const m of p.members) this.byUser.delete(m.userId);
    this.parties.delete(p.id);
    this.io.to(this.room(p)).emit('party:started', { gameId: st.id });
    this.io.in(this.room(p)).socketsLeave(this.room(p));
    this.io.to('lobby').emit('party:list', this.listPublic());
    return st.id;
  }

  /** 빠른 게임: 비밀번호 없는 대기 중 공개 파티에 들어가거나 새로 만든다 */
  async quick(socket: Socket, u: UserDoc) {
    const cand = [...this.parties.values()]
      .filter((p) => p.isPublic && !p.passwordHash && p.members.length + p.bots.length < p.maxPlayers)
      .sort((a, b) => b.members.length - a.members.length || a.createdAt - b.createdAt)[0];
    if (cand) return this.join(socket, u, { id: cand.id });
    return this.create(socket, u, { name: '빠른 게임', isPublic: true, maxPlayers: 4, maxRounds: 20 }, true);
  }
}
