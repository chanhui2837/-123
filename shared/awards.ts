// 게임이 끝나면 보여 주는 MVP 칭호 (게임 기록 gstats 기반)
import { formatMoney } from './board.js';
import type { GameState, GameStats } from './types.js';

export interface Award {
  key: keyof GameStats;
  emoji: string;
  title: string;
  playerId: string;
  value: number;
  text: string;
}

const DEFS: { key: keyof GameStats; emoji: string; title: string; text: (v: number) => string; specialOnly?: boolean }[] = [
  { key: 'tollIn', emoji: '💰', title: '통행료 수금왕', text: (v) => `통행료 ${formatMoney(v)}원 받음` },
  { key: 'tollOut', emoji: '💸', title: '통 큰 기부천사', text: (v) => `통행료 ${formatMoney(v)}원 냄` },
  { key: 'built', emoji: '🏗️', title: '건축왕', text: (v) => `건물 ${v}번 지음` },
  { key: 'bought', emoji: '🏠', title: '땅 부자', text: (v) => `땅 ${v}개 삼` },
  { key: 'doubles', emoji: '🎲', title: '더블 장인', text: (v) => `더블 ${v}번` },
  { key: 'items', emoji: '🃏', title: '아이템 마스터', text: (v) => `아이템 ${v}장 사용`, specialOnly: true },
  { key: 'takeovers', emoji: '📜', title: '기업 사냥꾼', text: (v) => `땅 ${v}개 강제 인수` },
  { key: 'island', emoji: '🏝️', title: '무인도 단골손님', text: (v) => `무인도 ${v}번` },
];

/** 항목마다 가장 많이 한 사람 (0이면 칭호 없음, 동점이면 순위가 높은 사람) */
export function computeAwards(st: GameState): Award[] {
  const order = [...(st.ranking ?? []), ...st.players.map((p) => p.id)];
  const rank = (id: string) => order.indexOf(id);
  const out: Award[] = [];
  for (const d of DEFS) {
    if (d.specialOnly && !st.settings.special) continue;
    let best: { id: string; v: number } | null = null;
    for (const p of st.players) {
      const v = p.gstats?.[d.key] ?? 0;
      if (v <= 0) continue;
      if (!best || v > best.v || (v === best.v && rank(p.id) < rank(best.id))) best = { id: p.id, v };
    }
    if (best) out.push({ key: d.key, emoji: d.emoji, title: d.title, playerId: best.id, value: best.v, text: d.text(best.v) });
  }
  return out;
}
