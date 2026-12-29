// 출석 체크와 일일 미션 (한국 시간 기준 하루)
import type { GameState } from './types.js';

export interface MissionDef {
  id: string;
  title: string;
  goal: number;
  reward: number;
  /** 한 판이 끝났을 때 이 미션 진행도가 얼마나 오르는지 */
  progress: (st: GameState, playerId: string) => number;
}

const me = (st: GameState, pid: string) => st.players.find((p) => p.id === pid);

export const MISSIONS: MissionDef[] = [
  { id: 'play1', title: '게임 1판 끝까지 하기', goal: 1, reward: 40, progress: () => 1 },
  { id: 'play3', title: '게임 3판 끝까지 하기', goal: 3, reward: 100, progress: () => 1 },
  { id: 'win1', title: '1등 하기', goal: 1, reward: 80, progress: (st, pid) => (st.ranking?.[0] === pid ? 1 : 0) },
  { id: 'top2', title: '2등 안에 들기 2번', goal: 2, reward: 70, progress: (st, pid) => ((st.ranking ?? []).indexOf(pid) <= 1 && (st.ranking ?? []).includes(pid) ? 1 : 0) },
  { id: 'buy10', title: '땅 10개 사기', goal: 10, reward: 60, progress: (st, pid) => me(st, pid)?.gstats?.bought ?? 0 },
  { id: 'build5', title: '건물 5번 짓기', goal: 5, reward: 60, progress: (st, pid) => me(st, pid)?.gstats?.built ?? 0 },
  { id: 'toll300', title: '통행료 300만원 받기', goal: 3000, reward: 70, progress: (st, pid) => me(st, pid)?.gstats?.tollIn ?? 0 },
  { id: 'double8', title: '더블 8번 굴리기', goal: 8, reward: 50, progress: (st, pid) => me(st, pid)?.gstats?.doubles ?? 0 },
  { id: 'item5', title: '스페셜 모드에서 아이템 5장 쓰기', goal: 5, reward: 60, progress: (st, pid) => me(st, pid)?.gstats?.items ?? 0 },
  { id: 'human1', title: '봇 없이 사람끼리 1판 하기', goal: 1, reward: 90, progress: (st) => (st.players.every((p) => !p.isBot) ? 1 : 0) },
];

export function missionById(id: string) {
  return MISSIONS.find((m) => m.id === id) ?? null;
}

/** 연속 출석 보상 (7일 주기, 7일째 대박) */
export const STREAK_REWARDS = [30, 40, 50, 60, 70, 80, 200];
export function streakReward(streak: number) {
  return STREAK_REWARDS[(Math.max(1, streak) - 1) % 7];
}

/** 한국 시간 날짜 'YYYY-MM-DD' */
export function kstDate(now = Date.now()) {
  return new Date(now + 9 * 3600_000).toISOString().slice(0, 10);
}
export function prevDate(d: string) {
  const t = Date.parse(d + 'T00:00:00Z') - 86400_000;
  return new Date(t).toISOString().slice(0, 10);
}

export interface DailyMission {
  id: string;
  progress: number;
  claimed: boolean;
}
export interface DailyState {
  date: string;
  missions: DailyMission[];
  streak: number;
  lastCheckIn: string | null;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 그날의 미션 3개 (사람마다·날마다 다르게, 같은 날은 항상 같게) */
export function pickMissions(userId: string, date: string): DailyMission[] {
  const pool = [...MISSIONS];
  const out: DailyMission[] = [];
  let h = hash(userId + date);
  // 하나는 항상 쉬운 '1판 하기' 계열
  out.push({ id: h % 2 ? 'play1' : 'play3', progress: 0, claimed: false });
  const rest = pool.filter((m) => m.id !== 'play1' && m.id !== 'play3');
  while (out.length < 3) {
    h = hash(String(h));
    const m = rest.splice(h % rest.length, 1)[0];
    out.push({ id: m.id, progress: 0, claimed: false });
  }
  return out;
}

/** 저장된 상태를 오늘 날짜로 맞춤 (날이 바뀌면 미션 새로) */
export function rollDaily(userId: string, d: DailyState | null | undefined, today = kstDate()): DailyState {
  if (d && d.date === today) return d;
  return { date: today, missions: pickMissions(userId, today), streak: d?.streak ?? 0, lastCheckIn: d?.lastCheckIn ?? null };
}

/** 끝난 게임 하나를 미션 진행도에 반영 */
export function applyGameToDaily(d: DailyState, st: GameState, playerId: string): DailyState {
  return {
    ...d,
    missions: d.missions.map((m) => {
      const def = missionById(m.id);
      if (!def || m.claimed) return m;
      return { ...m, progress: Math.min(def.goal, m.progress + def.progress(st, playerId)) };
    }),
  };
}

/** 출석: 오늘 처음이면 연속 일수와 보상 */
export function checkIn(d: DailyState, today = kstDate()): { daily: DailyState; reward: number } | null {
  if (d.lastCheckIn === today) return null;
  const streak = d.lastCheckIn === prevDate(today) ? d.streak + 1 : 1;
  return { daily: { ...d, streak, lastCheckIn: today }, reward: streakReward(streak) };
}
