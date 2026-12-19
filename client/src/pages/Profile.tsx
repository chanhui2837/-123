import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { api, formatDuration, type Me } from '../api';
import { useApp } from '../store';
import { Avatar, PageShell, useToast } from '../components/ui';
import { PieceView, PresetSvg } from '../components/Piece';
import { PIECES } from '@shared/pieces';
import { CUSTOM_SKILL, SKILLS } from '@shared/skills';
import { sound } from '../sound';
import { PETS, SHOP_PIECES, isShopPiece, pieceGrade, tierOf } from '@shared/shop';
import { GradeBadge, PetView, gradeFrame } from '../components/Grade';
import { colorHex } from '@shared/colors';

/** 이미지 파일을 정사각형으로 잘라 작은 크기로 변환 */
export async function fileToSquareDataUrl(file: File, size: number, type: 'image/jpeg' | 'image/png' | 'image/webp', fit: 'cover' | 'contain' = 'cover'): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('PNG, JPG, WEBP 파일만 사용할 수 있습니다.');
  if (file.size > 3 * 1024 * 1024) throw new Error('파일 용량은 3MB 이하여야 합니다.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('이미지를 읽을 수 없습니다.'));
      i.src = url;
    });
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    const s = fit === 'cover' ? Math.max(size / img.width, size / img.height) : Math.min(size / img.width, size / img.height);
    const w = img.width * s,
      h = img.height * s;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return c.toDataURL(type, 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Profile() {
  const { me, setMe, go } = useApp();
  const toast = useToast();
  const [nick, setNick] = useState(me?.nickname ?? '');
  const [pw, setPw] = useState({ current: '', next: '', next2: '' });
  const fileRef = useRef<HTMLInputElement>(null);
  if (!me) return null;
  // 설정에서 고른 내 색 (자동이면 금색)
  const myColor = colorHex(me.settings?.color) ?? '#f5b81c';

  async function patch(body: any, okMsg?: string) {
    try {
      const r = await api<{ user: Me }>('/api/me', { method: 'PATCH', body });
      setMe(r.user);
      if (okMsg) toast({ kind: 'success', text: okMsg });
      return true;
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
      return false;
    }
  }

  const selected = me.piece.kind === 'custom' ? 'custom' : me.piece.id;
  const cats = [...new Set(PIECES.map((p) => p.category))];

  return (
    <PageShell title="내 프로필" onBack={() => go({ name: 'lobby' })}>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <div className="panel flex flex-col items-center p-6">
            <div className="relative">
              <Avatar src={me.avatar} name={me.nickname} size={112} ring={myColor} />
              <button className="btn-primary absolute -bottom-1 -right-1 h-9 w-9 rounded-full p-0" onClick={() => fileRef.current?.click()} title="사진 변경">
                📷
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  try {
                    const url = await fileToSquareDataUrl(f, 160, 'image/jpeg');
                    await patch({ avatar: url }, '프로필 사진을 변경했어요.');
                  } catch (err: any) {
                    toast({ kind: 'error', text: err.message });
                  }
                }}
              />
            </div>
            {me.avatar && (
              <button className="mt-3 text-xs text-white/40 hover:text-white" onClick={() => patch({ avatar: null }, '기본 이미지로 변경했어요.')}>
                기본 이미지로
              </button>
            )}
            <div className="mt-3 font-display text-2xl">{me.nickname}</div>
            <div className="text-sm text-white/40">@{me.username}</div>
            <div className="mt-5 grid w-full grid-cols-2 gap-2 text-center">
              {[
                ['총 플레이', `${me.stats.plays}판`],
                ['총 승리', `${me.stats.wins}승`],
                ['승률', `${me.stats.winRate}%`],
                ['플레이 시간', formatDuration(me.stats.playMs)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/5 p-2.5">
                  <div className="text-xs text-white/50">{k}</div>
                  <div className="font-display text-xl text-gold-300">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 grid w-full grid-cols-2 gap-2 text-center">
              <button className="rounded-xl bg-gold-500/15 p-2.5" onClick={() => go({ name: 'shop' })}>
                <div className="text-xs text-white/50">코인</div>
                <div className="font-display text-xl text-gold-300">🪙 {me.coins.toLocaleString()}</div>
              </button>
              <button className="rounded-xl bg-white/5 p-2.5" onClick={() => go({ name: 'ranking' })}>
                <div className="text-xs text-white/50">트로피 · {tierOf(me.trophies).name}</div>
                <div className="font-display text-xl" style={{ color: tierOf(me.trophies).color }}>
                  🏆 {me.trophies}
                </div>
              </button>
            </div>
            <button className="btn-ghost mt-4 w-full text-sm" onClick={() => go({ name: 'records' })}>
              📊 전적 자세히 보기
            </button>
          </div>

          <div className="panel p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-display text-lg text-gold-300">🐾 펫</div>
              <button className="text-xs text-white/50 hover:text-white" onClick={() => go({ name: 'shop' })}>
                상점 →
              </button>
            </div>
            <div className="mb-2 text-xs text-white/50">펫 능력은 일반·스페셜 모드 모두에서 작동해요.</div>
            {me.ownedPets.length === 0 ? (
              <div className="rounded-xl bg-white/5 p-3 text-center text-sm text-white/50">아직 펫이 없어요. 상점에서 데려와 보세요!</div>
            ) : (
              <div className="space-y-1.5">
                {PETS.filter((pt) => me.ownedPets.includes(pt.id)).map((pt) => (
                  <button
                    key={pt.id}
                    className={`flex w-full items-center gap-2 rounded-xl p-2 text-left ${me.pet === pt.id ? 'bg-emerald-500/20 ring-1 ring-emerald-400' : 'bg-white/5'}`}
                    onClick={() => patch({ pet: me.pet === pt.id ? null : pt.id }, me.pet === pt.id ? '펫을 해제했어요.' : `「${pt.name}」을(를) 장착했어요.`)}
                  >
                    <PetView pet={pt} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">
                        {pt.name} <GradeBadge grade={pt.grade} />
                      </div>
                      <div className="truncate text-[11px] text-white/60">{pt.desc}</div>
                      <div className="truncate text-[11px] text-rose-300">👎 {pt.cons}</div>
                    </div>
                    <span className="text-xs">{me.pet === pt.id ? '✔ 장착' : '장착'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="panel space-y-3 p-5">
            <div className="font-display text-lg text-gold-300">닉네임</div>
            <div className="flex gap-2">
              <input className="input" maxLength={10} value={nick} onChange={(e) => setNick(e.target.value)} />
              <button className="btn-primary shrink-0 whitespace-nowrap px-4" disabled={nick.trim() === me.nickname} onClick={() => patch({ nickname: nick }, '닉네임을 변경했어요.')}>
                저장
              </button>
            </div>
          </div>

          <div className="panel space-y-2.5 p-5">
            <div className="font-display text-lg text-gold-300">비밀번호 변경</div>
            <input className="input" type="password" placeholder="현재 비밀번호" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <input className="input" type="password" placeholder="새 비밀번호 (영문+숫자 8자 이상)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <input className="input" type="password" placeholder="새 비밀번호 확인" value={pw.next2} onChange={(e) => setPw({ ...pw, next2: e.target.value })} />
            <button
              className="btn-blue w-full"
              onClick={async () => {
                if (pw.next !== pw.next2) return toast({ kind: 'error', text: '새 비밀번호 확인이 일치하지 않습니다.' });
                try {
                  await api('/api/me/password', { body: { current: pw.current, next: pw.next } });
                  setPw({ current: '', next: '', next2: '' });
                  toast({ kind: 'success', text: '비밀번호를 변경했어요.' });
                } catch (e: any) {
                  toast({ kind: 'error', text: e.message });
                }
              }}
            >
              변경하기
            </button>
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="font-display text-2xl text-gold-300">게임 말 선택</div>
            <div className="text-sm text-white/50">{PIECES.length + 1}종</div>
          </div>
          <div className="mb-4 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-3 text-sm">
            <b className="text-fuchsia-200">✨ 지금 고른 말의 스킬 (스페셜 모드 전용): {(selected === 'custom' ? CUSTOM_SKILL : SKILLS[selected])?.name}</b>
            <div className="text-white/70">{(selected === 'custom' ? CUSTOM_SKILL : SKILLS[selected])?.desc}</div>
            {selected !== 'custom' && SKILLS[selected]?.cons && <div className="text-rose-300">👎 {SKILLS[selected].cons}</div>}
          </div>
          <div className="mb-5 rounded-2xl border border-rose-400/30 bg-gradient-to-r from-rose-500/20 to-violet-500/10 p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="grid h-20 w-20 place-items-center rounded-xl bg-black/30">
                {me.hasCustomPiece ? <PieceView piece={{ kind: 'custom', userId: me.id, rev: me.customRev }} size={64} /> : <span className="text-4xl">🎨</span>}
              </div>
              <div className="flex-1">
                <div className="font-display text-xl">나만의 말</div>
                <div className="text-sm text-white/60">{me.hasCustomPiece ? '직접 그린 말이 저장되어 있어요.' : '캔버스에 직접 그려서 게임 말로 사용하세요.'}</div>
              </div>
              <div className="flex gap-2">
                {me.hasCustomPiece && (
                  <button className={selected === 'custom' ? 'btn-green' : 'btn-ghost'} onClick={() => patch({ piece: { kind: 'custom' } }, '나만의 말을 선택했어요.')}>
                    {selected === 'custom' ? '✔ 사용 중' : '사용하기'}
                  </button>
                )}
                <button className="btn-primary" onClick={() => go({ name: 'editor' })}>
                  {me.hasCustomPiece ? '다시 그리기' : '그리러 가기'}
                </button>
              </div>
            </div>
          </div>
          {cats.map((cat) => (
            <div key={cat} className="mb-4">
              <div className="mb-2 text-sm font-bold text-white/50">{cat}</div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                {PIECES.filter((p) => p.category === cat).map((p) => {
                  const locked = isShopPiece(p.id) && !me.ownedPieces.includes(p.id);
                  return (
                  <motion.button
                    key={p.id}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.93 }}
                    className={`relative flex flex-col items-center gap-1 rounded-xl border p-2 transition ${selected === p.id ? 'bg-gold-500/25 ring-2 ring-gold-400' : 'hover:bg-white/10'} ${locked ? 'opacity-60' : ''}`}
                    style={isShopPiece(p.id) ? gradeFrame(pieceGrade(p.id)) : { borderColor: 'transparent', background: 'rgba(255,255,255,.05)' }}
                    onClick={() => {
                      sound.play('click');
                      if (locked) {
                        if (confirm(`「${p.name}」은(는) 상점에서 🪙 ${SHOP_PIECES[p.id].price.toLocaleString()}에 살 수 있어요. 상점으로 갈까요?`)) go({ name: 'shop' });
                        return;
                      }
                      patch({ piece: { kind: 'preset', id: p.id } });
                    }}
                  >
                    {isShopPiece(p.id) && <GradeBadge grade={pieceGrade(p.id)} className="absolute -top-1.5 left-1" />}
                    {locked && <span className="absolute right-1 top-1 text-xs">🔒</span>}
                    <PresetSvg id={p.id} size={48} />
                    <span className="text-center text-[11px] leading-tight text-white/80">{p.name}</span>
                    <span className="text-center text-[10px] leading-tight text-fuchsia-300" title={SKILLS[p.id]?.desc}>
                      ✨{SKILLS[p.id]?.name}
                    </span>
                  </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
