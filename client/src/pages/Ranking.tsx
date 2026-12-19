import { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../store';
import { Avatar, PageShell, Spinner } from '../components/ui';
import { TIERS, tierOf } from '@shared/shop';

interface Row {
  rank: number;
  id: string;
  nickname: string;
  avatar: string | null;
  trophies: number;
  plays: number;
  wins: number;
}

export default function Ranking() {
  const { me, go, refreshMe } = useApp();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    refreshMe().catch(() => {});
    api<{ players: Row[] }>('/api/leaderboard')
      .then((r) => setRows(r.players))
      .catch(() => setRows([]));
  }, [refreshMe]);
  if (!me) return null;
  const t = tierOf(me.trophies);
  const next = TIERS.find((x) => x.min > me.trophies);
  return (
    <PageShell title="트로피 랭킹" onBack={() => go({ name: 'lobby' })}>
      <div className="panel mb-4 flex flex-wrap items-center gap-4 p-4">
        <div className="text-5xl">{t.emoji}</div>
        <div>
          <div className="text-xs text-white/50">내 티어</div>
          <div className="font-display text-3xl" style={{ color: t.color }}>
            {t.name} · 🏆 {me.trophies}
          </div>
          <div className="text-xs text-white/50">{next ? `${next.name}까지 ${next.min - me.trophies}개` : '최고 티어!'}</div>
        </div>
        <div className="ml-auto flex flex-wrap gap-1.5 text-xs">
          {TIERS.map((x) => (
            <span key={x.name} className="rounded-lg bg-white/5 px-2 py-1" style={{ color: x.color }}>
              {x.emoji} {x.name} {x.min}+
            </span>
          ))}
        </div>
      </div>
      <div className="panel p-4">
        <div className="mb-3 font-display text-xl text-gold-300">TOP 50</div>
        {!rows ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <div className="py-10 text-center text-white/40">아직 트로피를 얻은 플레이어가 없어요. 첫 1등을 노려 보세요!</div>
        ) : (
          <div className="space-y-1.5">
            {rows.map((r) => {
              const tt = tierOf(r.trophies);
              return (
                <div key={r.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${r.id === me.id ? 'bg-gold-500/15 ring-1 ring-gold-400/50' : 'bg-white/5'}`}>
                  <div className="w-8 text-center font-display text-lg">{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</div>
                  <Avatar src={r.avatar} name={r.nickname} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{r.nickname}</div>
                    <div className="text-[11px] text-white/50">
                      {r.plays}판 {r.wins}승
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg text-gold-300">🏆 {r.trophies}</div>
                    <div className="text-[11px]" style={{ color: tt.color }}>
                      {tt.emoji} {tt.name}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageShell>
  );
}
