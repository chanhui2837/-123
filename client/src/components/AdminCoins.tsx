import { useState } from 'react';
import { api } from '../api';
import { useApp } from '../store';
import { Modal, useToast } from './ui';

/** 관리자 전용: 아이디로 코인 주기 (나에게도) */
export function AdminCoins({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, setMe } = useApp();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [amount, setAmount] = useState('1000');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  if (!me?.isAdmin) return null;

  const give = async (self: boolean) => {
    const n = Math.floor(Number(amount));
    if (!Number.isFinite(n) || n === 0) return toast({ kind: 'error', text: '코인 수를 입력해 주세요.' });
    const who = self ? me.username : username.trim().replace(/^@/, '');
    if (!who) return toast({ kind: 'error', text: '받을 사람의 아이디를 입력해 주세요.' });
    setBusy(true);
    try {
      const r = await api<{ target: { username: string; nickname: string; coins: number }; user?: any }>('/api/admin/coins', { body: { username: who, amount: n } });
      if (r.user) setMe(r.user);
      const line = `${r.target.nickname}(@${r.target.username}) ${n > 0 ? '+' : ''}${n.toLocaleString()} → ${r.target.coins.toLocaleString()}`;
      setHistory((h) => [line, ...h].slice(0, 8));
      toast({ kind: 'success', text: `🪙 ${line}` });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="🛠️ 관리자 · 코인 지급">
      <div className="space-y-3">
        <div>
          <div className="mb-1 text-xs text-white/60">받을 사람 아이디 (로그인 아이디, 프로필의 @아이디)</div>
          <input className="input" placeholder="예: friend123" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <div className="mb-1 text-xs text-white/60">코인 수 (빼려면 음수, 한 번에 최대 10억)</div>
          <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9-]/g, ''))} />
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {[1000, 10000, 100000, 1000000].map((v) => (
              <button key={v} className="rounded-lg bg-white/5 py-1.5 text-xs font-bold" onClick={() => setAmount(String(v))}>
                {v.toLocaleString()}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={busy || !username.trim()} onClick={() => give(false)}>
            이 사람에게 주기
          </button>
          <button className="btn-green flex-1" disabled={busy} onClick={() => give(true)}>
            나에게 주기
          </button>
        </div>
        {history.length > 0 && (
          <div className="rounded-xl bg-black/30 p-2 text-xs text-white/70">
            {history.map((h, i) => (
              <div key={i}>✔ {h}</div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-white/40">받은 사람이 접속 중이면 바로 알림이 가고 코인이 갱신돼요.</p>
      </div>
    </Modal>
  );
}
