import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store';
import { PageShell } from '../components/ui';
import { CARDS, FUND_PAY, ISLAND_TURNS, LOAN_MAX, SALARY, SPACE_FEE, START_CASH, START_CASH_2P, TILES, formatMoney, GROUP_COLORS, GROUP_NAMES } from '@shared/board';
import { PresetSvg } from '../components/Piece';
import { PIECES } from '@shared/pieces';
import { CATEGORY_COLOR, CUSTOM_SKILL, SKILLS } from '@shared/skills';
import { ITEMS, ITEM_IDS, ITEM_SLOTS } from '@shared/items';
import { ItemCardView } from '../game/Items';
import { GRADE_ORDER, GRADES, PETS, RANK_COINS, SHOP_PIECES, TIERS, TROPHY_TABLE, isShopPiece, pieceGrade } from '@shared/shop';
import { GradeBadge, PetView } from '../components/Grade';
import { sound } from '../sound';

const TUTORIAL = [
  { icon: '🎲', title: '주사위를 굴려요', text: '내 차례가 되면 「주사위 굴리기」를 누르세요. 두 주사위의 합만큼 한 칸씩 이동합니다. 더블이면 한 번 더! 하지만 더블 3번 연속이면 무인도행이에요.' },
  { icon: '💰', title: '시작 자금과 월급', text: `3~4명이면 ${formatMoney(START_CASH)}원, 2명이면 그 두 배인 ${formatMoney(START_CASH_2P)}원으로 시작해요. 출발지를 지날 때마다 월급 ${formatMoney(SALARY)}원을 받습니다.` },
  { icon: '🏠', title: '전반전: 땅을 사요', text: '1라운드(전반전)에는 주인 없는 증서를 사기만 해요. 도시는 대지료를 받지만, 제주도·부산·서울과 탈것(콩코드·퀸 엘리자베스·컬럼비아)은 후반전부터 통행료를 받습니다.' },
  { icon: '🏗️', title: '후반전: 건물을 지어요', text: '2라운드(후반전)부터는 내 차례에 주사위를 굴리기 전, 내 도시 어디에나 별장(1~2채)·빌딩·호텔 중 하나를 지을 수 있어요. 더 큰 건물로 바꾸면 차액만 냅니다.' },
  { icon: '💸', title: '통행료와 돈 마련', text: '남의 땅에 서면 증서에 적힌 통행료를 냅니다. 돈이 모자라면 건물·증서를 은행에 산 값에 팔거나, 받을 사람에게 증서를 넘기거나(거스름돈 없음), 대출·거래로 마련해요.' },
  { icon: '🔑', title: '황금열쇠', text: '30장의 카드 중 맨 위 한 장을 뽑아요. 쓴 카드는 맨 아래로 돌아가고, 우대권·무전기는 쓸 때까지 갖고 있다가 팔거나 거래할 수도 있어요.' },
  { icon: '🚀', title: '특수 칸', text: `무인도는 ${ISLAND_TURNS}턴 갇히고 더블이면 탈출해 다시 굴립니다. 우주여행 칸에 서면 컬럼비아호 주인에게 ${formatMoney(SPACE_FEE)}원(주인 없으면 무료)을 내고, 다음 차례에 원하는 곳으로 가요. 사회복지기금은 ${formatMoney(FUND_PAY)}원을 내고, 수령처에서 모두 가져갑니다.` },
  { icon: '🏆', title: '승리', text: '모두가 파산하고 혼자 남으면 승리! 라운드 제한이 있으면 마지막 라운드가 끝났을 때 총자산(현금+땅+건물−대출)이 가장 많은 사람이 이깁니다.' },
];

export default function Rules() {
  const { go } = useApp();
  const [tab, setTab] = useState<'tutorial' | 'rules' | 'board' | 'cards' | 'skills' | 'items' | 'shop'>('tutorial');
  const [step, setStep] = useState(0);
  const cities = TILES.filter((t) => t.kind === 'city');
  const specials = TILES.filter((t) => t.kind === 'special');
  return (
    <PageShell title="게임 방법" onBack={() => go({ name: 'lobby' })}>
      <div className="mb-4 flex gap-1.5 overflow-x-auto">
        {(
          [
            ['tutorial', '튜토리얼'],
            ['rules', '전체 규칙'],
            ['board', '도시 정보'],
            ['cards', '황금열쇠'],
            ['skills', '말 스킬'],
            ['items', '아이템 카드'],
            ['shop', '상점·펫·트로피'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            className={`whitespace-nowrap rounded-xl px-4 py-2 font-bold ${tab === k ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70'}`}
            onClick={() => {
              setTab(k);
              sound.play('click');
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'tutorial' && (
        <div className="panel overflow-hidden p-6">
          <div className="mb-5 flex gap-1">
            {TUTORIAL.map((_, i) => (
              <div key={i} className={`h-1.5 flex-1 rounded-full transition ${i <= step ? 'bg-gold-400' : 'bg-white/10'}`} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} className="flex min-h-[220px] flex-col items-center text-center">
              <motion.div className="mb-4 text-7xl" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
                {TUTORIAL[step].icon}
              </motion.div>
              <div className="mb-3 font-display text-3xl text-gold-300">
                {step + 1}. {TUTORIAL[step].title}
              </div>
              <p className="max-w-xl leading-relaxed text-white/80">{TUTORIAL[step].text}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex justify-between">
            <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
              ← 이전
            </button>
            {step < TUTORIAL.length - 1 ? (
              <button className="btn-primary" onClick={() => { setStep(step + 1); sound.play('click'); }}>
                다음 →
              </button>
            ) : (
              <button className="btn-green" onClick={() => go({ name: 'lobby' })}>
                🎲 게임하러 가기
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'rules' && (
        <div className="panel space-y-5 p-6 leading-relaxed text-white/85">
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">준비</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>2~4명. 순서는 무작위로 정해집니다.</li>
              <li>시작 자금: 3~4명은 1인당 50만원권 3장, 10만원권 10장, 5만·2만·1만·5천·1천원권 각 5장 = <b>{formatMoney(START_CASH)}원</b>. 2명은 두 배인 <b>{formatMoney(START_CASH_2P)}원</b>.</li>
              <li>증서 29장(도시 23 + 대한민국 3 + 탈것 3), 황금열쇠 30장.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">진행</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>주사위 2개의 합만큼 시계 방향으로 이동. 더블이면 한 번 더 (3연속 더블은 무인도).</li>
              <li>출발지를 지나거나 도착하면 월급 {formatMoney(SALARY)}원. 단, 황금열쇠 「무인도로 가시오」는 월급 없음.</li>
              <li>
                <b>전반전(1라운드)</b>: 증서만 살 수 있어요. 건물은 못 짓고, 건물을 지을 필요가 없는 증서(제주도·부산·서울·탈것)는 통행료를 받지 않으며, 건물 세금 카드도 적용되지 않습니다.
              </li>
              <li>
                <b>후반전(2라운드~)</b>: 자기 차례에 주사위를 굴리기 전, 내 도시 어디에나 건물을 지을 수 있어요. (방장 설정에서 전·후반 구분을 끌 수도 있어요)
              </li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">건물과 통행료</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>한 땅에는 별장(1~2채)·빌딩·호텔 중 한 가지만. 증서에 적힌 대로 대지료 / 별장 1채 / 별장 2채 / 빌딩 / 호텔 중 하나의 통행료를 받습니다.</li>
              <li>건축비는 지역마다 같아요: 아시아·아프리카 별장 5만·빌딩 15만·호텔 25만, 유럽·북미 10·30·50만, 남미·태평양 15·45·75만, 대도시 20·60·100만.</li>
              <li>더 큰 건물로 바꾸면 기존 건물값은 은행이 돌려주므로 차액만 냅니다.</li>
              <li>건물·증서를 은행에 팔면 산 값을 그대로 돌려받습니다. (황금열쇠 「반액대매출」만 반값)</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">특수 칸</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>무인도: {ISLAND_TURNS}턴 동안 갇힘. 차례마다 굴려 더블이면 탈출하고, 다시 굴려 이동합니다. 특수무전기로 즉시 탈출 가능.</li>
              <li>우주여행: 도착하면 더블과 상관없이 차례가 끝나요. 컬럼비아호 주인에게 탑승료 {formatMoney(SPACE_FEE)}원(주인이 없으면 무료). 다음 차례에 원하는 칸으로 이동하며, 출발지를 지나면 월급을 받습니다.</li>
              <li>컬럼비아호 증서 자체에 도착하면 통행료 40만원.</li>
              <li>사회복지기금 접수처: {formatMoney(FUND_PAY)}원 기부. 수령처: 쌓인 기금 전부를 받음.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">돈이 부족할 때 · 대출 · 파산</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>건물·증서·보관 카드(우대권 30만, 무전기 20만)를 은행에 팔아 마련할 수 있어요.</li>
              <li>통행료라면 받을 사람에게 증서(건물 포함)를 넘겨 정리할 수도 있어요. 증서 가치가 더 커도 거스름돈은 없습니다.</li>
              <li>대출: 게임 중 한 번, 최대 {formatMoney(LOAN_MAX)}원. 다른 플레이어 한 명 이상의 동의가 필요하고, 3라운드 안에 나눠서 또는 한 번에 갚아야 해요. 기한을 넘기면 차례가 시작될 때 강제로 갚습니다.</li>
              <li>모든 방법으로도 못 갚으면 파산. 남은 현금은 받을 사람에게, 증서는 은행으로 돌아갑니다.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">거래와 종료</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>현금·증서(건물 포함)·우대권·무전기를 섞어 언제든 거래를 제안할 수 있어요. 수락·거절·조건 수정·취소가 가능하고, 수락하면 서버가 다시 확인한 뒤 한꺼번에 넘어갑니다.</li>
              <li>최후의 1인이 승리. 라운드 제한 게임은 마지막 라운드 종료 시 총자산 1위가 승리합니다.</li>
            </ul>
          </section>
          <p className="text-xs text-white/40">
            ※ 금액표·카드·규칙은 씨앗사 부루마불(구판, 대형판 29개 증서) 규칙서와 증서를 정리한 자료를 따랐고, 그래픽·음향은 직접 만들었습니다. 규칙서에 없는 부분(장기자랑 상금 5만원, 땅만 은행에 팔 때의 값, 전·후반전을 1·2라운드로 나눈 것)은 게임에 맞게 정했습니다.
          </p>
        </div>
      )}

      {tab === 'board' && (
        <div className="panel overflow-x-auto p-4">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-white/50">
              <tr className="border-b border-white/10 text-left">
                <th className="p-2">증서</th>
                <th className="p-2 text-right">땅값</th>
                <th className="p-2 text-right">건축비 (별장/빌딩/호텔)</th>
                <th className="p-2 text-right">대지료</th>
                <th className="p-2 text-right">별장1</th>
                <th className="p-2 text-right">별장2</th>
                <th className="p-2 text-right">빌딩</th>
                <th className="p-2 text-right">호텔</th>
              </tr>
            </thead>
            <tbody>
              {cities.map((t) => (
                <tr key={t.index} className="border-b border-white/5">
                  <td className="p-2 font-bold">
                    <span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: GROUP_COLORS[t.group!] }} title={GROUP_NAMES[t.group!]} />
                    {t.name} <span className="text-xs text-white/40">{t.region}</span>
                  </td>
                  <td className="p-2 text-right">{formatMoney(t.price!)}</td>
                  <td className="p-2 text-right text-white/70">
                    {formatMoney(t.villaCost!)} / {formatMoney(t.buildingCost!)} / {formatMoney(t.hotelCost!)}
                  </td>
                  <td className="p-2 text-right">{formatMoney(t.landToll!)}</td>
                  <td className="p-2 text-right">{formatMoney(t.villa1Toll!)}</td>
                  <td className="p-2 text-right">{formatMoney(t.villa2Toll!)}</td>
                  <td className="p-2 text-right">{formatMoney(t.buildingToll!)}</td>
                  <td className="p-2 text-right text-gold-300">{formatMoney(t.hotelToll!)}</td>
                </tr>
              ))}
              {specials.map((t) => (
                <tr key={t.index} className="border-b border-white/5">
                  <td className="p-2 font-bold">⭐ {t.name}</td>
                  <td className="p-2 text-right">{formatMoney(t.price!)}</td>
                  <td className="p-2 text-right text-white/40" colSpan={5}>
                    건물 없음 · 후반전부터 통행료{t.index === 32 ? ' · 우주여행 탑승료 20만도 받음' : ''}
                  </td>
                  <td className="p-2 text-right text-gold-300">{formatMoney(t.toll!)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'skills' && (
        <div>
          <div className="panel mb-4 p-4 text-sm leading-relaxed text-white/80">
            <b className="text-fuchsia-200">✨ 스페셜 모드</b>에서는 말마다 스킬이 하나씩 있어요. 직접 누르는 게 아니라 <b>조건이 맞을 때마다 자동으로</b> 발동합니다. 일반 모드에서는 스킬이 없어요. 스킬은 돈·공격·이동·건설·방어·아이템 6가지 종류가 있어요. (방어 스킬을 가진 말은 공격을 튕겨낼 수 있어요)
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {PIECES.map((p) => (
              <div key={p.id} className="panel flex items-center gap-3 p-3">
                <PresetSvg id={p.id} size={48} />
                <div className="min-w-0">
                  <div className="text-xs text-white/50">
                    {p.name} · {p.category} {isShopPiece(p.id) && <GradeBadge grade={pieceGrade(p.id)} />}
                  </div>
                  <div className="font-bold text-fuchsia-200">
                    {SKILLS[p.id]?.name}{' '}
                    <span className="rounded px-1.5 py-0.5 text-[10px] text-white" style={{ background: CATEGORY_COLOR[SKILLS[p.id].category] + '66' }}>
                      {SKILLS[p.id].category}
                    </span>
                  </div>
                  <div className="text-xs text-white/70">{SKILLS[p.id]?.desc}</div>
                  {SKILLS[p.id]?.cons && <div className="text-xs text-rose-300">👎 {SKILLS[p.id].cons}</div>}
                </div>
              </div>
            ))}
            <div className="panel flex items-center gap-3 p-3">
              <div className="grid h-12 w-12 place-items-center text-3xl">🎨</div>
              <div>
                <div className="text-xs text-white/50">직접 그린 말</div>
                <div className="font-bold text-fuchsia-200">{CUSTOM_SKILL.name}</div>
                <div className="text-xs text-white/70">{CUSTOM_SKILL.desc}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'items' && (
        <div>
          <div className="panel mb-4 p-4 text-sm leading-relaxed text-white/80">
            <b className="text-violet-200">🃏 아이템 카드</b>는 <b>✨ 스페셜 모드</b>에서 <b>땅을 살 때마다 1장씩</b> 받아요. 스킬과 달리 <b>내가 원할 때</b> 쓸 수 있어요. 내 차례에 주사위를 굴리기 전, 한 차례에 1장씩 쓸 수 있고 최대 {ITEM_SLOTS}장까지 가질 수 있어요(마술 모자·붕어빵치노는 4장). 가방이 꽉 차면 새 카드는 놓치니, 필요 없는 카드는 버려서 자리를 만드세요. 다른 사람이 어떤 카드를 가졌는지는 모두에게 보여요.
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {ITEM_IDS.map((id) => (
              <div key={id} className="panel flex items-center gap-3 p-3">
                <ItemCardView def={ITEMS[id]} size="sm" />
                <div className="min-w-0">
                  <div className="font-bold">
                    {ITEMS[id].name} {ITEMS[id].attack && <span className="text-[10px] text-rose-300">⚔️공격</span>}
                  </div>
                  <div className="text-xs text-white/70">{ITEMS[id].desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'shop' && (
        <div className="space-y-4">
          <div className="panel p-4 text-sm leading-relaxed text-white/80">
            <div className="mb-1 font-display text-xl text-gold-300">🪙 코인</div>
            게임을 하면서 월급·땅 구매·건설·통행료 수입·아이템 사용으로 코인이 모이고, 게임이 끝나면 순위 코인을 더해 받아요. 코인으로 상점에서 말과 펫을 살 수 있어요. 봇이 있는 게임은 코인 70%.
          </div>
          <div className="panel overflow-x-auto p-4">
            <div className="mb-2 font-display text-xl text-gold-300">🏆 트로피</div>
            <table className="w-full min-w-[420px] text-center text-sm">
              <thead className="text-white/50">
                <tr>
                  <th className="text-left">인원</th>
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
                      <td key={i}>{i < n ? `${TROPHY_TABLE[n][i] > 0 ? '+' : ''}${TROPHY_TABLE[n][i]} 🏆 / 🪙${RANK_COINS[n][i]}` : '-'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 text-xs text-white/50">
              봇이 있는 게임은 트로피 절반. 트로피는 0 아래로 내려가지 않아요. 티어: {TIERS.map((t) => `${t.emoji}${t.name} ${t.min}+`).join(' · ')}
            </div>
          </div>
          <div className="panel p-4 text-sm text-white/80">
            <div className="mb-2 font-display text-xl text-gold-300">💎 등급</div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {GRADE_ORDER.map((g) => (
                <GradeBadge key={g} grade={g} />
              ))}
            </div>
            등급은 드문 정도·가격·능력에 맞춰 정해져요. 등급마다 상점 말 5종, 펫 5종이 있어요. 비쌀수록 능력이 세지만 그만큼 불이익(무인도 벌금, 통행료 증가, 월급 감소 등)도 커져서, 불이익 조건이 걸리면 크게 손해 볼 수 있어요. 불이익 벌금은 가진 현금 안에서만 내요. 기본 말은 {GRADES.common.name} 등급(무료), 상점 말 {Object.keys(SHOP_PIECES).length}종은 {GRADES.rare.name}~{GRADES.transcendent.name}이에요. 동물은 말이 아니라 펫이에요.
          </div>
          <div className="panel p-4">
            <div className="mb-2 font-display text-xl text-gold-300">🐾 펫 (일반·스페셜 모두 작동)</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {PETS.map((pt) => (
                <div key={pt.id} className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
                  <PetView pet={pt} size={36} />
                  <div className="min-w-0 text-xs">
                    <div className="font-bold">
                      {pt.name} <GradeBadge grade={pt.grade} /> <span className="text-gold-200">🪙{pt.price.toLocaleString()}</span>
                    </div>
                    <div className="text-white/60">{pt.desc}</div>
                    <div className="text-rose-300">👎 {pt.cons}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'cards' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c) => (
            <div key={c.id} className="panel flex gap-3 p-4">
              <div className="text-3xl">{c.tone === 'good' ? '🎁' : c.tone === 'bad' ? '⚠️' : c.tone === 'item' ? '🎫' : '🧭'}</div>
              <div>
                <div className="font-bold text-gold-300">{c.title}</div>
                <div className="text-sm text-white/70">{c.text}</div>
              </div>
            </div>
          ))}
          <div className="panel flex items-center justify-center p-4 text-white/40">
            <PresetSvg id="king" size={40} /> 총 {CARDS.length}장
          </div>
        </div>
      )}
    </PageShell>
  );
}
