import { io, type Socket } from 'socket.io-client';

export interface UserSettings {
  master: number;
  sfx: number;
  bgm: number;
  sfxOn: boolean;
  bgmOn: boolean;
  animSpeed: number;
  showCustomPieces: boolean;
  color?: string | null;
  /** 게임판 연출(구름·비행기·물결·빛 자국·카메라) */
  boardFx?: boolean;
}

export interface Me {
  id: string;
  username: string;
  nickname: string;
  avatar: string | null;
  piece: { kind: 'preset'; id: string } | { kind: 'custom' };
  hasCustomPiece: boolean;
  customRev: number;
  settings: UserSettings;
  stats: { plays: number; wins: number; playMs: number; winRate: number };
  tutorialDone: boolean;
  coins: number;
  trophies: number;
  ownedPieces: string[];
  ownedPets: string[];
  pet: string | null;
  isAdmin?: boolean;
  createdAt: string;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error ?? `요청 실패 (${res.status})`, res.status);
  return data as T;
}

// ------------------------------------------------------------
// 소켓 (로그인 후 1개만 유지)
// ------------------------------------------------------------
let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({ transports: ['websocket', 'polling'], withCredentials: true, reconnectionDelay: 800, reconnectionDelayMax: 4000 });
  }
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}

export function emit<T = any>(event: string, data?: unknown, timeout = 10000): Promise<T> {
  const s = getSocket();
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('서버 응답이 없습니다. 연결 상태를 확인하세요.')), timeout);
    s.emit(event, data ?? {}, (r: any) => {
      clearTimeout(t);
      if (r?.ok) resolve(r as T);
      else reject(new Error(r?.error ?? '요청이 실패했습니다.'));
    });
  });
}

export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function formatDuration(ms: number) {
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}분`;
  const h = Math.floor(m / 60);
  return `${h}시간 ${m % 60}분`;
}
