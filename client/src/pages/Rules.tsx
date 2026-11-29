import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../store';
import { PageShell } from '../components/ui';
import { CARDS, FUND_PAY, ISLAND_TURNS, SALARY, SPACE_FEE, START_CASH, TILES, formatMoney, GROUP_COLORS } from '@shared/board';
import { PresetSvg } from '../components/Piece';
import { sound } from '../sound';

const TUTORIAL = [
  { icon: '🎲', title: '주사위를 굴려요', text: '내 차례가 되면 화면 가운데의 「주사위 굴리기」를 누르세요. 두 주사위의 합만큼 말이 한 칸씩 이동합니다. 같은 숫자(더블)가 나오면 한 번 더 굴릴 수 있지만, 더블 3번 연속이면 무인도로 갑니다.' },
  { icon: '🏠', title: '도시를 사요', text: `주인이 없는 도시에 도착하면 살 수 있어요. 처음에는 모두 ${formatMoney(START_CASH)}원을 가지고 시작하고, 출발지를 지날 때마다 월급 ${formatMoney(SALARY)}원을 받습니다.` },
  { icon: '🏗️', title: '건물을 지어요', text: '내가 가진 도시에 다시 도착하면 별장(최대 2채), 빌딩, 호텔을 지을 수 있어요. 건물이 많을수록 통행료가 크게 올라갑니다. 땅을 산 바로 그 턴에는 지을 수 없어요.' },
  { icon: '💸', title: '통행료를 내요', text: '다른 사람의 땅에 도착하면 통행료를 자동으로 냅니다. 현금이 모자라면 건물이나 땅을 은행에 반값으로 팔아 갚아야 하고, 그래도 부족하면 파산합니다.' },
  { icon: '🔑', title: '황금열쇠', text: '황금열쇠 칸에서는 카드를 한 장 뽑아요. 복권 당첨, 세금, 이동, 우대권(통행료 면제), 무인도 탈출권 등 다양한 일이 생깁니다.' },
  { icon: '🚀', title: '특수 칸', text: `무인도는 ${ISLAND_TURNS}턴 동안 갇히고 더블이 나오면 탈출합니다. 우주여행 칸에 도착하면 다음 차례에 원하는 칸으로 날아갈 수 있어요(비용 ${formatMoney(SPACE_FEE)}원, 컬럼비아호 주인에게). 사회복지기금 접수처에서는 ${formatMoney(FUND_PAY)}원을 내고, 수령처에서는 모인 기금을 모두 가져갑니다.` },
  { icon: '🤝', title: '거래해요', text: '「거래」 탭에서 다른 플레이어에게 현금과 땅을 섞어 거래를 제안할 수 있어요. 상대는 수락, 거절, 조건 수정을 할 수 있고, 수락되면 자산이 동시에 이전됩니다.' },
  { icon: '🏆', title: '승리 조건', text: '다른 모든 플레이어가 파산하면 승리! 라운드 제한이 있는 게임은 마지막 라운드가 끝났을 때 총자산(현금 + 땅 + 건물)이 가장 많은 사람이 이깁니다.' },
];

export default function Rules() {
  const { go } = useApp();
  const [tab, setTab] = useState<'tutorial' | 'rules' | 'board' | 'cards'>('tutorial');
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
            <h3 className="mb-1 font-display text-xl text-gold-300">기본</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>2~4명이 함께 플레이합니다. 순서는 게임 시작 시 무작위로 정해집니다.</li>
              <li>시작 자금 {formatMoney(START_CASH)}원, 출발지를 지나거나 도착하면 월급 {formatMoney(SALARY)}원.</li>
              <li>주사위 2개를 굴려 합만큼 이동. 더블이면 한 번 더 (3연속 더블은 무인도행).</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">부동산</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>주인 없는 도시·특수지역에 도착하면 가격을 내고 살 수 있습니다.</li>
              <li>내 도시에 다시 도착하면 별장(최대 2채), 빌딩 1채, 호텔 1채를 원하는 만큼 함께 지을 수 있습니다.</li>
              <li>제주도·부산·서울과 콩코드 여객기·퀸 엘리자베스호·컬럼비아호는 건물을 지을 수 없고 고정 통행료를 받습니다.</li>
              <li>통행료 = 대지료 + 별장 통행료 × 채수 + 빌딩 통행료 + 호텔 통행료.</li>
              <li>은행에 매각하면 투자 금액의 절반을 돌려받습니다(건물 하나씩 또는 땅 전체).</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">특수 칸</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>무인도: {ISLAND_TURNS}턴 동안 갇힘. 매 턴 주사위를 굴려 더블이면 탈출(추가 굴림 없음). 무인도 탈출권으로 즉시 탈출 가능.</li>
              <li>우주여행: 도착한 다음 차례에 원하는 칸으로 이동. 비용 {formatMoney(SPACE_FEE)}원은 컬럼비아호 주인에게(주인이 없으면 은행에). 원하지 않으면 그냥 주사위를 굴릴 수 있습니다.</li>
              <li>사회복지기금 접수처: {formatMoney(FUND_PAY)}원을 기금에 냄. 수령처: 쌓인 기금 전액을 받음.</li>
              <li>황금열쇠: 카드를 뽑아 효과를 즉시 적용. 우대권·무인도 탈출권은 보관했다가 사용합니다.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">돈이 부족할 때 · 파산</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>내야 할 돈이 현금보다 많으면 건물·땅을 은행에 팔거나 거래로 돈을 마련해 지불합니다.</li>
              <li>모든 자산을 팔아도 부족하면 파산. 남은 현금은 채권자에게 가고 부동산은 은행으로 돌아갑니다.</li>
              <li>다른 플레이어의 황금열쇠(생일 축하 등)로 돈을 내야 할 때 현금이 부족하면 자동으로 매각됩니다.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">거래</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>게임 중 언제든 현금·부동산(건물 포함)을 섞어 제안할 수 있습니다.</li>
              <li>받은 사람은 수락·거절·조건 수정이 가능하고, 보낸 사람은 취소할 수 있습니다.</li>
              <li>수락 순간 서버가 조건을 다시 검증하고, 모든 자산을 동시에 이전합니다.</li>
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-display text-xl text-gold-300">게임 종료</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>최후의 1인이 남으면 승리. 라운드 제한 게임은 마지막 라운드 종료 시 총자산 1위가 승리합니다.</li>
              <li>턴 제한 시간이 지나거나 연결이 끊긴 플레이어는 자동으로 진행됩니다(구매·건설은 하지 않음).</li>
            </ul>
          </section>
          <p className="text-xs text-white/40">※ 이 게임은 1982년 국산 보드게임의 규칙 구조를 참고해 독자적인 그래픽·음향으로 만든 팬 게임입니다. 금액 수치는 게임 밸런스에 맞게 조정되었습니다.</p>
        </div>
      )}

      {tab === 'board' && (
        <div className="panel overflow-x-auto p-4">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-white/50">
              <tr className="border-b border-white/10 text-left">
                <th className="p-2">도시</th>
                <th className="p-2 text-right">가격</th>
                <th className="p-2 text-right">대지료</th>
                <th className="p-2 text-right">별장(건설/통행)</th>
                <th className="p-2 text-right">빌딩</th>
                <th className="p-2 text-right">호텔</th>
                <th className="p-2 text-right">최대 통행료</th>
              </tr>
            </thead>
            <tbody>
              {cities.map((t) => (
                <tr key={t.index} className="border-b border-white/5">
                  <td className="p-2 font-bold">
                    <span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: GROUP_COLORS[t.group!] }} />
                    {t.name} <span className="text-xs text-white/40">{t.region}</span>
                  </td>
                  <td className="p-2 text-right">{formatMoney(t.price!)}</td>
                  <td className="p-2 text-right">{formatMoney(t.landToll!)}</td>
                  <td className="p-2 text-right">
                    {formatMoney(t.villaCost!)} / {formatMoney(t.villaToll!)}
                  </td>
                  <td className="p-2 text-right">
                    {formatMoney(t.buildingCost!)} / {formatMoney(t.buildingToll!)}
                  </td>
                  <td className="p-2 text-right">
                    {formatMoney(t.hotelCost!)} / {formatMoney(t.hotelToll!)}
                  </td>
                  <td className="p-2 text-right text-gold-300">{formatMoney(t.landToll! + 2 * t.villaToll! + t.buildingToll! + t.hotelToll!)}</td>
                </tr>
              ))}
              {specials.map((t) => (
                <tr key={t.index} className="border-b border-white/5">
                  <td className="p-2 font-bold">⭐ {t.name}</td>
                  <td className="p-2 text-right">{formatMoney(t.price!)}</td>
                  <td className="p-2 text-right" colSpan={4}>
                    고정 통행료 (건물 없음)
                  </td>
                  <td className="p-2 text-right text-gold-300">{formatMoney(t.toll!)}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
