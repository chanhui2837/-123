import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../api';
import { useApp } from '../store';
import { Modal, useToast } from './ui';
import { MISSIONS, STREAK_REWARDS, missionById, prevDate } from '@shared/daily';
import { sound } from '../sound';

export interface DailyView {
  date: string;
  today: string;
  streak: number;
  lastCheckIn: string | null;
  checkedIn: boolean;
  nextReward: number;
  missions: { id: string; progress: number; claimed: boolean }[];
}

/** 출석·미션 상태 (로비 버튼 배지용) */
export function useDaily() {
  const [daily, setDaily] = useState<DailyView | null>(null);
  const reload = useCallback(() => {
    api<{ daily: DailyView }>('/api/daily')
      .then((r) => setDaily(r.daily))
      .catch(() => {});
  }, []);
  useEffect(reload, [reload]);
  const claimable = daily ? !daily.checkedIn || daily.missions.some((m) => !m.claimed && m.progress >= (missionById(m.id)?.goal ?? 1)) : false;
  return { daily, setDaily, reload, claimable };
}

export function DailyModal({ open, onClose, daily, setDaily }: { open: boolean; onClose: () => void; daily: DailyView | null; setDaily: (d: DailyView) => void }) {
  const { setMe } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!daily) return null;
  // 이번 주기에서 오늘 받을(받은) 칸
  const nextStreak = daily.checkedIn ? daily.streak : daily.lastCheckIn === prevDate(daily.today) ? daily.streak + 1 : 1;
  const cur = (Math.max(1, nextStreak) - 1) % 7;

  const post = async (url: string, body: object, ok: (reward: number) => string) => {
    setBusy(true);
    try {
      const r = await api<{ reward: number; daily: DailyView; user: any }>(url, { body });
      setDaily(r.daily);
      setMe(r.user);
      sound.play('buy');
      toast({ kind: 'success', text: ok(r.reward) });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="📅 출석 체크 · 오늘의 미션">
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-bold">연속 출석 {daily.checkedIn ? daily.streak : nextStreak - 1}일째</span>
            <span className="text-xs text-white/50">하루라도 빠지면 1일부터 다시</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {STREAK_REWARDS.map((r, i) => {
              const done = daily.checkedIn ? i <= cur : i < cur;
              const today = i === cur;
              return (
                <div
                  key={i}
                  className={`relative rounded-lg border p-1 text-center ${done ? 'border-emerald-400/60 bg-emerald-500/20' : today ? 'border-gold-300 bg-gold-500/15' : 'border-white/10 bg-white/5'}`}
                >
                  <div className="text-[10px] text-white/50">{i + 1}일</div>
                  <div className={i === 6 ? 'text-lg' : 'text-base'}>{i === 6 ? '🎁' : '🪙'}</div>
                  <div className="text-[10px] font-bold text-gold-200">{r}</div>
                  {done && <div className="absolute inset-0 grid place-items-center rounded-lg bg-black/40 text-xl">✔</div>}
                </div>
              );
            })}
          </div>
          <button className="btn-primary mt-2 w-full" disabled={busy || daily.checkedIn} onClick={() => post('/api/daily/checkin', {}, (r) => `📅 출석 완료! 🪙 ${r}`)}>
            {daily.checkedIn ? '오늘 출석 완료 ✔ (내일 또 와요!)' : `출석하고 🪙 ${daily.nextReward} 받기`}
          </button>
        </div>

        <div>
          <div className="mb-2 text-sm font-bold">오늘의 미션 <span className="text-xs font-normal text-white/50">(매일 자정에 바뀌어요)</span></div>
          <div className="space-y-2">
            {daily.missions.map((m) => {
              const def = MISSIONS.find((x) => x.id === m.id);
              if (!def) return null;
              const pct = Math.min(100, (m.progress / def.goal) * 100);
              const ready = !m.claimed && m.progress >= def.goal;
              const fmt = (v: number) => (def.id === 'toll300' ? `${Math.floor(v / 10)}만` : String(v));
              return (
                <div key={m.id} className={`rounded-xl border p-2.5 ${ready ? 'border-gold-300 bg-gold-500/10' : 'border-white/10 bg-white/5'}`}>
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-bold ${m.claimed ? 'text-white/40 line-through' : ''}`}>{def.title}</div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/40">
                        <motion.div className={`h-full rounded-full ${m.claimed ? 'bg-white/30' : 'bg-gradient-to-r from-gold-400 to-amber-500'}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-0.5 text-[11px] text-white/50">
                        {fmt(m.progress)} / {fmt(def.goal)}
                      </div>
                    </div>
                    {m.claimed ? (
                      <span className="text-xs text-emerald-300">받음 ✔</span>
                    ) : (
                      <button className={ready ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'} disabled={!ready || busy} onClick={() => post('/api/daily/claim', { id: m.id }, (r) => `🎯 미션 완료! 🪙 ${r}`)}>
                        🪙 {def.reward}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-white/40">미션은 게임이 끝날 때 진행도가 올라가요. (봇 게임도 포함)</p>
        </div>
      </div>
    </Modal>
  );
}
