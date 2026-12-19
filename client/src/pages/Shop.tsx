import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../api';
import { useApp } from '../store';
import { PageShell, useToast } from '../components/ui';
import { PresetSvg } from '../components/Piece';
import { GradeBadge, PetView, gradeFrame } from '../components/Grade';
import { PIECES } from '@shared/pieces';
import { SKILLS, CATEGORY_COLOR } from '@shared/skills';
import { GRADES, GRADE_ORDER, PETS, RANK_COINS, SHOP_PIECES, TROPHY_TABLE, PLAY_COINS, type Grade } from '@shared/shop';
import { sound } from '../sound';

export default function Shop() {
  const { me, setMe, go, refreshMe } = useApp();
  const toast = useToast();
  const [tab, setTab] = useState<'pieces' | 'pets' | 'coins'>('pieces');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    refreshMe().catch(() => {});
  }, [refreshMe]);
  if (!me) return null;

  const buy = async (kind: 'piece' | 'pet', id: string, name: string, price: number) => {
    if (!confirm(`「${name}」을(를) 🪙 ${price.toLocaleString()}에 살까요? 사면 바로 장착돼요.`)) return;
    setBusy(id);
    try {
      const r = await api<{ user: any }>('/api/shop/buy', { body: { kind, id } });
      setMe(r.user);
      sound.play('buy');
      toast({ kind: 'success', text: `🎉 「${name}」 구매 완료! 장착했어요.` });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setBusy('');
    }
  };
  const equip = async (body: object, text: string) => {
    try {
      const r = await api<{ user: any }>('/api/me', { method: 'PATCH', body });
      setMe(r.user);
      sound.play('click');
      toast({ kind: 'success', text });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  };

  const shopPieces = PIECES.filter((p) => SHOP_PIECES[p.id]).sort((a, b) => SHOP_PIECES[a.id].price - SHOP_PIECES[b.id].price);
  const byGrade = (g: Grade) => GRADE_ORDER.indexOf(g);

  return (
    <PageShell
      title="상점"
      onBack={() => go({ name: 'lobby' })}
      right={<div className="rounded-xl border border-gold-400/40 bg-gold-500/15 px-3 py-2 font-display text-lg text-gold-200">🪙 {me.coins.toLocaleString()}</div>}
    >
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {(
          [
            ['pieces', '🎲 말'],
            ['pets', '🐾 펫'],
            ['coins', '🪙 코인 얻는 법'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-xl px-4 py-2 font-bold ${tab === k ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-white/60">
        등급:
        {GRADE_ORDER.map((g) => (
          <GradeBadge key={g} grade={g} />
        ))}
        <span className="ml-1">· 등급마다 5종씩, 비쌀수록 능력도 세지만 불이익도 커요</span>
      </div>

      {tab === 'pieces' && (
        <>
          <div className="panel mb-4 p-3 text-sm text-white/70">
            상점 말의 능력은 <b className="text-fuchsia-200">✨ 스페셜 모드</b>에서 작동해요. 기본 말 {PIECES.length - shopPieces.length}종은 모두 <GradeBadge grade="common" /> 등급으로 무료예요. 비쌀수록 능력이 세지만 <b className="text-rose-300">👎 불이익</b>도 커져요. 동물은 말이 아니라 펫이에요.
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shopPieces.map((p) => {
              const info = SHOP_PIECES[p.id];
              const sk = SKILLS[p.id];
              const owned = me.ownedPieces.includes(p.id);
              const using = me.piece.kind === 'preset' && me.piece.id === p.id;
              return (
                <motion.div key={p.id} whileHover={{ y: -3 }} className="relative flex flex-col rounded-2xl border-2 p-4" style={gradeFrame(info.grade)}>
                  <div className="flex items-center gap-3">
                    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-black/25">
                      <PresetSvg id={p.id} size={64} />
                    </div>
                    <div className="min-w-0">
                      <GradeBadge grade={info.grade} />
                      <div className="mt-1 font-display text-xl leading-tight">{p.name}</div>
                      <div className="text-xs font-bold" style={{ color: CATEGORY_COLOR[sk.category] }}>
                        ✨ {sk.name} · {sk.category}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex-1 text-xs leading-relaxed">
                    <div className="text-emerald-200">👍 {sk.desc}</div>
                    {sk.cons && <div className="mt-1 text-rose-300">👎 {sk.cons}</div>}
                  </div>
                  <div className="mt-3">
                    {using ? (
                      <div className="rounded-xl bg-emerald-500/20 py-2 text-center text-sm font-bold text-emerald-200">✔ 사용 중</div>
                    ) : owned ? (
                      <button className="btn-green w-full" onClick={() => equip({ piece: { kind: 'preset', id: p.id } }, `「${p.name}」을(를) 장착했어요.`)}>
                        장착하기
                      </button>
                    ) : (
                      <button className="btn-primary w-full" disabled={busy === p.id || me.coins < info.price} onClick={() => buy('piece', p.id, p.name, info.price)}>
                        🪙 {info.price.toLocaleString()} {me.coins < info.price ? `· ${(info.price - me.coins).toLocaleString()} 부족` : '구매'}
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'pets' && (
        <>
          <div className="panel mb-4 p-3 text-sm text-white/70">
            동물은 모두 펫이에요. 펫을 장착하면 말에게 이득이 생기고, 펫 능력은 <b>🎲 일반 모드와 ✨ 스페셜 모드 모두</b>에서 작동해요. 기본으로 주는 펫은 없고 상점에서 사야 해요. 비싼 펫일수록 이득이 크지만 <b className="text-rose-300">👎 불이익</b> 조건이 걸리면 손해도 커요. 펫은 하나만 장착할 수 있어요.
            {me.pet && (
              <button className="btn-ghost ml-2 px-2 py-1 text-xs" onClick={() => equip({ pet: null }, '펫을 해제했어요.')}>
                펫 해제
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PETS.slice()
              .sort((a, b) => byGrade(a.grade) - byGrade(b.grade) || a.price - b.price)
              .map((pt) => {
                const owned = me.ownedPets.includes(pt.id);
                const using = me.pet === pt.id;
                return (
                  <motion.div key={pt.id} whileHover={{ y: -3 }} className="flex flex-col rounded-2xl border-2 p-4" style={gradeFrame(pt.grade)}>
                    <div className="flex items-center gap-3">
                      <PetView pet={pt} size={64} />
                      <div>
                        <GradeBadge grade={pt.grade} />
                        <div className="mt-1 font-display text-xl leading-tight">{pt.name}</div>
                        <div className="text-xs font-bold text-emerald-200">🐾 {pt.ability}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex-1 text-xs leading-relaxed">
                      <div className="text-emerald-200">👍 {pt.desc}</div>
                      <div className="mt-1 text-rose-300">👎 {pt.cons}</div>
                    </div>
                    <div className="mt-3">
                      {using ? (
                        <div className="rounded-xl bg-emerald-500/20 py-2 text-center text-sm font-bold text-emerald-200">✔ 장착 중</div>
                      ) : owned ? (
                        <button className="btn-green w-full" onClick={() => equip({ pet: pt.id }, `「${pt.name}」을(를) 장착했어요.`)}>
                          장착하기
                        </button>
                      ) : (
                        <button className="btn-primary w-full" disabled={busy === pt.id || me.coins < pt.price} onClick={() => buy('pet', pt.id, pt.name, pt.price)}>
                          🪙 {pt.price.toLocaleString()} {me.coins < pt.price ? `· ${(pt.price - me.coins).toLocaleString()} 부족` : '구매'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
          </div>
        </>
      )}

      {tab === 'coins' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="panel p-4 text-sm leading-relaxed text-white/80">
            <div className="mb-2 font-display text-xl text-gold-300">🪙 게임 중에 버는 코인</div>
            <ul className="list-disc space-y-1 pl-5">
              <li>출발지를 지나 월급을 받을 때 +{PLAY_COINS.salary}</li>
              <li>땅을 살 때 +{PLAY_COINS.buy}</li>
              <li>건물을 지을 때 +{PLAY_COINS.build}</li>
              <li>내 땅에서 통행료를 받을 때 +{PLAY_COINS.tollIn}</li>
              <li>아이템 카드를 쓸 때 +{PLAY_COINS.item}</li>
            </ul>
            <div className="mt-2 text-xs text-white/50">게임 중 코인은 한 판에 최대 {PLAY_COINS.cap}개까지 모이고, 게임이 끝나면 순위 코인과 함께 받아요.</div>
          </div>
          <div className="panel p-4 text-sm text-white/80">
            <div className="mb-2 font-display text-xl text-gold-300">🏁 순위 보상</div>
            <table className="w-full text-center text-xs">
              <thead className="text-white/50">
                <tr>
                  <th className="py-1 text-left">인원</th>
                  <th>1등</th>
                  <th>2등</th>
                  <th>3등</th>
                  <th>4등</th>
                </tr>
              </thead>
              <tbody>
                {[2, 3, 4].map((n) => (
                  <tr key={n} className="border-t border-white/10">
                    <td className="py-1.5 text-left font-bold">{n}명</td>
                    {[0, 1, 2, 3].map((i) => (
                      <td key={i}>
                        {i < n ? (
                          <>
                            <div className={TROPHY_TABLE[n][i] > 0 ? 'text-emerald-300' : TROPHY_TABLE[n][i] < 0 ? 'text-rose-300' : 'text-white/60'}>
                              🏆 {TROPHY_TABLE[n][i] > 0 ? '+' : ''}
                              {TROPHY_TABLE[n][i]}
                            </div>
                            <div className="text-gold-200">🪙 +{RANK_COINS[n][i]}</div>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 text-xs text-white/50">봇이 있는 게임은 트로피가 절반, 코인이 70%예요. 트로피는 0 아래로 내려가지 않아요.</div>
          </div>
          <div className="panel p-4 text-sm text-white/70 md:col-span-2">
            등급 가격대: {GRADE_ORDER.map((g) => `${GRADES[g].name}`).join(' < ')} · 말 🪙500~12,000 · 펫 🪙300~22,000 · 등급마다 말 5종, 펫 5종
          </div>
        </div>
      )}
    </PageShell>
  );
}
