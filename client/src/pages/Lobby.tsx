import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { api, emit, formatDuration, getSocket } from '../api';
import { useApp } from '../store';
import { Avatar, Modal, Spinner, useToast } from '../components/ui';
import { PieceView, PresetSvg } from '../components/Piece';
import { sound } from '../sound';
import { formatMoney } from '@shared/board';
import { tierOf } from '@shared/shop';
import { colorHex } from '@shared/colors';
import { AdminCoins } from '../components/AdminCoins';
import { DailyModal, useDaily } from '../components/Daily';

interface ResumeGame {
  id: string;
  mode: string;
  partyName?: string;
  round: number;
  maxRounds: number;
  players: { name: string; isBot: boolean; cash: number; bankrupt: boolean; color: string; me: boolean }[];
  current: string;
  updatedAt: string;
}
interface Friend {
  id: string;
  nickname: string;
  username: string;
  avatar: string | null;
  online: boolean;
}
interface PublicParty {
  id: string;
  name: string;
  hasPassword: boolean;
  count: number;
  maxPlayers: number;
  host: string;
  maxRounds: number;
  special?: boolean;
}

export const LEVEL_LABEL: Record<string, string> = { easy: '초급', normal: '중급', hard: '고급' };

function MenuButton({ icon, title, desc, onClick, accent, big }: { icon: string; title: string; desc: string; onClick: () => void; accent: string; big?: boolean }) {
  return (
    <motion.button
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      onMouseEnter={() => sound.play('hover')}
      onClick={() => {
        sound.play('click');
        onClick();
      }}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 p-4 text-left shadow-panel ${big ? 'col-span-2 sm:p-6' : ''}`}
      style={{ background: `linear-gradient(145deg, ${accent}55, ${accent}18 60%, rgba(18,16,48,.9))` }}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-30 blur-2xl" style={{ background: accent }} />
      <div className={`mb-2 ${big ? 'text-5xl' : 'text-3xl'}`}>{icon}</div>
      <div className={`font-display tracking-wide text-white ${big ? 'text-3xl' : 'text-xl'}`}>{title}</div>
      <div className="mt-1 text-xs text-white/60 sm:text-sm">{desc}</div>
      <div className="shimmer pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100" />
    </motion.button>
  );
}

export default function Lobby() {
  const { me, go, logout } = useApp();
  const toast = useToast();
  const [games, setGames] = useState<ResumeGame[] | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendName, setFriendName] = useState('');
  const [modal, setModal] = useState<null | 'create' | 'join' | 'bot' | 'resume'>(null);
  const [inParty, setInParty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const { daily, setDaily, claimable } = useDaily();
  const [dailyOpen, setDailyOpen] = useState(false);
  // 오늘 처음 로비에 오면 출석 창을 한 번 띄움
  useEffect(() => {
    if (!daily || daily.checkedIn) return;
    try {
      const k = 'wm_daily_seen_' + daily.today;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, '1');
    } catch {}
    setDailyOpen(true);
  }, [daily?.today, daily?.checkedIn]);

  const loadGames = useCallback(() => api<{ games: ResumeGame[] }>('/api/me/games').then((r) => setGames(r.games)).catch(() => setGames([])), []);
  const loadFriends = useCallback(() => api<{ friends: Friend[] }>('/api/friends').then((r) => setFriends(r.friends)).catch(() => {}), []);

  useEffect(() => {
    loadGames();
    loadFriends();
    emit<{ party: any }>('party:mine').then((r) => setInParty(!!r.party)).catch(() => {});
    const s = getSocket();
    s.on('friends:changed', loadFriends);
    const t = setInterval(loadFriends, 20000);
    return () => {
      s.off('friends:changed', loadFriends);
      clearInterval(t);
    };
  }, [loadGames, loadFriends]);

  if (!me) return null;

  async function quick() {
    setBusy(true);
    try {
      await emit('party:quick');
      go({ name: 'party' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function addFriend() {
    if (!friendName.trim()) return;
    try {
      await api('/api/friends', { body: { username: friendName.trim() } });
      setFriendName('');
      toast({ kind: 'success', text: '친구를 추가했습니다.' });
      loadFriends();
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  }

  async function invite(f: Friend) {
    try {
      if (!inParty) {
        await emit('party:create', { name: `${me!.nickname}님의 파티`, isPublic: false, maxPlayers: 4, maxRounds: 20 });
        setInParty(true);
      }
      await emit('party:invite', { userId: f.id });
      toast({ kind: 'success', text: `${f.nickname}님에게 초대를 보냈어요.` });
      go({ name: 'party' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  }

  const s = me.stats;
  // 관리자 코인 지급 창
  // 설정에서 고른 내 색 (자동이면 금색)
  const myColor = colorHex(me.settings?.color) ?? '#f5b81c';
  const pieceRef = me.piece.kind === 'custom' ? { kind: 'custom' as const, userId: me.id, rev: me.customRev } : me.piece;

  return (
    <div className="app-bg stars min-h-full">
      <AdminCoins open={adminOpen} onClose={() => setAdminOpen(false)} />
      <DailyModal open={dailyOpen} onClose={() => setDailyOpen(false)} daily={daily} setDaily={setDaily} />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-4">
        {/* 상단 바 */}
        <div className="panel mb-5 flex flex-wrap items-center gap-3 p-3 sm:p-4">
          <button className="flex items-center gap-3 text-left" onClick={() => go({ name: 'profile' })}>
            <Avatar src={me.avatar} name={me.nickname} size={48} ring={myColor} />
            <div>
              <div className="font-display text-xl">{me.nickname}</div>
              <div className="text-xs text-white/50">
                {s.plays}판 · {s.wins}승 · 승률 {s.winRate}% · {formatDuration(s.playMs)}
              </div>
            </div>
          </button>
          <div className="ml-2 hidden sm:block">
            <PieceView piece={pieceRef} size={44} color={myColor} />
          </div>
          <div className="flex gap-2">
            <button className="flex items-center gap-1.5 rounded-xl border border-gold-400/40 bg-gold-500/15 px-3 py-2 text-sm font-bold text-gold-200" onClick={() => go({ name: 'shop' })} title="코인 · 상점">
              🪙 {me.coins.toLocaleString()}
            </button>
            <button className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-bold" style={{ color: tierOf(me.trophies).color }} onClick={() => go({ name: 'ranking' })} title="트로피 랭킹">
              🏆 {me.trophies} <span className="hidden text-xs sm:inline">{tierOf(me.trophies).emoji} {tierOf(me.trophies).name}</span>
            </button>
          </div>
          <div className="ml-auto flex gap-2">
            <button className="relative rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-sm font-bold text-emerald-100" onClick={() => setDailyOpen(true)}>
              📅 출석·미션
              {claimable && <span className="absolute -right-1 -top-1 h-3 w-3 animate-pulse rounded-full bg-rose-500 ring-2 ring-ink-950" />}
            </button>
            {me.isAdmin && (
              <button className="rounded-xl border border-rose-400/50 bg-rose-500/20 px-3 py-2 text-sm font-bold text-rose-100" onClick={() => setAdminOpen(true)}>
                🛠️ 관리자
              </button>
            )}
            <button className="btn-ghost px-3 py-2 text-sm" onClick={() => go({ name: 'rules' })}>
              📖 <span className="hidden sm:inline">게임 방법</span>
            </button>
            <button className="btn-ghost px-3 py-2 text-sm" onClick={() => go({ name: 'settings' })}>
              ⚙️ <span className="hidden sm:inline">설정</span>
            </button>
            <button className="btn-ghost px-3 py-2 text-sm" onClick={logout}>
              로그아웃
            </button>
          </div>
        </div>

        <div className="mb-6 text-center">
          <motion.h1 initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-5xl tracking-wider text-gold-300 title-3d sm:text-6xl">
            월드마블
          </motion.h1>
          <div className="mt-1 text-sm text-white/50">주사위를 굴려 세계를 정복하세요!</div>
        </div>

        {inParty && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 flex w-full items-center justify-between rounded-2xl border border-gold-400/40 bg-gold-500/15 px-4 py-3 font-bold text-gold-200"
            onClick={() => go({ name: 'party' })}
          >
            🎉 참가 중인 파티가 있어요 <span>파티로 돌아가기 →</span>
          </motion.button>
        )}
        {games && games.length > 0 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 flex w-full items-center justify-between rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 font-bold text-emerald-200"
            onClick={() => setModal('resume')}
          >
            ▶ 진행 중인 게임 {games.length}개 <span>이어서 플레이 →</span>
          </motion.button>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MenuButton big icon="⚡" title={busy ? '매칭 중…' : '빠른 게임 시작'} desc="대기 중인 공개 파티에 바로 참가하거나 새 파티를 엽니다" accent="#f59e0b" onClick={quick} />
            <MenuButton icon="🏠" title="파티 만들기" desc="친구 초대·비밀번호·인원 설정" accent="#3b82f6" onClick={() => setModal('create')} />
            <MenuButton big icon="🤖" title="봇과 플레이" desc="초급·중급·고급 AI와 대결" accent="#8b5cf6" onClick={() => setModal('bot')} />
            <MenuButton icon="🔑" title="파티 참가하기" desc="초대 코드 입력 / 공개 파티 목록" accent="#06b6d4" onClick={() => setModal('join')} />
            <MenuButton icon="▶️" title="이어서 플레이" desc={games?.length ? `진행 중 ${games.length}개` : '진행 중인 게임 없음'} accent="#10b981" onClick={() => setModal('resume')} />
            <MenuButton icon="🎨" title="나만의 말" desc="직접 그린 말로 플레이" accent="#f43f5e" onClick={() => go({ name: 'editor' })} />
            <MenuButton icon="📊" title="게임 기록" desc="전적·통계·최근 게임" accent="#22c55e" onClick={() => go({ name: 'records' })} />
            <MenuButton icon="👤" title="내 프로필" desc="닉네임·사진·게임 말" accent="#a855f7" onClick={() => go({ name: 'profile' })} />
            <MenuButton icon="🛒" title="상점" desc={`🪙 ${me.coins.toLocaleString()} · 말·펫 구매`} accent="#eab308" onClick={() => go({ name: 'shop' })} />
            <MenuButton icon="🏆" title="트로피 랭킹" desc={`내 트로피 ${me.trophies} · ${tierOf(me.trophies).name}`} accent="#64748b" onClick={() => go({ name: 'ranking' })} />
          </div>

          {/* 친구 */}
          <div className="panel flex flex-col p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl text-gold-300">친구</h2>
              <span className="text-xs text-white/40">{friends.filter((f) => f.online).length}명 접속 중</span>
            </div>
            <div className="mb-3 flex gap-2">
              <input className="input py-2 text-sm" placeholder="친구 아이디로 추가" value={friendName} onChange={(e) => setFriendName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFriend()} />
              <button className="btn-blue shrink-0 whitespace-nowrap px-3 py-2 text-sm" onClick={addFriend}>
                추가
              </button>
            </div>
            <div className="scroll-thin max-h-80 flex-1 space-y-1.5 overflow-y-auto">
              {friends.length === 0 && <div className="py-6 text-center text-sm text-white/40">아직 친구가 없어요.<br />친구의 아이디를 입력해 추가하세요.</div>}
              {friends
                .slice()
                .sort((a, b) => Number(b.online) - Number(a.online))
                .map((f) => (
                  <div key={f.id} className="flex items-center gap-2.5 rounded-xl bg-white/5 px-2.5 py-2">
                    <div className="relative">
                      <Avatar src={f.avatar} name={f.nickname} size={34} />
                      <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-ink-900 ${f.online ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{f.nickname}</div>
                      <div className="truncate text-xs text-white/40">@{f.username}</div>
                    </div>
                    {f.online && (
                      <button className="btn-primary px-2.5 py-1 text-xs" onClick={() => invite(f)}>
                        초대
                      </button>
                    )}
                    <button
                      className="px-1 text-white/30 hover:text-rose-300"
                      title="친구 삭제"
                      onClick={async () => {
                        if (!confirm(`${f.nickname}님을 친구 목록에서 삭제할까요?`)) return;
                        await api(`/api/friends/${f.id}`, { method: 'DELETE' }).catch(() => {});
                        loadFriends();
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
            </div>
            <div className="mt-3 rounded-lg bg-black/20 px-3 py-2 text-xs text-white/40">내 아이디: <b className="text-white/70">@{me.username}</b> — 친구에게 알려주세요.</div>
          </div>
        </div>
      </div>

      <CreatePartyModal open={modal === 'create'} onClose={() => setModal(null)} />
      <JoinPartyModal open={modal === 'join'} onClose={() => setModal(null)} />
      <BotModal open={modal === 'bot'} onClose={() => setModal(null)} />
      <Modal open={modal === 'resume'} onClose={() => setModal(null)} title="이어서 플레이" wide>
        {!games ? (
          <Spinner />
        ) : games.length === 0 ? (
          <div className="py-8 text-center text-white/50">진행 중인 게임이 없습니다.</div>
        ) : (
          <div className="space-y-2.5">
            {games.map((g) => (
              <button
                key={g.id}
                className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:bg-white/10"
                onClick={() => {
                  sound.play('click');
                  go({ name: 'game', id: g.id });
                }}
              >
                <div className="min-w-[140px]">
                  <div className="font-bold">{g.partyName ?? '게임'}</div>
                  <div className="text-xs text-white/50">
                    {g.round}라운드{g.maxRounds ? ` / ${g.maxRounds}` : ''} · {g.current}님 차례 · {new Date(g.updatedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {g.players.map((p, i) => (
                    <span key={i} className={`rounded-full px-2 py-0.5 text-xs ${p.bankrupt ? 'line-through opacity-40' : ''}`} style={{ background: `${p.color}33`, color: p.color }}>
                      {p.isBot ? '🤖' : ''}
                      {p.name} {formatMoney(p.cash)}
                    </span>
                  ))}
                </div>
                <span className="btn-green px-3 py-1.5 text-sm">이어하기</span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function ModeSelect({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            className={`rounded-lg py-2 text-sm font-bold ${value === v ? (v ? 'bg-fuchsia-500 text-white' : 'bg-gold-500 text-ink-950') : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
            onClick={() => onChange(v)}
          >
            {v ? '✨ 스페셜 모드' : '🎲 일반 모드'}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-white/40">스페셜 모드: 말마다 스킬이 있어서 조건이 맞을 때마다 자동으로 발동해요. (스킬은 「게임 방법 → 말 스킬」에서 확인)</p>
    </div>
  );
}

export function HalvesSelect({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5">
        {[true, false].map((v) => (
          <button key={String(v)} type="button" className={`rounded-lg py-2 text-sm font-bold ${value === v ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70 hover:bg-white/10'}`} onClick={() => onChange(v)}>
            {v ? '정식 (전·후반 구분)' : '간단 (처음부터 건설)'}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-white/40">정식 규칙: 1라운드는 땅만 사고, 건물·특수 증서 통행료·건물 세금은 2라운드부터.</p>
    </div>
  );
}

export function RoundSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {[10, 15, 20, 30, 0].map((r) => (
        <button
          key={r}
          type="button"
          className={`rounded-lg py-2 text-sm font-bold ${value === r ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
          onClick={() => onChange(r)}
        >
          {r === 0 ? '무제한' : `${r}R`}
        </button>
      ))}
    </div>
  );
}

function CreatePartyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, go } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  const [isPublic, setPublic] = useState(true);
  const [password, setPassword] = useState('');
  const [maxPlayers, setMax] = useState(4);
  const [maxRounds, setRounds] = useState(20);
  const [turnTimeoutSec, setTimeoutSec] = useState(60);
  const [halves, setHalves] = useState(true);
  const [special, setSpecial] = useState(false);
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true);
    try {
      await emit('party:create', { name: name || `${me?.nickname}님의 파티`, isPublic, password, maxPlayers, maxRounds, turnTimeoutSec, halves, special });
      go({ name: 'party' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="파티 만들기">
      <div className="space-y-4">
        <div>
          <label className="label">파티 이름</label>
          <input className="input" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder={`${me?.nickname}님의 파티`} />
        </div>
        <div>
          <label className="label">공개 설정</label>
          <div className="grid grid-cols-2 gap-1.5">
            {[true, false].map((v) => (
              <button key={String(v)} className={`rounded-lg py-2 text-sm font-bold ${isPublic === v ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`} onClick={() => setPublic(v)}>
                {v ? '🌐 공개 (목록에 표시)' : '🔒 비공개 (코드로만)'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">비밀번호 (선택)</label>
          <input className="input" type="password" maxLength={20} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비워두면 비밀번호 없음" />
          <p className="mt-1 text-xs text-white/40">공개 목록에서 들어올 때 비밀번호를 물어봅니다. 초대 코드를 받은 사람은 바로 입장할 수 있어요.</p>
        </div>
        <div>
          <label className="label">최대 인원</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[2, 3, 4].map((n) => (
              <button key={n} className={`rounded-lg py-2 text-sm font-bold ${maxPlayers === n ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`} onClick={() => setMax(n)}>
                {n}명
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">라운드 수 (끝나면 총자산 1위 승리)</label>
          <RoundSelect value={maxRounds} onChange={setRounds} />
        </div>
        <div>
          <label className="label">턴 제한 시간</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[30, 60, 90].map((n) => (
              <button key={n} className={`rounded-lg py-2 text-sm font-bold ${turnTimeoutSec === n ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`} onClick={() => setTimeoutSec(n)}>
                {n}초
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">게임 모드</label>
          <ModeSelect value={special} onChange={setSpecial} />
        </div>
        <div>
          <label className="label">규칙</label>
          <HalvesSelect value={halves} onChange={setHalves} />
        </div>
        <button className="btn-primary w-full py-3" onClick={create} disabled={busy}>
          {busy ? <Spinner /> : '파티 만들기'}
        </button>
      </div>
    </Modal>
  );
}

function JoinPartyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { go } = useApp();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [list, setList] = useState<PublicParty[]>([]);
  const [pwFor, setPwFor] = useState<PublicParty | null>(null);
  const [pw, setPw] = useState('');
  useEffect(() => {
    if (!open) return;
    const s = getSocket();
    emit<{ parties: PublicParty[] }>('lobby:parties').then((r) => setList(r.parties)).catch(() => {});
    const h = (l: PublicParty[]) => setList(l);
    s.on('party:list', h);
    return () => {
      s.off('party:list', h);
    };
  }, [open]);
  async function join(q: any) {
    try {
      await emit('party:join', q);
      go({ name: 'party' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="파티 참가하기" wide>
      <div className="mb-5">
        <label className="label">초대 코드</label>
        <div className="flex gap-2">
          <input
            className="input text-center font-display text-2xl uppercase tracking-[0.4em]"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABC123"
            onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && join({ code })}
          />
          <button className="btn-primary px-5" disabled={code.length !== 6} onClick={() => join({ code })}>
            참가
          </button>
        </div>
      </div>
      <div className="mb-2 flex items-center justify-between">
        <div className="font-bold text-white/80">공개 파티 목록</div>
        <span className="text-xs text-white/40">실시간 갱신</span>
      </div>
      <div className="space-y-2">
        {list.length === 0 && <div className="rounded-xl bg-white/5 py-8 text-center text-sm text-white/40">지금 열려 있는 공개 파티가 없어요. 직접 만들어 보세요!</div>}
        {list.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">
                {p.hasPassword && '🔒 '}
                {p.special && <span className="mr-1 rounded bg-fuchsia-500/30 px-1.5 text-xs text-fuchsia-200">✨스페셜</span>}
                {p.name}
              </div>
              <div className="text-xs text-white/50">
                방장 {p.host} · {p.maxRounds ? `${p.maxRounds}라운드` : '무제한'}
              </div>
            </div>
            <div className="text-sm font-bold text-white/70">
              {p.count}/{p.maxPlayers}
            </div>
            <button className="btn-blue px-3 py-1.5 text-sm" disabled={p.count >= p.maxPlayers} onClick={() => (p.hasPassword ? setPwFor(p) : join({ id: p.id }))}>
              {p.count >= p.maxPlayers ? '가득 참' : '참가'}
            </button>
          </div>
        ))}
      </div>
      <Modal open={!!pwFor} onClose={() => setPwFor(null)} title="비밀번호 입력">
        <input className="input mb-3" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && join({ id: pwFor?.id, password: pw })} />
        <button className="btn-primary w-full" onClick={() => join({ id: pwFor?.id, password: pw })}>
          입장
        </button>
      </Modal>
    </Modal>
  );
}

function BotModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { go } = useApp();
  const toast = useToast();
  const [levels, setLevels] = useState<string[]>(['normal', 'normal', 'normal']);
  const [count, setCount] = useState(3);
  const [rounds, setRounds] = useState(20);
  const [halves, setHalves] = useState(true);
  const [special, setSpecial] = useState(false);
  const [busy, setBusy] = useState(false);
  const bots = [
    { name: '알파봇', piece: 'robot' },
    { name: '베타봇', piece: 'ufo' },
    { name: '감마봇', piece: 'dragon' },
  ];
  async function start() {
    setBusy(true);
    try {
      const r = await emit<{ gameId: string }>('bot:start', { bots: count, levels, maxRounds: rounds, halves, special });
      go({ name: 'game', id: r.gameId });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
      setBusy(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="봇과 플레이">
      <div className="space-y-4">
        <div>
          <label className="label">봇 수</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((n) => (
              <button key={n} className={`rounded-lg py-2 text-sm font-bold ${count === n ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`} onClick={() => setCount(n)}>
                {n}명
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <label className="label">봇 난이도</label>
          {bots.slice(0, count).map((b, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl bg-white/5 p-2">
              <PresetSvg id={b.piece} size={36} />
              <div className="w-16 font-bold">{b.name}</div>
              <div className="grid flex-1 grid-cols-3 gap-1">
                {(['easy', 'normal', 'hard'] as const).map((lv) => (
                  <button
                    key={lv}
                    className={`rounded-lg py-1.5 text-xs font-bold ${levels[i] === lv ? (lv === 'easy' ? 'bg-emerald-500' : lv === 'normal' ? 'bg-sky-500' : 'bg-rose-500') + ' text-white' : 'bg-white/5 text-white/60'}`}
                    onClick={() => setLevels((l) => l.map((x, j) => (j === i ? lv : x)))}
                  >
                    {LEVEL_LABEL[lv]}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="text-xs text-white/40">초급: 단순한 구매 판단 · 중급: 통행료·우선순위 고려 · 고급: 기대 가치, 파산 위험, 상대 자산 분석</p>
        </div>
        <div>
          <label className="label">라운드 수</label>
          <RoundSelect value={rounds} onChange={setRounds} />
        </div>
        <div>
          <label className="label">게임 모드</label>
          <ModeSelect value={special} onChange={setSpecial} />
        </div>
        <div>
          <label className="label">규칙</label>
          <HalvesSelect value={halves} onChange={setHalves} />
        </div>
        <button className="btn-primary w-full py-3 text-lg" onClick={start} disabled={busy}>
          {busy ? <Spinner /> : '게임 시작!'}
        </button>
      </div>
    </Modal>
  );
}
