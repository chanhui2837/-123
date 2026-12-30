import type { DailyState } from '../shared/daily.js';
// 데이터 저장소: MongoDB (운영) / 메모리 (MONGODB_URI가 없는 로컬 개발·테스트 전용)
import { MongoClient, type Collection, type Db } from 'mongodb';
import type { GameState } from '../shared/types.js';

export interface UserSettings {
  master: number;
  sfx: number;
  bgm: number;
  sfxOn: boolean;
  bgmOn: boolean;
  animSpeed: number; // 0.5 ~ 2
  showCustomPieces: boolean;
  /** 게임 속 내 색 (null이면 자동) */
  color?: string | null;
  boardFx?: boolean;
}

export interface UserDoc {
  _id: string;
  username: string; // 소문자
  passwordHash: string;
  nickname: string;
  avatar: string | null; // data URL (작게 리사이즈된 이미지)
  piece: { kind: 'preset'; id: string } | { kind: 'custom' };
  customPiece: string | null; // PNG data URL
  customRev: number;
  settings: UserSettings;
  stats: { plays: number; wins: number; playMs: number };
  friends: string[];
  tutorialDone: boolean;
  /** 상점 */
  coins?: number;
  trophies?: number;
  ownedPieces?: string[];
  ownedPets?: string[];
  pet?: string | null;
  /** 출석·일일 미션 */
  daily?: DailyState;
  createdAt: Date;
  lastLoginAt: Date;
}

export interface GameDoc {
  _id: string;
  state: GameState;
  userIds: string[];
  status: 'playing' | 'finished';
  mode: string;
  updatedAt: Date;
}

export interface RecordDoc {
  _id: string; // `${gameId}:${userId}`
  gameId: string;
  userId: string;
  rank: number;
  playerCount: number;
  won: boolean;
  mode: string;
  durationMs: number;
  finalAssets: number;
  players: { name: string; isBot: boolean; rank: number; assets: number }[];
  finishedAt: Date;
  coins?: number;
  trophies?: number;
}

export interface ErrorDoc {
  at: Date;
  where: string;
  message: string;
  stack?: string;
}

export const DEFAULT_SETTINGS: UserSettings = {
  master: 0.8,
  sfx: 0.8,
  bgm: 0.45,
  sfxOn: true,
  bgmOn: true,
  animSpeed: 1,
  showCustomPieces: true,
  color: null,
  boardFx: true,
};

export interface Repo {
  mode: 'mongo' | 'memory';
  findUserByUsername(username: string): Promise<UserDoc | null>;
  findUser(id: string): Promise<UserDoc | null>;
  findUsers(ids: string[]): Promise<UserDoc[]>;
  insertUser(u: UserDoc): Promise<void>; // username 중복 시 throw { code: 11000 }
  updateUser(id: string, set: Partial<UserDoc>): Promise<void>;
  incUserStats(id: string, inc: Partial<UserDoc['stats']>): Promise<void>;
  addFriend(id: string, friendId: string): Promise<void>;
  removeFriend(id: string, friendId: string): Promise<void>;
  saveGame(g: GameDoc): Promise<void>;
  loadGame(id: string): Promise<GameDoc | null>;
  listActiveGames(userId: string): Promise<GameDoc[]>;
  insertRecord(r: RecordDoc): Promise<boolean>; // 이미 있으면 false
  /** 코인이 충분하고 아직 없을 때만 구매 (원자적). 성공하면 true */
  purchase(id: string, field: 'ownedPieces' | 'ownedPets', item: string, price: number): Promise<boolean>;
  /** 게임 보상 지급 (트로피는 0 아래로 내려가지 않음) */
  addRewards(id: string, coins: number, trophies: number): Promise<void>;
  topTrophies(limit: number): Promise<UserDoc[]>;
  listRecords(userId: string, limit: number): Promise<RecordDoc[]>;
  logError(e: ErrorDoc): Promise<void>;
  ping(): Promise<boolean>;
}

class MongoRepo implements Repo {
  mode = 'mongo' as const;
  users!: Collection<UserDoc>;
  games!: Collection<GameDoc>;
  records!: Collection<RecordDoc>;
  errors!: Collection<ErrorDoc>;
  constructor(private client: MongoClient, private db: Db) {
    this.users = db.collection<UserDoc>('users');
    this.games = db.collection<GameDoc>('games');
    this.records = db.collection<RecordDoc>('records');
    this.errors = db.collection<ErrorDoc>('errors');
  }
  async init() {
    await this.users.createIndex({ username: 1 }, { unique: true });
    await this.games.createIndex({ userIds: 1, status: 1, updatedAt: -1 });
    await this.records.createIndex({ userId: 1, finishedAt: -1 });
    await this.users.createIndex({ trophies: -1 });
    await this.errors.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 14 });
  }
  findUserByUsername(username: string) {
    return this.users.findOne({ username });
  }
  findUser(id: string) {
    return this.users.findOne({ _id: id });
  }
  findUsers(ids: string[]) {
    return this.users.find({ _id: { $in: ids } }).toArray();
  }
  async insertUser(u: UserDoc) {
    await this.users.insertOne(u);
  }
  async updateUser(id: string, set: Partial<UserDoc>) {
    await this.users.updateOne({ _id: id }, { $set: set });
  }
  async incUserStats(id: string, inc: Partial<UserDoc['stats']>) {
    const $inc: Record<string, number> = {};
    for (const [k, v] of Object.entries(inc)) $inc[`stats.${k}`] = v as number;
    await this.users.updateOne({ _id: id }, { $inc });
  }
  async addFriend(id: string, friendId: string) {
    await this.users.updateOne({ _id: id }, { $addToSet: { friends: friendId } });
  }
  async removeFriend(id: string, friendId: string) {
    await this.users.updateOne({ _id: id }, { $pull: { friends: friendId } });
  }
  async saveGame(g: GameDoc) {
    await this.games.replaceOne({ _id: g._id }, g, { upsert: true });
  }
  loadGame(id: string) {
    return this.games.findOne({ _id: id });
  }
  listActiveGames(userId: string) {
    return this.games.find({ userIds: userId, status: 'playing' }).sort({ updatedAt: -1 }).limit(10).toArray();
  }
  async insertRecord(r: RecordDoc) {
    try {
      await this.records.insertOne(r);
      return true;
    } catch (e: any) {
      if (e?.code === 11000) return false;
      throw e;
    }
  }
  async purchase(id: string, field: 'ownedPieces' | 'ownedPets', item: string, price: number) {
    const r = await this.users.updateOne(
      { _id: id, coins: { $gte: price }, [field]: { $ne: item } } as any,
      { $inc: { coins: -price }, $addToSet: { [field]: item } } as any,
    );
    return r.modifiedCount === 1;
  }
  async addRewards(id: string, coins: number, trophies: number) {
    await this.users.updateOne({ _id: id }, [
      {
        $set: {
          coins: { $add: [{ $ifNull: ['$coins', 0] }, coins] },
          trophies: { $max: [0, { $add: [{ $ifNull: ['$trophies', 0] }, trophies] }] },
        },
      },
    ]);
  }
  topTrophies(limit: number) {
    return this.users.find({ trophies: { $gt: 0 } }).sort({ trophies: -1 }).limit(limit).toArray();
  }
  listRecords(userId: string, limit: number) {
    return this.records.find({ userId }).sort({ finishedAt: -1 }).limit(limit).toArray();
  }
  async logError(e: ErrorDoc) {
    try {
      await this.errors.insertOne(e);
    } catch {
      /* 오류 기록 실패는 무시하되 콘솔에는 남김 */
      console.error('[errorlog] failed', e.message);
    }
  }
  async ping() {
    try {
      await this.db.command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }
}

class MemoryRepo implements Repo {
  mode = 'memory' as const;
  users = new Map<string, UserDoc>();
  games = new Map<string, GameDoc>();
  records = new Map<string, RecordDoc>();
  async findUserByUsername(username: string) {
    for (const u of this.users.values()) if (u.username === username) return structuredClone(u);
    return null;
  }
  async findUser(id: string) {
    const u = this.users.get(id);
    return u ? structuredClone(u) : null;
  }
  async findUsers(ids: string[]) {
    return ids.map((i) => this.users.get(i)).filter(Boolean).map((u) => structuredClone(u!));
  }
  async insertUser(u: UserDoc) {
    for (const x of this.users.values()) if (x.username === u.username) throw Object.assign(new Error('dup'), { code: 11000 });
    this.users.set(u._id, structuredClone(u));
  }
  async updateUser(id: string, set: Partial<UserDoc>) {
    const u = this.users.get(id);
    if (u) Object.assign(u, structuredClone(set));
  }
  async incUserStats(id: string, inc: Partial<UserDoc['stats']>) {
    const u = this.users.get(id);
    if (!u) return;
    for (const [k, v] of Object.entries(inc)) (u.stats as any)[k] += v as number;
  }
  async addFriend(id: string, friendId: string) {
    const u = this.users.get(id);
    if (u && !u.friends.includes(friendId)) u.friends.push(friendId);
  }
  async removeFriend(id: string, friendId: string) {
    const u = this.users.get(id);
    if (u) u.friends = u.friends.filter((f) => f !== friendId);
  }
  async saveGame(g: GameDoc) {
    this.games.set(g._id, structuredClone(g));
  }
  async loadGame(id: string) {
    const g = this.games.get(id);
    return g ? structuredClone(g) : null;
  }
  async listActiveGames(userId: string) {
    return [...this.games.values()]
      .filter((g) => g.userIds.includes(userId) && g.status === 'playing')
      .sort((a, b) => +b.updatedAt - +a.updatedAt)
      .map((g) => structuredClone(g));
  }
  async insertRecord(r: RecordDoc) {
    if (this.records.has(r._id)) return false;
    this.records.set(r._id, structuredClone(r));
    return true;
  }
  async purchase(id: string, field: 'ownedPieces' | 'ownedPets', item: string, price: number) {
    const u = this.users.get(id);
    if (!u || (u.coins ?? 0) < price || (u[field] ?? []).includes(item)) return false;
    u.coins = (u.coins ?? 0) - price;
    u[field] = [...(u[field] ?? []), item];
    return true;
  }
  async addRewards(id: string, coins: number, trophies: number) {
    const u = this.users.get(id);
    if (!u) return;
    u.coins = (u.coins ?? 0) + coins;
    u.trophies = Math.max(0, (u.trophies ?? 0) + trophies);
  }
  async topTrophies(limit: number) {
    return [...this.users.values()]
      .filter((u) => (u.trophies ?? 0) > 0)
      .sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0))
      .slice(0, limit)
      .map((u) => structuredClone(u));
  }
  async listRecords(userId: string, limit: number) {
    return [...this.records.values()]
      .filter((r) => r.userId === userId)
      .sort((a, b) => +b.finishedAt - +a.finishedAt)
      .slice(0, limit);
  }
  async logError(e: ErrorDoc) {
    console.error('[error]', e.where, e.message);
  }
  async ping() {
    return true;
  }
}

export async function connectRepo(): Promise<Repo> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      console.error('⚠️  MONGODB_URI가 설정되지 않았습니다. 메모리 저장소로 실행되며 재시작 시 데이터가 사라집니다.');
    } else {
      console.log('[db] MONGODB_URI 없음 → 개발용 메모리 저장소 사용');
    }
    return new MemoryRepo();
  }
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000, maxPoolSize: 20 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || undefined);
  const repo = new MongoRepo(client, db);
  await repo.init();
  console.log(`[db] MongoDB 연결됨 (db: ${db.databaseName})`);
  return repo;
}
