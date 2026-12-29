import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { Repo, UserDoc } from './db.js';
import { DEFAULT_SETTINGS } from './db.js';
import { WELCOME_COINS } from '../shared/shop.js';

export const COOKIE = 'wm_token';
const SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-secret-change-me');
if (!SECRET) {
  console.error('⚠️  JWT_SECRET이 없습니다. 임시 비밀키를 생성합니다(재시작 시 모든 로그인이 풀립니다).');
}
const KEY = SECRET || crypto.randomBytes(32).toString('hex');

export function signToken(userId: string) {
  return jwt.sign({ uid: userId }, KEY, { expiresIn: '30d' });
}

export function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const p = jwt.verify(token, KEY) as { uid?: string };
    return typeof p.uid === 'string' ? p.uid : null;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 3600 * 1000,
    path: '/',
  });
}

export function parseCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
}

export const USERNAME_RE = /^[a-zA-Z0-9_]{4,16}$/;

export function validatePassword(pw: unknown): string | null {
  if (typeof pw !== 'string') return '비밀번호를 입력하세요.';
  if (pw.length < 8 || pw.length > 64) return '비밀번호는 8~64자여야 합니다.';
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return '비밀번호에는 영문과 숫자가 모두 포함되어야 합니다.';
  return null;
}

export function validateNickname(n: unknown): string | null {
  if (typeof n !== 'string') return '닉네임을 입력하세요.';
  const t = n.trim();
  if (t.length < 2 || t.length > 10) return '닉네임은 2~10자여야 합니다.';
  if (/[<>"'`\\]/.test(t)) return '닉네임에 사용할 수 없는 문자가 있습니다.';
  return null;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 11);
}
export async function checkPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export function newUser(username: string, passwordHash: string, nickname: string): UserDoc {
  const now = new Date();
  return {
    _id: crypto.randomUUID(),
    username: username.toLowerCase(),
    passwordHash,
    nickname: nickname.trim(),
    avatar: null,
    piece: { kind: 'preset', id: 'car' },
    customPiece: null,
    customRev: 0,
    settings: { ...DEFAULT_SETTINGS },
    stats: { plays: 0, wins: 0, playMs: 0 },
    friends: [],
    tutorialDone: false,
    coins: WELCOME_COINS,
    trophies: 0,
    ownedPieces: [],
    ownedPets: [],
    pet: null,
    createdAt: now,
    lastLoginAt: now,
  };
}

/** 로그인 시도 제한 (IP+아이디 기준, 10분에 10회) */
const attempts = new Map<string, { n: number; until: number }>();
export function rateLimited(key: string): boolean {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < now) {
    attempts.set(key, { n: 1, until: now + 10 * 60_000 });
    return false;
  }
  a.n++;
  return a.n > 10;
}

export function requireAuth(repo: Repo) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const uid = verifyToken(req.cookies?.[COOKIE]);
    if (!uid) return res.status(401).json({ error: '로그인이 필요합니다.' });
    const user = await repo.findUser(uid);
    if (!user) return res.status(401).json({ error: '계정을 찾을 수 없습니다.' });
    (req as any).user = user;
    next();
  };
}

export function publicUser(u: UserDoc) {
  const plays = u.stats.plays;
  return {
    id: u._id,
    username: u.username,
    isAdmin: isAdmin(u),
    nickname: u.nickname,
    avatar: u.avatar,
    piece: u.piece,
    hasCustomPiece: !!u.customPiece,
    customRev: u.customRev,
    settings: { ...DEFAULT_SETTINGS, ...u.settings },
    stats: { ...u.stats, winRate: plays ? Math.round((u.stats.wins / plays) * 1000) / 10 : 0 },
    tutorialDone: u.tutorialDone,
    coins: u.coins ?? 0,
    trophies: u.trophies ?? 0,
    ownedPieces: u.ownedPieces ?? [],
    ownedPets: u.ownedPets ?? [],
    pet: u.pet ?? null,
    daily: u.daily ?? null,
    createdAt: u.createdAt,
  };
}

/** 관리자 아이디 (환경변수 ADMIN_USERNAMES, 쉼표 구분. 기본: chanhui2837) */
export const ADMIN_USERNAMES = new Set(
  (process.env.ADMIN_USERNAMES ?? 'chanhui2837')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean),
);
export function isAdmin(u: { username: string }) {
  return ADMIN_USERNAMES.has(u.username.toLowerCase());
}
