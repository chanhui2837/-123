import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api, emit, getSocket } from '../api';
import { useApp } from '../store';
import { Avatar, PageShell, Spinner, useToast } from '../components/ui';
import { PieceView, PresetSvg } from '../components/Piece';
import { HalvesSelect, LEVEL_LABEL, ModeSelect, RoundSelect } from './Lobby';
import { skillForPiece } from '@shared/skills';
import { petById } from '@shared/shop';
import { assignColors, colorHex, colorName } from '@shared/colors';
import { sound } from '../sound';
import type { PieceRef } from '@shared/types';

interface PartyView {
  id: string;
  code: string;
  name: string;
  isPublic: boolean;
  hasPassword: boolean;
  maxPlayers: number;
  hostId: string;
  members: { userId: string; nickname: string; avatar: string | null; piece: PieceRef; pet?: string | null; color?: string | null; ready: boolean; online: boolean }[];
  bots: { id: string; level: string; name: string; piece: string }[];
  settings: { maxRounds: number; turnTimeoutSec: number; halves: boolean; special?: boolean };
  quick: boolean;
}

export default function PartyRoom() {
  const { me, go } = useApp();
  const toast = useToast();
  const [party, setParty] = useState<PartyView | null | undefined>(undefined);
  const [friends, setFriends] = useState<{ id: string; nickname: string; online: boolean }[]>([]);
  const [starting, setStarting] = useState(false);
  const [pw, setPw] = useState('');

  useEffect(() => {
    const s = getSocket();
    const h = (p: PartyView) => setParty(p);
    s.on('party:state', h);
    const load = () => emit<{ party: PartyView | null }>('party:mine').then((r) => setParty(r.party)).catch(() => setParty(null));
    load();
    // 프로필의 말 변경사항 반영
    emit('party:refresh').catch(() => {});
    s.on('connect', load);
    api<{ friends: any[] }>('/api/friends').then((r) => setFriends(r.friends)).catch(() => {});
    return () => {
      s.off('party:state', h);
      s.off('connect', load);
    };
  }, []);

  const call = async (ev: string, data?: any) => {
    try {
      sound.play('click');
      return await emit(ev, data);
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  };

  if (party === undefined)
    return (
      <PageShell title="파티">
        <Spinner />
      </PageShell>
    );
  if (party === null)
    return (
      <PageShell title="파티" onBack={() => go({ name: 'lobby' })}>
        <div className="panel p-8 text-center">
          <div className="mb-4 text-white/60">참가 중인 파티가 없습니다.</div>
          <button className="btn-primary" onClick={() => go({ name: 'lobby' })}>
            로비로
          </button>
        </div>
      </PageShell>
    );

  const isHost = party.hostId === me?.id;
  const myMember = party.members.find((m) => m.userId === me?.id);
  const total = party.members.length + party.bots.length;
  const allReady = party.members.every((m) => m.ready);
  const slots = Array.from({ length: party.maxPlayers });

  return (
    <PageShell
      title={party.name}
      onBack={async () => {
        await call('party:leave');
        go({ name: 'lobby' });
      }}
      right={<span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{party.isPublic ? '🌐 공개' : '🔒 비공개'}{party.hasPassword ? ' · 비밀번호' : ''}</span>}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <div className="panel flex flex-wrap items-center gap-4 p-4">
            <div>
              <div className="text-xs font-bold text-white/50">초대 코드</div>
              <div className="font-display text-4xl tracking-[0.3em] text-gold-300">{party.code}</div>
            </div>
            <button
              className="btn-primary"
              onClick={() => {
                navigator.clipboard
                  .writeText(party.code)
                  .then(() => toast({ kind: 'success', text: '초대 코드를 복사했어요!' }))
                  .catch(() => toast({ kind: 'error', text: '복사에 실패했어요. 코드를 직접 알려주세요.' }));
              }}
            >
              📋 코드 복사
            </button>
            <div className="ml-auto text-right text-sm text-white/60">
              {total} / {party.maxPlayers}명
              <div className="text-xs">{party.settings.maxRounds ? `${party.settings.maxRounds}라운드` : '무제한'} · 턴 {party.settings.turnTimeoutSec}초 · {party.settings.halves !== false ? '정식 규칙' : '간단 규칙'} · {party.settings.special ? '✨ 스페셜 모드' : '일반 모드'}</div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AnimatePresence>
              {slots.map((_, i) => {
                const m = party.members[i];
                const b = !m ? party.bots[i - party.members.length] : undefined;
                const colors = assignColors([...party.members.map((x) => x.color ?? null), ...party.bots.map(() => null)]);
                const col = m || b ? colors[i] : undefined;
                const changed = m && m.color && colorHex(m.color) !== col;
                return (
                  <motion.div key={m?.userId ?? b?.id ?? `empty${i}`} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="panel flex items-center gap-3 p-4" style={col ? { borderLeft: `5px solid ${col}` } : undefined}>
                    {m ? (
                      <>
                        <Avatar src={m.avatar} name={m.nickname} size={48} ring={m.ready ? '#34d399' : undefined} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-bold">
                            {party.hostId === m.userId && <span title="방장">👑</span>}
                            <span className="truncate">{m.nickname}</span>
                            {m.userId === me?.id && <span className="rounded bg-white/10 px-1.5 text-[10px]">나</span>}
                          </div>
                          <div className={`text-sm font-bold ${!m.online ? 'text-amber-300' : m.ready ? 'text-emerald-300' : 'text-white/40'}`}>
                            {!m.online ? '연결 끊김…' : m.ready ? '✔ 준비 완료' : '준비 중'}
                          </div>
                          <div className="truncate text-xs" style={{ color: col }}>
                            ● {colorName(col!)}
                            {changed && <span className="text-white/50"> (원하는 {colorName(colorHex(m.color)!)}은 먼저 들어온 사람이 사용 중)</span>}
                          </div>
                          {party.settings.special && <div className="truncate text-xs text-fuchsia-200">✨ {skillForPiece(m.piece)?.name}</div>}
                          {petById(m.pet) && (
                            <div className="truncate text-xs text-emerald-200">
                              {petById(m.pet)!.emoji} {petById(m.pet)!.name} · {petById(m.pet)!.ability}
                            </div>
                          )}
                        </div>
                        <PieceView piece={m.piece} size={44} />
                        {isHost && m.userId !== me?.id && (
                          <button className="text-xs text-white/40 hover:text-rose-300" onClick={() => call('party:kick', { userId: m.userId })}>
                            내보내기
                          </button>
                        )}
                      </>
                    ) : b ? (
                      <>
                        <div className="grid h-12 w-12 place-items-center rounded-full bg-violet-500/20 text-2xl">🤖</div>
                        <div className="flex-1">
                          <div className="font-bold">{b.name}</div>
                          <div className="text-sm text-violet-300">AI · {LEVEL_LABEL[b.level]}</div>
                          <div className="text-xs" style={{ color: col }}>
                            ● {colorName(col!)}
                          </div>
                          {party.settings.special && <div className="truncate text-xs text-fuchsia-200">✨ {skillForPiece({ kind: 'preset', id: b.piece })?.name}</div>}
                        </div>
                        <PresetSvg id={b.piece} size={44} />
                        {isHost && (
                          <button className="text-xs text-white/40 hover:text-rose-300" onClick={() => call('party:removeBot', { id: b.id })}>
                            제거
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="flex w-full flex-col items-center gap-2 py-1 text-white/30">
                        <div>빈 자리</div>
                        {isHost && (
                          <div className="flex gap-1.5">
                            {(['easy', 'normal', 'hard'] as const).map((lv) => (
                              <button key={lv} className="btn-ghost px-2.5 py-1 text-xs" onClick={() => call('party:addBot', { level: lv })}>
                                +🤖 {LEVEL_LABEL[lv]}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap gap-3">
            {isHost ? (
              <button
                className="btn-primary flex-1 py-4 text-xl"
                disabled={starting || total < 2 || !allReady}
                onClick={async () => {
                  setStarting(true);
                  const r = await call('party:start');
                  if (r?.gameId) go({ name: 'game', id: r.gameId });
                  setStarting(false);
                }}
              >
                {starting ? <Spinner /> : total < 2 ? '2명 이상 필요 (봇 추가 가능)' : !allReady ? '모두 준비 대기 중…' : '🎲 게임 시작!'}
              </button>
            ) : (
              <button className={`${myMember?.ready ? 'btn-ghost' : 'btn-green'} flex-1 py-4 text-xl`} onClick={() => call('party:ready', { ready: !myMember?.ready })}>
                {myMember?.ready ? '준비 취소' : '✔ 준비 완료'}
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {isHost && (
            <div className="panel space-y-3 p-4">
              <div className="font-display text-lg text-gold-300">방장 설정</div>
              <div>
                <label className="label">라운드</label>
                <RoundSelect value={party.settings.maxRounds} onChange={(v) => call('party:update', { maxRounds: v })} />
              </div>
              <div>
                <label className="label">게임 모드</label>
                <ModeSelect value={!!party.settings.special} onChange={(v) => call('party:update', { special: v })} />
              </div>
              <div>
                <label className="label">규칙</label>
                <HalvesSelect value={party.settings.halves !== false} onChange={(v) => call('party:update', { halves: v })} />
              </div>
              <div>
                <label className="label">최대 인원</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[2, 3, 4].map((n) => (
                    <button key={n} className={`rounded-lg py-1.5 text-sm font-bold ${party.maxPlayers === n ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`} onClick={() => call('party:update', { maxPlayers: n })}>
                      {n}명
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">턴 제한</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[30, 60, 90].map((n) => (
                    <button key={n} className={`rounded-lg py-1.5 text-sm font-bold ${party.settings.turnTimeoutSec === n ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`} onClick={() => call('party:update', { turnTimeoutSec: n })}>
                      {n}초
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[true, false].map((v) => (
                  <button key={String(v)} className={`rounded-lg py-1.5 text-sm font-bold ${party.isPublic === v ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`} onClick={() => call('party:update', { isPublic: v })}>
                    {v ? '공개' : '비공개'}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input className="input py-2 text-sm" type="password" placeholder={party.hasPassword ? '새 비밀번호' : '비밀번호 설정'} value={pw} onChange={(e) => setPw(e.target.value)} />
                <button
                  className="btn-blue shrink-0 whitespace-nowrap px-3 py-2 text-sm"
                  disabled={!pw && !party.hasPassword}
                  onClick={async () => {
                    await call('party:password', { password: pw });
                    setPw('');
                    toast({ kind: 'success', text: pw ? '비밀번호를 설정했어요.' : '비밀번호를 해제했어요.' });
                  }}
                >
                  {pw || !party.hasPassword ? '설정' : '해제'}
                </button>
              </div>
            </div>
          )}
          <div className="panel p-4">
            <div className="mb-2 font-display text-lg text-gold-300">친구 초대</div>
            {friends.filter((f) => f.online).length === 0 && <div className="py-3 text-sm text-white/40">접속 중인 친구가 없어요. 초대 코드를 공유해 보세요.</div>}
            <div className="space-y-1.5">
              {friends
                .filter((f) => f.online)
                .map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
                    <span className="text-sm font-bold">🟢 {f.nickname}</span>
                    <button
                      className="btn-primary px-2.5 py-1 text-xs"
                      disabled={party.members.some((m) => m.userId === f.id)}
                      onClick={async () => {
                        const r = await call('party:invite', { userId: f.id });
                        if (r) toast({ kind: 'success', text: `${f.nickname}님에게 초대를 보냈어요.` });
                      }}
                    >
                      {party.members.some((m) => m.userId === f.id) ? '참가 중' : '초대'}
                    </button>
                  </div>
                ))}
            </div>
          </div>
          <div className="panel p-4 text-sm text-white/60">
            <div className="mb-1 font-bold text-white/80">💡 안내</div>
            게임 말은 <button className="text-gold-300 underline" onClick={() => go({ name: 'profile' })}>프로필</button>에서 바꿀 수 있어요. 파티에 돌아오면 자동 반영됩니다.
          </div>
        </div>
      </div>
    </PageShell>
  );
}
