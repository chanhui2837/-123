import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, type Me } from '../api';
import { useApp } from '../store';
import { Spinner } from '../components/ui';
import { PresetSvg } from '../components/Piece';
import { sound } from '../sound';

export default function AuthPage() {
  const { setMe } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && password !== password2) return setError('비밀번호 확인이 일치하지 않습니다.');
    setBusy(true);
    try {
      const r = await api<{ user: Me }>(`/api/auth/${mode}`, { body: { username, password, nickname } });
      sound.play('start');
      setMe(r.user);
    } catch (err: any) {
      setError(err.message);
      sound.play('error');
    } finally {
      setBusy(false);
    }
  }

  const floating = ['car', 'plane', 'ship', 'rocket', 'dragon', 'robot', 'cat', 'ufo'];

  return (
    <div className="app-bg stars relative flex min-h-full items-center justify-center overflow-hidden p-4">
      {floating.map((id, i) => (
        <motion.div
          key={id}
          className="pointer-events-none absolute opacity-40"
          style={{ left: `${(i * 13 + 5) % 95}%`, top: `${(i * 29 + 8) % 85}%` }}
          animate={{ y: [0, -18, 0], rotate: [0, i % 2 ? 8 : -8, 0] }}
          transition={{ duration: 4 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <PresetSvg id={id} size={56 + (i % 3) * 14} />
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-sm">
        <div className="mb-6 text-center">
          <motion.div
            className="mx-auto mb-3 grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-sky-300 to-blue-700 shadow-[0_0_40px_rgba(56,189,248,.5)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          >
            <span className="text-5xl">🌏</span>
          </motion.div>
          <h1 className="font-display text-5xl tracking-wider text-gold-300 title-3d">월드마블</h1>
          <p className="mt-2 text-sm text-white/60">세계를 여행하며 도시를 사고, 친구들과 경쟁하는 온라인 보드게임</p>
        </div>
        <div className="panel p-6">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                className={`rounded-lg py-2 text-sm font-bold transition ${mode === m ? 'bg-gold-500 text-ink-950' : 'text-white/60 hover:text-white'}`}
                onClick={() => {
                  setMode(m);
                  setError('');
                  sound.play('click');
                }}
              >
                {m === 'login' ? '로그인' : '회원가입'}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-3.5">
            <div>
              <label className="label">아이디</label>
              <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="영문/숫자/밑줄 4~16자" autoComplete="username" required />
            </div>
            {mode === 'register' && (
              <div>
                <label className="label">닉네임</label>
                <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="게임에 표시될 이름 (2~10자)" maxLength={10} required />
              </div>
            )}
            <div>
              <label className="label">비밀번호</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? '영문+숫자 8자 이상' : '비밀번호'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            </div>
            {mode === 'register' && (
              <div>
                <label className="label">비밀번호 확인</label>
                <input className="input" type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" required />
              </div>
            )}
            {error && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
                {error}
              </motion.div>
            )}
            <button className="btn-primary w-full py-3 text-lg" disabled={busy}>
              {busy ? <Spinner /> : mode === 'login' ? '게임 시작하기' : '가입하고 시작하기'}
            </button>
          </form>
          <p className="mt-4 text-center text-xs text-white/40">로그인 상태는 30일간 유지됩니다. 비밀번호는 안전하게 암호화되어 저장됩니다.</p>
        </div>
      </motion.div>
    </div>
  );
}
