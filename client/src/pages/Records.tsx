import { useEffect, useState } from 'react';
import { api, formatDuration } from '../api';
import { useApp } from '../store';
import { PageShell, Spinner } from '../components/ui';
import { formatMoney } from '@shared/board';

interface Rec {
  _id: string;
  rank: number;
  playerCount: number;
  won: boolean;
  mode: string;
  durationMs: number;
  finalAssets: number;
  players: { name: string; isBot: boolean; rank: number; assets: number }[];
  finishedAt: string;
  coins?: number;
  trophies?: number;
}

const MODE: Record<string, string> = { bot: '봇 대전', party: '파티', quick: '빠른 게임' };

export default function Records() {
  const { me, go, refreshMe } = useApp();
  const [recs, setRecs] = useState<Rec[] | null>(null);
  useEffect(() => {
    refreshMe().catch(() => {});
    api<{ records: Rec[] }>('/api/me/records').then((r) => setRecs(r.records)).catch(() => setRecs([]));
  }, [refreshMe]);
  if (!me) return null;
  const s = me.stats;
  const recent = recs ?? [];
  const avgRank = recent.length ? (recent.reduce((a, r) => a + r.rank, 0) / recent.length).toFixed(2) : '-';
  const best = recent.reduce((m, r) => Math.max(m, r.finalAssets), 0);
  const vsBot = recent.filter((r) => r.mode === 'bot');
  const vsHuman = recent.filter((r) => r.mode !== 'bot');
  return (
    <PageShell title="게임 기록" onBack={() => go({ name: 'lobby' })}>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['총 플레이', `${s.plays}판`],
          ['총 승리', `${s.wins}승`],
          ['승률', `${s.winRate}%`],
          ['누적 플레이 시간', formatDuration(s.playMs)],
          ['최근 평균 순위', `${avgRank}위`],
          ['최고 총자산', best ? formatMoney(best) : '-'],
          ['봇 대전 승리', `${vsBot.filter((r) => r.won).length}/${vsBot.length}`],
          ['사람 대전 승리', `${vsHuman.filter((r) => r.won).length}/${vsHuman.length}`],
        ].map(([k, v]) => (
          <div key={k} className="panel p-4 text-center">
            <div className="text-xs text-white/50">{k}</div>
            <div className="mt-1 font-display text-2xl text-gold-300">{v}</div>
          </div>
        ))}
      </div>
      <div className="panel p-4">
        <div className="mb-3 font-display text-xl text-gold-300">최근 게임 (최대 30판)</div>
        {!recs ? (
          <Spinner />
        ) : recs.length === 0 ? (
          <div className="py-10 text-center text-white/40">아직 끝난 게임이 없어요. 첫 게임을 시작해 보세요!</div>
        ) : (
          <div className="space-y-2">
            {recs.map((r) => (
              <div key={r._id} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${r.won ? 'border-gold-400/40 bg-gold-500/10' : 'border-white/10 bg-white/5'}`}>
                <div className={`grid h-12 w-12 place-items-center rounded-xl font-display text-2xl ${r.won ? 'bg-gold-500 text-ink-950' : 'bg-white/10'}`}>{r.rank}위</div>
                <div className="min-w-[140px]">
                  <div className="font-bold">
                    {r.won ? '🏆 승리' : '패배'} · {MODE[r.mode] ?? r.mode}
                  </div>
                  <div className="text-xs text-white/50">
                    {new Date(r.finishedAt).toLocaleString()} · {formatDuration(r.durationMs)}
                  </div>
                </div>
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {r.players.map((p) => (
                    <span key={p.rank} className="rounded-full bg-white/10 px-2 py-0.5 text-xs">
                      {p.rank}. {p.isBot ? '🤖' : ''}
                      {p.name} ({formatMoney(p.assets)})
                    </span>
                  ))}
                </div>
                <div className="text-right text-sm">
                  <div className="text-white/50">최종 자산</div>
                  <div className="font-bold text-gold-300">{formatMoney(r.finalAssets)}</div>
                </div>
                {(r.trophies !== undefined || r.coins !== undefined) && (
                  <div className="text-right text-xs font-bold">
                    <div className={(r.trophies ?? 0) > 0 ? 'text-emerald-300' : (r.trophies ?? 0) < 0 ? 'text-rose-300' : 'text-white/50'}>
                      🏆 {(r.trophies ?? 0) > 0 ? '+' : ''}
                      {r.trophies ?? 0}
                    </div>
                    <div className="text-gold-200">🪙 +{r.coins ?? 0}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
