import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { emit, getSocket, uid, api } from '../api';
import { useApp } from '../store';
import { Modal, Spinner, useToast } from '../components/ui';
import { PieceView } from '../components/Piece';
import { SettingsForm } from '../pages/Settings';
import { sound } from '../sound';
import { Board, type PieceAnim, type TileFx } from './Board';
import { DicePair } from './Dice';
import { ItemHand, ItemModal } from './Items';
import { Ambience, Burst, skyName } from './Ambience';
import { TIER_NAME, lowerTier, measureFps, resolveGfx, saveAutoTier } from '../graphics';
import { computeAwards } from '@shared/awards';
import { EMOTES } from '@shared/board';
import { ITEMS } from '@shared/items';
import { petById } from '@shared/shop';
import { BuildModal, GoldenCard, PlayerCard, PlayerDetail, SideTabs, TileInfo, TradeModal, type MoneyFloat } from './GameUI';
import { LOAN_MAX, SPACE_INDEX, TILES, formatMoney, ESCAPE_CARD_SELL, WAIVER_CARD_SELL } from '@shared/board';
import { canBuildNow, isLateGame, liquidationValue, ownedTiles, priceFor, propertyValue, skillOf, totalAssets } from '@shared/engine';
import type { ChatEntry, GameAction, GameEvent, GameState, Trade, TradeTerms } from '@shared/types';

type Msg = { state: GameState; events: GameEvent[] };

interface Banner {
  id: number;
  text: string;
  sub?: string;
  tone: 'gold' | 'red' | 'blue' | 'green' | 'purple';
  big?: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    c.width = innerWidth;
    c.height = innerHeight;
    const colors = ['#fde047', '#f472b6', '#60a5fa', '#34d399', '#f97316', '#a78bfa'];
    const parts = Array.from({ length: 220 }, () => ({
      x: Math.random() * c.width,
      y: -20 - Math.random() * c.height,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      s: 6 + Math.random() * 8,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y > c.height + 20) {
          p.y = -20;
          p.x = Math.random() * c.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[80]" />;
}

function CoinBurst({ n = 14 }: { n?: number }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <motion.div
            key={i}
            className="absolute h-4 w-4 rounded-full border-2 border-amber-700 bg-gradient-to-br from-yellow-200 to-amber-500 text-[8px] font-black text-amber-800"
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(a) * 90, y: Math.sin(a) * 90 - 30, scale: 1, opacity: 0, rotate: 360 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

export default function GamePage({ gameId }: { gameId: string }) {
  const { me, go, refreshMe } = useApp();
  const toast = useToast();
  const [view, setView] = useState<GameState | null>(null);
  const [error, setError] = useState('');
  const [meId, setMeId] = useState<string>('');
  const [anim, setAnim] = useState<Record<string, PieceAnim>>({});
  const [cash, setCash] = useState<Record<string, number>>({});
  const [props, setProps] = useState<GameState['props']>({});
  const [dice, setDice] = useState<{ v: [number, number]; rolling: boolean; by?: string } | null>(null);
  const [busy, setBusy] = useState(false); // 애니메이션 재생 중
  const [sending, setSending] = useState(false);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [floats, setFloats] = useState<MoneyFloat[]>([]);
  const [fx, setFx] = useState<TileFx[]>([]);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [burst, setBurst] = useState<{ kind: 'coins' | 'firework'; id: number } | null>(null);
  const endBurst = useCallback(() => setBurst(null), []);
  const [emotes, setEmotes] = useState<Record<string, { emoji: string; id: number }>>({});
  const [emoteCd, setEmoteCd] = useState(false);
  const finalShown = useRef(false);
  // 카메라: 움직이는 말·결정적 순간 쪽으로 살짝 다가감
  const [focus, setFocus] = useState<{ tile: number; zoom: number } | null>(null);
  const focusTimer = useRef<number | undefined>(undefined);
  const camera = useCallback((tile: number, zoom: number, holdMs: number) => {
    window.clearTimeout(focusTimer.current);
    setFocus({ tile, zoom });
    focusTimer.current = window.setTimeout(() => setFocus(null), holdMs);
  }, []);
  const [card, setCard] = useState<number | null>(null);
  const [bankruptFx, setBankruptFx] = useState<string | null>(null);
  const [coins, setCoins] = useState(0);
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [tileInfo, setTileInfo] = useState<number | null>(null);
  const [playerInfo, setPlayerInfo] = useState<string | null>(null);
  const [trade, setTrade] = useState<{ to: string; terms?: TradeTerms; counterOf?: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [spacePick, setSpacePick] = useState<number | null>(null);
  // 그래픽 설정 (자동이면 렉 감지 시 한 단계씩 낮춤)
  const [gfxRev, setGfxRev] = useState(0);
  const gfx = useMemo(() => resolveGfx(me?.settings), [me?.settings, gfxRev]);
  useEffect(() => {
    const on = () => {
      setGfxRev((x) => x + 1);
      setTilt(resolveGfx(null).flags.tilt ? 24 : 0);
    };
    window.addEventListener('wm-gfx', on);
    return () => window.removeEventListener('wm-gfx', on);
  }, []);
  const G = gfx.flags;
  const [tilt, setTilt] = useState(() => {
    const v = localStorage.getItem('wm_tilt');
    if (v === '0') return 0;
    if (v === '24') return 24;
    return resolveGfx(me?.settings).flags.tilt ? 24 : 0;
  });
  const [lastLanded, setLastLanded] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [showBuild, setShowBuild] = useState(false);
  const [skillPop, setSkillPop] = useState<{ id: number; name: string; text: string; player: string; piece?: any; color: string } | null>(null);
  useEffect(() => {
    if (!skillPop) return;
    const t = setTimeout(() => setSkillPop(null), 1700);
    return () => clearTimeout(t);
  }, [skillPop])
  const [itemOpen, setItemOpen] = useState<number | null>(null);
  const [itemPop, setItemPop] = useState<{ id: number; emoji: string; name: string; text: string; color: string; tone: string } | null>(null);
  useEffect(() => {
    if (!itemPop) return;
    const t = setTimeout(() => setItemPop(null), 1500);
    return () => clearTimeout(t);
  }, [itemPop]);
  const [showLoan, setShowLoan] = useState(false);
  const [loanAmt, setLoanAmt] = useState(50);
  // 입력칸 글자 (만원 단위). 칸을 비우거나 고치는 중에도 값이 튀지 않게 문자열로 둔다
  const [loanText, setLoanText] = useState('');

  const serverRef = useRef<GameState | null>(null);
  const queue = useRef<Msg[]>([]);
  const running = useRef(false);
  const idc = useRef(1);
  const speed = me?.settings.animSpeed ?? 1;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const meIdRef = useRef('');
  meIdRef.current = meId;

  const wait = (ms: number) => sleep(ms / speedRef.current);
  const banner = useCallback((b: Omit<Banner, 'id'>, ms = 1100) => {
    const id = idc.current++;
    setBanners((l) => [...l, { ...b, id }]);
    setTimeout(() => setBanners((l) => l.filter((x) => x.id !== id)), ms / speedRef.current);
  }, []);
  const addFloat = (pid: string, delta: number, label: string) => {
    const id = idc.current++;
    setFloats((l) => [...l.slice(-8), { id, pid, delta, label }]);
    setTimeout(() => setFloats((l) => l.filter((x) => x.id !== id)), 1600);
  };
  const addFx = (f: Omit<TileFx, 'id'>, ms = 1200) => {
    const id = idc.current++;
    setFx((l) => [...l, { ...f, id }]);
    setTimeout(() => setFx((l) => l.filter((x) => x.id !== id)), ms);
  };

  /** 서버 상태로 화면 즉시 동기화 */
  const syncTo = useCallback((st: GameState) => {
    setView(st);
    setProps(st.props);
    setChat(st.chat);
    setCash(Object.fromEntries(st.players.map((p) => [p.id, p.cash])));
    setAnim((a) => Object.fromEntries(st.players.map((p) => [p.id, { pos: p.pos, step: a[p.id]?.step ?? 0, mode: 'none' as const }])));
  }, []);

  const nameOf = (st: GameState, pid: string | null | undefined) => st.players.find((p) => p.id === pid)?.name ?? '';

  // ------------------------------------------------------------
  // 이벤트 재생
  // ------------------------------------------------------------
  const playEvent = useCallback(
    async (e: GameEvent, st: GameState) => {
      const mine = (pid: string) => pid === meIdRef.current;
      switch (e.type) {
        case 'turn': {
          const p = st.players.find((x) => x.id === e.player);
          if (st.settings.maxRounds > 0 && e.round === st.settings.maxRounds && !finalShown.current) {
            finalShown.current = true;
            sound.play('alert');
            setFlash('rgba(220,38,38,.25)');
            setTimeout(() => setFlash(null), 500);
            banner({ text: '🔥 마지막 라운드!', sub: '지금 1등이 최종 우승!', tone: 'red', big: true }, 1800);
            await wait(1400);
          }
          sound.play('turn');
          banner({ text: mine(e.player) ? '내 차례!' : `${p?.name}님의 차례`, sub: `${e.round}라운드`, tone: mine(e.player) ? 'gold' : 'blue', big: mine(e.player) }, 1000);
          if (mine(e.player) && document.hidden) {
            sound.play('alert');
            try {
              navigator.vibrate?.([120, 60, 120]);
            } catch {}
          }
          setDice(null);
          await wait(650);
          break;
        }
        case 'dice':
          setDice({ v: e.dice, rolling: true, by: e.player });
          sound.play('roll');
          await wait(850);
          setDice({ v: e.dice, rolling: false, by: e.player });
          sound.play('land');
          if (e.double) banner({ text: '더블!', sub: `${e.dice[0]} + ${e.dice[1]}`, tone: 'purple' }, 900);
          await wait(450);
          break;
        case 'move': {
          if (e.mode === 'walk' || e.mode === 'back') {
            for (const pos of e.path) {
              camera(pos, 1.06, 900);
              setAnim((a) => ({ ...a, [e.player]: { pos, step: (a[e.player]?.step ?? 0) + 1, mode: e.mode } }));
              sound.play('step');
              await wait(185);
            }
          } else {
            const target = e.path[e.path.length - 1];
            if (e.mode === 'fly') sound.play('rocket');
            setAnim((a) => ({ ...a, [e.player]: { pos: target, step: (a[e.player]?.step ?? 0) + 1, mode: e.mode } }));
            await wait(e.mode === 'fly' ? 950 : 500);
          }
          const last = e.path[e.path.length - 1];
          setLastLanded(last);
          addFx({ tile: last, kind: 'land', color: st.players.find((p) => p.id === e.player)?.color }, 700);
          await wait(120);
          break;
        }
        case 'salary':
          setCash((c) => ({ ...c, [e.player]: (c[e.player] ?? 0) + e.amount }));
          addFloat(e.player, e.amount, '월급');
          sound.play('coin');
          if (mine(e.player)) setCoins((x) => x + 1);
          await wait(350);
          break;
        case 'money':
          setCash((c) => ({ ...c, [e.player]: (c[e.player] ?? 0) + e.delta }));
          addFloat(e.player, e.delta, e.reason);
          if (e.delta > 0) {
            sound.play('coin');
            if (mine(e.player) && e.delta >= 10) setCoins((x) => x + 1);
          } else sound.play(e.big ? 'bigpay' : 'pay');
          await wait(220);
          break;
        case 'buy': {
          const p = st.players.find((x) => x.id === e.player);
          setProps(st.props);
          addFx({ tile: e.tile, kind: 'buy', color: p?.color }, 1400);
          sound.play('buy');
          banner({ text: `${TILES[e.tile].name} 구매!`, sub: `${p?.name} · ${formatMoney(e.price)}`, tone: 'green' }, 1100);
          await wait(800);
          break;
        }
        case 'build': {
          const p = st.players.find((x) => x.id === e.player);
          setProps(st.props);
          addFx({ tile: e.tile, kind: 'build', color: p?.color }, 1200);
          sound.play('build');
          const label = { villa: '별장', building: '빌딩', hotel: '호텔' }[e.kind];
          if (e.kind === 'hotel') {
            camera(e.tile, 1.22, 1600);
            sound.play('firework');
            setBurst({ kind: 'firework', id: idc.current++ });
            banner({ text: '🏨 호텔 완공!', sub: `${TILES[e.tile].name} · ${nameOf(st, e.player)}`, tone: 'gold', big: true }, 1500);
            await wait(1300);
            break;
          }
          banner({ text: `${label} 건설!`, sub: `${TILES[e.tile].name} · ${nameOf(st, e.player)}`, tone: 'gold' }, 1000);
          await wait(900);
          break;
        }
        case 'toll': {
          addFx({ tile: e.tile, kind: 'toll', color: '#f43f5e' }, 1200);
          if (e.amount >= 2000) {
            camera(e.tile, 1.22, 1900);
            // 잭팟 통행료: 화면이 어두워지고 동전이 쏟아진다
            sound.play('jackpot');
            setShake((s) => s + 2);
            setFlash('rgba(0,0,0,.45)');
            setTimeout(() => setFlash(null), 900);
            setBurst({ kind: 'coins', id: idc.current++ });
            banner({ text: `💰 잭팟! ${formatMoney(e.amount)}`, sub: `${nameOf(st, e.from)} → ${nameOf(st, e.to)}`, tone: 'gold', big: true }, 2000);
            await wait(1700);
          } else if (e.big) {
            setShake((s) => s + 1);
            setFlash('rgba(244,63,94,.35)');
            setTimeout(() => setFlash(null), 450);
            banner({ text: `통행료 ${formatMoney(e.amount)}!`, sub: `${nameOf(st, e.from)} → ${nameOf(st, e.to)}`, tone: 'red', big: true }, 1500);
            await wait(1100);
          } else {
            banner({ text: `통행료 ${formatMoney(e.amount)}`, sub: `${nameOf(st, e.from)} → ${nameOf(st, e.to)}`, tone: 'red' }, 900);
            await wait(500);
          }
          break;
        }
        case 'card':
          sound.play('card');
          setCard(e.card);
          await wait(2000);
          setCard(null);
          await wait(200);
          break;
        case 'island':
          if (e.escaped) {
            sound.play('start');
            banner({ text: '무인도 탈출!', tone: 'green' }, 1000);
          } else {
            sound.play('island');
            banner({ text: '무인도에 갇혔다!', sub: '3턴 동안 쉬거나 더블로 탈출', tone: 'blue', big: true }, 1400);
          }
          await wait(700);
          break;
        case 'space':
          banner({ text: '🚀 우주여행!', sub: `${TILES[e.target].name}(으)로`, tone: 'purple' }, 1100);
          await wait(300);
          break;
        case 'fund':
          if (e.receive) {
            sound.play('buy');
            setCoins((x) => x + 1);
            banner({ text: '사회복지기금 수령!', sub: formatMoney(e.amount), tone: 'gold', big: true }, 1400);
          } else banner({ text: '사회복지기금 납부', sub: formatMoney(e.amount), tone: 'purple' }, 900);
          await wait(400);
          break;
        case 'sell':
          setProps(st.props);
          addFx({ tile: e.tile, kind: 'sell', color: '#94a3b8' }, 1000);
          await wait(300);
          break;
        case 'skill': {
          const who = st.players.find((p) => p.id === e.player);
          sound.play('card');
          setSkillPop({ id: idc.current++, name: e.name, text: e.text, player: who?.name ?? '', piece: who?.piece, color: who?.color ?? '#fff' });
          await wait(e.delta ? 650 : 750);
          break;
        }
        case 'item': {
          const def = ITEMS[e.item];
          const who = nameOf(st, e.player);
          const tgt = e.target ? nameOf(st, e.target) : '';
          const map: Record<string, [string, string]> = {
            gain: [`${who} 아이템 획득`, e.text],
            use: [`${who} 아이템 사용`, tgt ? `→ ${tgt}` : e.text],
            lost: [`${who} 가방이 꽉 참`, '카드를 놓쳤어요'],
            blocked: [`${who}`, e.text],
            stolen: [`${who} 아이템 강탈`, `${tgt}님에게서`],
          };
          const [title, sub] = map[e.action];
          sound.play(e.action === 'use' ? 'card' : e.action === 'lost' ? 'pay' : 'coin');
          setItemPop({ id: idc.current++, emoji: def.emoji, name: def.name, text: `${title} · ${sub}`, color: def.color, tone: e.action });
          await wait(e.action === 'gain' || e.action === 'lost' ? 650 : 950);
          break;
        }
        case 'pet': {
          const pd = petById(e.pet);
          if (pd) setItemPop({ id: idc.current++, emoji: pd.emoji, name: `${nameOf(st, e.player)}의 ${pd.name}`, text: e.text, color: '#059669', tone: 'pet' });
          if (!e.delta) sound.play('coin');
          await wait(600);
          break;
        }
        case 'freeze':
          sound.play('island');
          banner({ text: e.skipped ? '❄️ 얼어서 쉬어요' : '❄️ 얼음!', sub: nameOf(st, e.player), tone: 'blue' }, 1100);
          await wait(e.skipped ? 900 : 600);
          break;
        case 'deed':
          setProps(st.props);
          sound.play('trade');
          addFx({ tile: e.tile, kind: 'buy', color: st.players.find((p) => p.id === e.to)?.color }, 1300);
          banner({ text: '📜 증서 인계', sub: `${TILES[e.tile].name}: ${nameOf(st, e.from)} → ${nameOf(st, e.to)}`, tone: 'purple' }, 1300);
          await wait(800);
          break;
        case 'loan':
          if (e.status === 'requested') {
            sound.play('turn');
            if (e.player !== meIdRef.current) toast({ kind: 'info', text: `💳 ${nameOf(st, e.player)}님이 ${formatMoney(e.amount)}원 대출 동의를 요청했어요.` });
          } else if (e.status === 'approved') {
            sound.play('coin');
            banner({ text: '💳 대출 승인', sub: `${nameOf(st, e.player)} +${formatMoney(e.amount)}`, tone: 'green' }, 1100);
            await wait(500);
          } else if (e.status === 'rejected') {
            banner({ text: '대출 거절', sub: nameOf(st, e.player), tone: 'red' }, 1000);
            await wait(400);
          } else if (e.status === 'forced') {
            banner({ text: '⏰ 대출 상환 기한!', sub: `${nameOf(st, e.player)} · ${formatMoney(e.amount)}`, tone: 'red' }, 1300);
            await wait(600);
          }
          break;
        case 'waiver':
          sound.play('card');
          banner({ text: '🎟️ 우대권 사용!', sub: '통행료 면제', tone: 'green' }, 1100);
          await wait(600);
          break;
        case 'trade': {
          const tr = e.trade;
          if (tr.status === 'accepted') {
            setProps(st.props);
            sound.play('trade');
            banner({ text: '🤝 거래 성립!', sub: `${nameOf(st, tr.from)} ⇄ ${nameOf(st, tr.to)}`, tone: 'green' }, 1300);
            await wait(700);
          } else if (tr.status === 'pending' && tr.to === meIdRef.current) {
            sound.play('turn');
            toast({ kind: 'info', text: `🤝 ${nameOf(st, tr.from)}님이 거래를 제안했어요. 거래 탭을 확인하세요!` });
          } else if (tr.status === 'rejected' && tr.from === meIdRef.current) {
            toast({ kind: 'error', text: `${nameOf(st, tr.to)}님이 거래를 거절했어요.` });
          } else if (tr.status === 'invalid' && (tr.from === meIdRef.current || tr.to === meIdRef.current)) {
            toast({ kind: 'error', text: '조건이 바뀌어 거래가 무효 처리되었어요.' });
          }
          break;
        }
        case 'bankrupt':
          sound.play('bankrupt');
          setShake((s) => s + 1);
          setBankruptFx(nameOf(st, e.player));
          await wait(2300);
          setBankruptFx(null);
          break;
        case 'gameover':
          await wait(300);
          setShowResult(true);
          sound.play(e.winner === meIdRef.current ? 'win' : 'lose');
          refreshMe().catch(() => {});
          if (!me?.tutorialDone) api('/api/me', { method: 'PATCH', body: { tutorialDone: true } }).catch(() => {});
          break;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [banner, toast, refreshMe],
  );

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      while (queue.current.length) {
        const m = queue.current.shift()!;
        // 밀린 메시지가 많으면 애니메이션 생략
        const skip = queue.current.length > 4;
        if (!skip) for (const e of m.events) await playEvent(e, m.state);
        syncTo(m.state);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [playEvent, syncTo]);

  // ------------------------------------------------------------
  // 소켓 연결
  // ------------------------------------------------------------
  useEffect(() => {
    const s = getSocket();
    let firstLoad = true;
    const join = () =>
      emit<{ playerId: string }>('game:join', { gameId })
        .then((r) => setMeId(r.playerId))
        .catch((e) => setError(e.message));
    const onState = (d: { state: GameState; you: string }) => {
      if (d.state.id !== gameId) return;
      serverRef.current = d.state;
      queue.current = [];
      syncTo(d.state);
      setMeId(d.you);
      if (d.state.status === 'finished') setShowResult(true);
      if (firstLoad) {
        firstLoad = false;
        const key = `wm_intro_${gameId}`;
        if (d.state.status === 'playing' && d.state.turnCounter === 1 && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          sound.play('start');
          banner({ text: '게임 시작!', sub: d.state.players.map((p) => p.name).join(' · '), tone: 'gold', big: true }, 2200);
        }
      }
    };
    const onUpdate = (d: Msg) => {
      if (d.state.id !== gameId) return;
      serverRef.current = d.state;
      queue.current.push(d);
      pump();
    };
    const onPresence = (d: { gameId: string; player: string; connected: boolean }) => {
      if (d.gameId !== gameId) return;
      setView((v) => (v ? { ...v, players: v.players.map((p) => (p.id === d.player ? { ...p, connected: d.connected } : p)) } : v));
    };
    const onEmote = (d: { gameId: string; player: string; emoji: string }) => {
      if (d.gameId !== gameId) return;
      const id = Date.now() + Math.random();
      sound.play('emote');
      setEmotes((m) => ({ ...m, [d.player]: { emoji: d.emoji, id } }));
      setTimeout(() => setEmotes((m) => (m[d.player]?.id === id ? Object.fromEntries(Object.entries(m).filter(([k]) => k !== d.player)) : m)), 2200);
    };
    const onChat = (d: { gameId: string; entry: ChatEntry }) => {
      if (d.gameId !== gameId) return;
      setChat((c) => [...c.slice(-99), d.entry]);
      if (d.entry.player !== meIdRef.current) sound.play('hover');
    };
    s.on('game:state', onState);
    s.on('game:update', onUpdate);
    s.on('game:presence', onPresence);
    s.on('game:chat', onChat);
    s.on('game:emote', onEmote);
    s.on('connect', join);
    join();
    return () => {
      s.off('game:state', onState);
      s.off('game:update', onUpdate);
      s.off('game:presence', onPresence);
      s.off('game:chat', onChat);
      s.off('game:emote', onEmote);
      s.off('connect', join);
      emit('game:leave', { gameId }).catch(() => {});
    };
  }, [gameId, pump, syncTo, banner]);

  // ------------------------------------------------------------
  // 행동 전송
  // ------------------------------------------------------------
  const act = useCallback(
    async (action: GameAction, opts: { silent?: boolean } = {}) => {
      if (sending) return false;
      setSending(true);
      try {
        await emit('game:action', { gameId, action, v: serverRef.current?.version, cid: uid() });
        return true;
      } catch (e: any) {
        if (!opts.silent) toast({ kind: 'error', text: e.message });
        // 최신 상태 다시 받기
        emit<{ state: GameState }>('game:sync', { gameId })
          .then((r) => {
            if (!running.current && r.state.version !== serverRef.current?.version) {
              serverRef.current = r.state;
              syncTo(r.state);
            }
          })
          .catch(() => {});
        return false;
      } finally {
        setSending(false);
      }
    },
    [gameId, sending, toast, syncTo],
  );

  // 스페이스바로 주사위
  const st = view;
  const meP = st?.players.find((p) => p.id === meId);
  const current = st ? st.players[st.current] : undefined;
  const myTurn = !!st && !!meP && current?.id === meId && st.status === 'playing';
  const canAct = myTurn && !busy && !sending;

  // 분위기: 라운드가 지날수록 아침 → 낮 → 노을 → 밤
  const maxR = st?.settings.maxRounds ?? 0;
  const round = st?.round ?? 1;
  const progress = maxR > 1 ? Math.min(1, (round - 1) / (maxR - 1)) : ((round - 1) % 12) / 11;
  // 막판(마지막 3라운드)이나 내가 빚에 몰렸을 때 긴장감 있는 음악
  const tension = !!st && st.status === 'playing' && ((maxR > 0 && round >= maxR - 2) || (myTurn && st.phase === 'debt'));
  useEffect(() => {
    if (!st) return;
    sound.startBgm(tension ? 'tension' : 'game');
  }, [tension, !!st]);

  // 다른 탭을 보고 있을 때 내 차례면 탭 제목이 깜빡임
  useEffect(() => {
    if (!myTurn) return;
    const base = document.title;
    let on = false;
    const t = window.setInterval(() => {
      if (!document.hidden) {
        document.title = base;
        return;
      }
      on = !on;
      document.title = on ? '🎲 내 차례예요!' : base;
    }, 900);
    return () => {
      window.clearInterval(t);
      document.title = base;
    };
  }, [myTurn]);

  // 렉 감지: 게임 화면에서 프레임을 재 보고, 자동 모드면 그래픽을 한 단계 낮춤
  const lagChecks = useRef(0);
  const gameOn = !!st && st.status === 'playing';
  useEffect(() => {
    if (!gameOn) return;
    let stop = false;
    const run = async () => {
      while (!stop && lagChecks.current < 3) {
        await new Promise((r) => setTimeout(r, lagChecks.current === 0 ? 5000 : 12000));
        if (stop) return;
        const fps = await measureFps(3000);
        if (stop || fps == null) continue;
        lagChecks.current++;
        if (fps >= 38) continue;
        if (gfx.preset === 'auto') {
          const next = lowerTier(gfx.tier);
          if (!next) return;
          saveAutoTier(next);
          setGfxRev((x) => x + 1);
          toast({ kind: 'info', text: `🖥️ 화면이 버벅여서 그래픽을 '${TIER_NAME[next]}'(으)로 낮췄어요. 설정 → 그래픽에서 바꿀 수 있어요.` });
        } else {
          if (gfx.tier !== 'low') toast({ kind: 'info', text: '🖥️ 화면이 버벅이면 설정 → 그래픽에서 품질을 낮추거나 "자동"으로 바꿔 보세요.' });
          return;
        }
      }
    };
    run();
    return () => {
      stop = true;
    };
  }, [gameOn, gfx.preset, gfx.tier]);

  const sendEmote = (emoji: string) => {
    if (emoteCd) return;
    setEmoteCd(true);
    setTimeout(() => setEmoteCd(false), 900);
    emit('game:emote', { gameId, emoji }).catch(() => {});
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (canAct && st?.phase === 'roll') {
        e.preventDefault();
        sound.play('click');
        act({ type: 'ROLL' });
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [canAct, st?.phase, act]);

  const displayState = useMemo(() => (st ? { ...st, props } : null), [st, props]);

  if (error)
    return (
      <div className="app-bg grid h-full place-items-center p-6">
        <div className="panel max-w-sm p-6 text-center">
          <div className="mb-3 text-4xl">😥</div>
          <div className="mb-4">{error}</div>
          <button className="btn-primary" onClick={() => go({ name: 'lobby' }, true)}>
            로비로
          </button>
        </div>
      </div>
    );
  if (!st || !displayState || !meP)
    return (
      <div className="app-bg grid h-full place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-10 w-10" />
          <div className="text-white/60">게임 상태를 불러오는 중…</div>
        </div>
      </div>
    );

  const pending = st.pending;
  const winner = st.winnerId ? st.players.find((p) => p.id === st.winnerId) : null;

  // ------------------------------------------------------------
  // 중앙 프롬프트
  // ------------------------------------------------------------
  let prompt: React.ReactNode = null;
  if (st.status === 'finished') {
    prompt = (
      <div className="text-center">
        <div className="font-display text-2xl text-gold-300">게임 종료</div>
        <button className="btn-primary mt-2" onClick={() => setShowResult(true)}>
          결과 보기
        </button>
      </div>
    );
  } else if (!myTurn || busy) {
    prompt = (
      <div className="text-center text-white/80">
        <div className="flex items-center justify-center gap-2">
          <PieceView piece={current!.piece} size={30} />
          <span className="font-display text-lg" style={{ color: current!.color }}>
            {current!.name}
          </span>
        </div>
        <div className="text-xs text-white/50">{busy ? '진행 중…' : current!.isBot ? '🤖 생각하는 중…' : '님의 차례입니다'}</div>
      </div>
    );
  } else if (st.phase === 'roll') {
    const late = isLateGame(displayState);
    const myLoanPending = st.loanRequest?.player === meId;
    prompt = (
      <div className="flex flex-col items-center gap-2">
        {meP.islandTurns > 0 && <div className="rounded-full bg-sky-500/30 px-3 py-1 text-xs font-bold">🏝️ 무인도 {meP.islandTurns}턴 남음 · 더블이면 탈출</div>}
        {meP.freedRoll && <div className="rounded-full bg-emerald-500/30 px-3 py-1 text-xs font-bold">🏝️ 탈출 성공! 다시 굴려 이동하세요</div>}
        {myLoanPending && <div className="rounded-full bg-amber-500/30 px-3 py-1 text-xs font-bold">💳 대출 동의 기다리는 중…</div>}
        <motion.button
          className="btn-primary px-8 py-4 text-xl sm:text-2xl"
          disabled={!canAct || myLoanPending}
          onClick={() => {
            sound.play('click');
            act({ type: 'ROLL' });
          }}
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
        >
          🎲 주사위 굴리기
        </motion.button>
        <div className="flex flex-wrap justify-center gap-1.5">
          {late && ownedTiles(displayState, meId).some((t) => TILES[t].kind === 'city') && (
            <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!canAct} onClick={() => setShowBuild(true)}>
              🏗️ 건설
            </button>
          )}
          {meP.islandTurns > 0 && meP.escapeCards > 0 && (
            <button className="btn-green px-3 py-1.5 text-xs" disabled={!canAct} onClick={() => act({ type: 'USE_ESCAPE' })}>
              📻 무전기로 탈출
            </button>
          )}
          {!meP.loanUsed && !st.loanRequest && (
            <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!canAct} onClick={() => setShowLoan(true)}>
              💳 대출
            </button>
          )}
          {meP.loan && (
            <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!canAct} onClick={() => setShowLoan(true)}>
              💳 상환 ({formatMoney(meP.loan.amount)})
            </button>
          )}
        </div>
        <div className="hidden text-[11px] text-white/40 sm:block">
          {late ? '굴리기 전에 건물을 지을 수 있어요 · 스페이스바로 굴리기' : '전반전: 땅만 살 수 있어요 · 스페이스바로 굴리기'}
        </div>
      </div>
    );
  } else if (st.phase === 'buy' && pending?.kind === 'buy') {
    const t = TILES[pending.tile];
    prompt = (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto max-w-[300px] rounded-2xl border border-white/15 bg-ink-900/95 p-3 text-center shadow-panel">
        <div className="text-xs text-white/50">{t.region}</div>
        <div className="font-display text-2xl text-gold-300">{t.name}</div>
        <div className="my-1 text-sm">
          가격 {priceFor(displayState, meP, pending.tile) < t.price! ? (
            <>
              <s className="text-white/40">{formatMoney(t.price!)}</s> <b className="text-fuchsia-300">{formatMoney(priceFor(displayState, meP, pending.tile))}</b>
            </>
          ) : (
            <b>{formatMoney(t.price!)}</b>
          )}{' '}
          · {t.kind === 'city' ? '대지료' : '통행료'} <b>{formatMoney(t.kind === 'city' ? t.landToll! : t.toll!)}</b>
        </div>
        {t.kind === 'city' && <div className="text-xs text-white/50">호텔을 지으면 통행료 {formatMoney(t.hotelToll!)}</div>}
        <div className="mb-2 text-xs text-white/50">구매 후 잔액 {formatMoney(meP.cash - priceFor(displayState, meP, pending.tile))}</div>
        {!me?.tutorialDone && <div className="mb-2 text-[11px] text-sky-200">💡 후반전부터는 주사위를 굴리기 전에 내 땅 어디든 건물을 지을 수 있어요!</div>}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={!canAct} onClick={() => act({ type: 'BUY' })}>
            🏠 구매
          </button>
          <button className="btn-ghost" disabled={!canAct} onClick={() => act({ type: 'PASS' })}>
            패스
          </button>
        </div>
      </motion.div>
    );
  } else if (st.phase === 'waiver' && pending?.kind === 'waiver') {
    prompt = (
      <div className="mx-auto max-w-[300px] rounded-2xl border border-white/15 bg-ink-900/95 p-3 text-center shadow-panel">
        <div className="font-display text-xl text-gold-300">{TILES[pending.tile].name}</div>
        <div className="my-1 text-sm">
          {nameOf(st, pending.to)}님의 땅! 통행료 <b className="text-rose-300">{formatMoney(pending.amount)}</b>
        </div>
        <div className="mb-2 text-xs text-white/50">우대권 {meP.waiverCards}장 보유</div>
        <div className="flex gap-2">
          <button className="btn-green flex-1" disabled={!canAct} onClick={() => act({ type: 'USE_WAIVER' })}>
            🎟️ 우대권 사용
          </button>
          <button className="btn-ghost" disabled={!canAct} onClick={() => act({ type: 'PASS' })}>
            그냥 낸다
          </button>
        </div>
      </div>
    );
  } else if (st.phase === 'space') {
    prompt = (
      <div className="mx-auto max-w-[320px] rounded-2xl border border-indigo-300/40 bg-indigo-950/95 p-3 text-center shadow-panel">
        <div className="font-display text-xl text-indigo-200">🚀 우주여행</div>
        <div className="my-1 text-sm">보드에서 가고 싶은 칸을 누르세요. (탑승료는 이미 냈어요)</div>
        {spacePick != null && <div className="mb-2 rounded-lg bg-white/10 py-1 font-bold">목적지: {TILES[spacePick].name}</div>}
        <div className="flex gap-2">
          <button
            className="btn-primary flex-1"
            disabled={!canAct || spacePick == null || st.loanRequest?.player === meId}
            onClick={async () => {
              if (await act({ type: 'SPACE_TRAVEL', target: spacePick! })) setSpacePick(null);
            }}
          >
            출발!
          </button>
          <button
            className="btn-ghost text-sm"
            disabled={!canAct || st.loanRequest?.player === meId}
            onClick={() => {
              setSpacePick(null);
              act({ type: 'ROLL' });
            }}
          >
            그냥 주사위
          </button>
        </div>
      </div>
    );
  } else if (st.phase === 'debt' && pending?.kind === 'debt') {
    const need = pending.amount - meP.cash;
    const liq = liquidationValue(displayState, meId);
    const creditor = st.players.find((p) => p.id === pending.to);
    const deeds = creditor ? ownedTiles(displayState, meId).filter((t) => propertyValue(t, props[String(t)]) >= pending.amount) : [];
    prompt = (
      <div className="mx-auto max-w-[340px] rounded-2xl border border-rose-400/50 bg-rose-950/95 p-3 text-center shadow-panel">
        <div className="font-display text-xl text-rose-200">💸 돈이 부족해요!</div>
        <div className="my-1 text-sm">
          {pending.reason}: <b>{formatMoney(pending.amount)}</b>
        </div>
        <div className="text-xs text-white/70">
          현금 {formatMoney(meP.cash)} · {need > 0 ? `${formatMoney(need)} 부족` : '지불 가능!'} · 팔 수 있는 자산 {formatMoney(liq)}
        </div>
        <div className="my-2 text-[11px] text-white/50">보드의 내 땅을 눌러 건물·증서를 은행에 팔거나(산 값), 거래·대출로 돈을 마련하세요.</div>
        {(meP.waiverCards > 0 || meP.escapeCards > 0) && (
          <div className="mb-2 flex justify-center gap-1.5">
            {meP.waiverCards > 0 && (
              <button className="btn-ghost px-2 py-1 text-xs" disabled={!canAct} onClick={() => act({ type: 'SELL_CARD', card: 'waiver' })}>
                🎟️ 우대권 팔기 +{formatMoney(WAIVER_CARD_SELL)}
              </button>
            )}
            {meP.escapeCards > 0 && (
              <button className="btn-ghost px-2 py-1 text-xs" disabled={!canAct} onClick={() => act({ type: 'SELL_CARD', card: 'escape' })}>
                📻 무전기 팔기 +{formatMoney(ESCAPE_CARD_SELL)}
              </button>
            )}
          </div>
        )}
        {deeds.length > 0 && (
          <div className="mb-2 rounded-lg bg-black/30 p-2">
            <div className="mb-1 text-[11px] text-white/60">📜 돈 대신 증서 넘기기 ({creditor!.name}님에게, 거스름돈 없음)</div>
            <div className="flex flex-wrap justify-center gap-1">
              {deeds.map((t) => (
                <button
                  key={t}
                  className="btn-ghost px-2 py-1 text-xs"
                  disabled={!canAct}
                  onClick={() => {
                    if (confirm(`${TILES[t].name} 증서(가치 ${formatMoney(propertyValue(t, props[String(t)]))})를 넘기고 빚을 정리할까요?`)) act({ type: 'GIVE_DEED', tile: t });
                  }}
                >
                  {TILES[t].name}
                </button>
              ))}
            </div>
          </div>
        )}
        {need > 0 && meP.cash + liq >= pending.amount && (
          <button
            className="btn-primary mb-2 w-full"
            disabled={!canAct || st.loanRequest?.player === meId}
            onClick={() => {
              if (confirm(`부족한 ${formatMoney(need)}원을 마련하려고 통행료가 낮은 곳의 건물부터 은행에 팔고(산 값), 모자라면 땅도 팔아요. 진행할까요?`)) act({ type: 'PAY_DEBT', auto: true });
            }}
          >
            🏦 자동으로 팔아서 내기
          </button>
        )}
        <div className="flex gap-2">
          <button className="btn-green flex-1" disabled={!canAct || need > 0} onClick={() => act({ type: 'PAY_DEBT' })}>
            지불하기
          </button>
          {!meP.loanUsed && !st.loanRequest && meP.loanDeniedTurn !== st.turnCounter && (
            <button className="btn-blue px-3" disabled={!canAct} onClick={() => setShowLoan(true)}>
              💳 대출
            </button>
          )}
          <button
            className="btn-red"
            disabled={!canAct || st.loanRequest?.player === meId}
            onClick={() => {
              const can = meP.cash + liq >= pending.amount;
              if (confirm(can ? '자산을 팔면 갚을 수 있는데도 파산할까요? 가진 자산을 모두 팔아 빚을 진 상대에게 넘기고 게임에서 탈락합니다.' : '정말 파산을 선언할까요? 게임에서 탈락합니다.')) act({ type: 'BANKRUPT' });
            }}
          >
            파산
          </button>
        </div>
        {st.loanRequest?.player === meId && <div className="mt-2 text-xs text-amber-200">💳 대출 동의를 기다리는 중…</div>}
      </div>
    );
  }

  const center = (
    <div className="flex flex-col items-center gap-2 sm:gap-3">
      <div className="pointer-events-none select-none text-center">
        <div className="font-display text-[clamp(18px,4.2vw,40px)] leading-none tracking-wider text-gold-300 title-3d">월드마블</div>
        <div className="mt-1 text-[10px] text-white/50 sm:text-xs">
          {st.settings.special && <b className="text-fuchsia-300">✨스페셜 · </b>}
          {st.settings.halves && <b className={isLateGame(displayState) ? 'text-rose-300' : 'text-sky-300'}>{isLateGame(displayState) ? '후반전' : '전반전'} · </b>}
          {st.round}라운드{st.settings.maxRounds ? ` / ${st.settings.maxRounds}` : ''} · 사회복지기금 {formatMoney(st.fund)}
        </div>
      </div>
      <div className="flex min-h-[clamp(40px,8vw,66px)] items-center gap-3">
        {dice && <DicePair values={dice.v} rolling={dice.rolling} size={Math.min(58, Math.max(34, innerWidth / 18))} speed={speed} />}
        {dice && !dice.rolling && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-10 w-10 place-items-center rounded-full bg-gold-500 font-display text-xl text-ink-950 shadow-lg">
            {dice.v[0] + dice.v[1]}
          </motion.div>
        )}
      </div>
      <div className="w-full">{prompt}</div>
    </div>
  );

  const sellable = myTurn && !busy && (st.phase === 'roll' || st.phase === 'debt' || st.phase === 'space');
  const onTile = (i: number) => {
    sound.play('click');
    if (myTurn && st.phase === 'space' && !busy) {
      if (i === SPACE_INDEX) return;
      setSpacePick(i);
      return;
    }
    setTileInfo(i);
  };

  const others = st.players;
  const cardsLeft = others.slice(0, 2);
  const cardsRight = others.slice(2);

  const tradeSubmit = async (to: string, terms: TradeTerms, counterOf?: string) =>
    counterOf ? act({ type: 'COUNTER_TRADE', tradeId: counterOf, ...terms }) : act({ type: 'PROPOSE_TRADE', to, ...terms });

  const renderCard = (p: GameState['players'][number], compact?: boolean) => (
    <PlayerCard
      key={p.id}
      p={p}
      st={displayState}
      cash={cash[p.id] ?? p.cash}
      isCurrent={p.id === current?.id && st.status === 'playing'}
      isMe={p.id === meId}
      floats={floats.filter((f) => f.pid === p.id)}
      compact={compact}
      onClick={() => setPlayerInfo(p.id)}
    />
  );

  return (
    <div className="app-bg relative isolate min-h-full overflow-x-hidden">
      {G.ambience && <Ambience progress={progress} tension={tension} idle={G.idle} shadows={G.shadows} />}
      {burst && G.particles && <Burst key={burst.id} kind={burst.kind} onDone={endBurst} />}
      {/* 상단 바 */}
      <div className="sticky top-0 z-40 flex items-center gap-2 border-b border-white/10 bg-ink-950/80 px-3 py-2 backdrop-blur">
        <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => (st.status === 'finished' ? go({ name: 'lobby' }) : setLeaveAsk(true))}>
          ← 나가기
        </button>
        <div className="min-w-0 flex-1 truncate text-center text-sm font-bold text-white/70">
          {st.partyName ?? '게임'}
          {st.status === 'playing' && (
            <span className="ml-2 text-xs font-normal text-white/50">
              {{ 아침: '🌅', 낮: '☀️', 노을: '🌇', 밤: '🌙' }[skyName(progress)]} {skyName(progress)}
              {tension && <span className="ml-1 text-rose-300">· 🔥 긴장</span>}
            </span>
          )}
        </div>
        <button
          className="btn-ghost px-2.5 py-1.5 text-sm"
          title="시점 전환"
          onClick={() => {
            const n = tilt ? 0 : 24;
            setTilt(n);
            localStorage.setItem('wm_tilt', String(n));
          }}
        >
          {tilt ? '🧭 2.5D' : '🗺️ 탑뷰'}
        </button>
        <button className="btn-ghost px-2.5 py-1.5 text-sm" onClick={() => setShowSettings(true)}>
          ⚙️
        </button>
      </div>

      {/* 모바일 플레이어 줄 */}
      <div className="scroll-thin flex gap-2 overflow-x-auto px-3 pt-3 lg:hidden">{st.players.map((p) => renderCard(p, true))}</div>

      <div className="mx-auto grid max-w-[1600px] gap-3 p-3 lg:grid-cols-[250px_minmax(0,1fr)_330px]">
        <div className="hidden space-y-3 lg:block">
          {cardsLeft.map((p) => renderCard(p))}
          {cardsRight.map((p) => renderCard(p))}
          {skillOf(displayState, meP) && (
            <div className="panel border-fuchsia-400/30 p-3 text-xs">
              <div className="mb-0.5 font-bold text-fuchsia-200">✨ 내 스킬 · {skillOf(displayState, meP)!.name}</div>
              <div className="text-white/60">{skillOf(displayState, meP)!.desc}</div>
            </div>
          )}
          <div className="panel p-3 text-xs text-white/50">
            <div className="mb-1 font-bold text-white/70">내 보유 카드</div>
            🎟️ 우대권 {meP.waiverCards} · 📻 무전기 {meP.escapeCards}
            {myTurn && (st.phase === 'roll' || st.phase === 'space') && (meP.waiverCards > 0 || meP.escapeCards > 0) && (
              <div className="mt-2 flex flex-wrap gap-1">
                {meP.waiverCards > 0 && (
                  <button className="btn-ghost px-2 py-1 text-[11px]" disabled={!canAct} onClick={() => act({ type: 'SELL_CARD', card: 'waiver' })}>
                    우대권 팔기 +{formatMoney(WAIVER_CARD_SELL)}
                  </button>
                )}
                {meP.escapeCards > 0 && (
                  <button className="btn-ghost px-2 py-1 text-[11px]" disabled={!canAct} onClick={() => act({ type: 'SELL_CARD', card: 'escape' })}>
                    무전기 팔기 +{formatMoney(ESCAPE_CARD_SELL)}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        <div className={`relative ${tilt ? 'pt-2 sm:pt-6' : ''}`}>
          <div className="mx-auto w-full max-w-[min(100%,calc(100vh-170px))]">
            <Board
              props={props}
              players={st.players}
              anim={anim}
              currentId={current?.id ?? ''}
              tilt={tilt}
              onTileClick={onTile}
              selectable={myTurn && st.phase === 'space' && !busy ? (i) => i !== SPACE_INDEX && (spacePick == null || spacePick === i) : undefined}
              fx={fx}
              center={center}
              shake={shake}
              lastLanded={lastLanded}
              emotes={emotes}
              progress={progress}
              fund={displayState.fund}
              lite={!G.boardFx}
              focus={G.boardFx ? focus : null}
              particles={G.particles}
              shadows={G.shadows}
              idle={G.idle}
            />
          </div>
          <AnimatePresence>
            {banners.map((b) => (
              <motion.div
                key={b.id}
                className="pointer-events-none absolute inset-x-0 top-[38%] z-[65] flex justify-center"
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 1.2, opacity: 0, y: -20 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              >
                <div
                  className={`rounded-2xl border-2 px-6 py-2 text-center shadow-2xl ${b.big ? 'px-10 py-4' : ''}`}
                  style={{
                    background: { gold: 'linear-gradient(135deg,#f59e0b,#b45309)', red: 'linear-gradient(135deg,#e11d48,#7f1d1d)', blue: 'linear-gradient(135deg,#2563eb,#1e3a8a)', green: 'linear-gradient(135deg,#059669,#065f46)', purple: 'linear-gradient(135deg,#7c3aed,#4c1d95)' }[b.tone],
                    borderColor: 'rgba(255,255,255,.35)',
                  }}
                >
                  <div className={`font-display tracking-wide text-white drop-shadow ${b.big ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>{b.text}</div>
                  {b.sub && <div className="text-sm font-bold text-white/85">{b.sub}</div>}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <AnimatePresence>
            {skillPop && (
              <motion.div
                key={skillPop.id}
                initial={{ x: -40, opacity: 0, scale: 0.9 }}
                animate={{ x: 0, opacity: 1, scale: 1 }}
                exit={{ x: 40, opacity: 0 }}
                className="pointer-events-none absolute left-1/2 top-[22%] z-[68] flex -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-fuchsia-300/70 bg-gradient-to-r from-fuchsia-700/95 to-violet-800/95 px-4 py-2 shadow-[0_0_30px_rgba(217,70,239,.6)]"
              >
                {skillPop.piece && <PieceView piece={skillPop.piece} size={38} color={skillPop.color} />}
                <div>
                  <div className="text-[11px] font-bold text-fuchsia-100">✨ {skillPop.player} 스킬 발동</div>
                  <div className="font-display text-xl leading-tight text-white">{skillPop.name}</div>
                  <div className="text-xs text-white/85">{skillPop.text}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {itemPop && (
              <motion.div
                key={itemPop.id}
                initial={{ y: 30, opacity: 0, rotate: -6, scale: 0.8 }}
                animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
                exit={{ y: -30, opacity: 0 }}
                className="pointer-events-none absolute left-1/2 top-[58%] z-[68] flex -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-white/50 px-4 py-2 shadow-2xl"
                style={{ background: `linear-gradient(135deg, ${itemPop.color}, #1e1b2e)` }}
              >
                <span className="text-4xl">{itemPop.emoji}</span>
                <div>
                  <div className="font-display text-xl leading-tight text-white">{itemPop.name}</div>
                  <div className="text-xs text-white/85">{itemPop.text}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {meP && !meP.bankrupt && st.status === 'playing' && (
            <div className={`flex items-center justify-center gap-1 overflow-x-auto ${tilt ? 'mt-7' : 'mt-2'}`}>
              <span className="mr-1 shrink-0 text-[11px] text-white/40">감정 표현</span>
              {EMOTES.map((em) => (
                <motion.button
                  key={em}
                  whileHover={{ y: -3, scale: 1.15 }}
                  whileTap={{ scale: 0.85 }}
                  disabled={emoteCd}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-lg transition hover:bg-white/15 disabled:opacity-40"
                  onClick={() => sendEmote(em)}
                >
                  {em}
                </motion.button>
              ))}
            </div>
          )}
          <ItemHand st={displayState} meId={meId} busy={busy} onOpen={setItemOpen} />
          <AnimatePresence>
            {st.loanRequest && st.loanRequest.player !== meId && !meP.bankrupt && st.loanRequest.responses[meId] === undefined && !busy && (
              <motion.div
                key={st.loanRequest.id}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="absolute inset-x-0 top-2 z-[67] mx-auto w-[min(92%,360px)] rounded-2xl border border-amber-300/50 bg-ink-900/95 p-3 text-center shadow-panel"
              >
                <div className="text-sm">
                  💳 <b>{nameOf(st, st.loanRequest.player)}</b>님이 은행에서 <b className="text-gold-300">{formatMoney(st.loanRequest.amount)}원</b>을 빌리려고 해요. 동의하나요?
                </div>
                <div className="mt-1 text-[11px] text-white/50">한 명이라도 동의하면 대출이 됩니다. (45초 후 자동 취소)</div>
                <div className="mt-2 flex gap-2">
                  <button className="btn-green flex-1 py-1.5 text-sm" disabled={sending} onClick={() => act({ type: 'RESPOND_LOAN', accept: true })}>
                    동의
                  </button>
                  <button className="btn-red flex-1 py-1.5 text-sm" disabled={sending} onClick={() => act({ type: 'RESPOND_LOAN', accept: false })}>
                    반대
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>{coins > 0 && G.particles && <motion.div key={coins} className="pointer-events-none absolute inset-0 z-[66]" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><CoinBurst /></motion.div>}</AnimatePresence>
        </div>
        <div className="h-[460px] lg:h-[calc(100vh-90px)] lg:sticky lg:top-[60px]">
          <SideTabs
            st={displayState}
            meId={meId}
            chat={chat}
            onChat={(text, quick) => emit('game:chat', { gameId, text, quick }).catch(() => {})}
            onNewTrade={() => setTrade({ to: st.players.find((p) => p.id !== meId && !p.bankrupt)?.id ?? '' })}
            onRespond={(id, accept) => act({ type: 'RESPOND_TRADE', tradeId: id, accept })}
            onCancel={(id) => act({ type: 'CANCEL_TRADE', tradeId: id })}
            onCounter={(tr: Trade) =>
              setTrade({ to: tr.from, counterOf: tr.id, terms: { offerCash: tr.requestCash, offerTiles: tr.requestTiles, requestCash: tr.offerCash, requestTiles: tr.offerTiles } })
            }
            onPlayer={setPlayerInfo}
          />
        </div>
      </div>

      {/* 화면 효과 */}
      <AnimatePresence>{flash && <motion.div className="pointer-events-none fixed inset-0 z-[64]" style={{ background: flash }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
      <GoldenCard cardId={card} onClose={() => setCard(null)} />
      <AnimatePresence>
        {bankruptFx && (
          <motion.div className="fixed inset-0 z-[75] grid place-items-center bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 2.5, rotate: -8 }} animate={{ scale: 1, rotate: [-8, 4, -2, 0] }} transition={{ type: 'spring', stiffness: 200, damping: 10 }} className="text-center">
              <div className="text-8xl">💥</div>
              <div className="font-display text-6xl text-rose-500 drop-shadow-[0_4px_0_#450a0a]">파산!</div>
              <div className="mt-2 text-xl font-bold text-white">{bankruptFx}님이 파산했습니다</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <TileInfo
        tile={tileInfo}
        st={displayState}
        meId={meId}
        onClose={() => setTileInfo(null)}
        canSell={sellable}
        onSell={(t, part) => act({ type: 'SELL', tile: t, part })}
        onBuild={(t, kind) => act({ type: 'BUILD', tile: t, kind })}
      />
      <ItemModal
        st={displayState}
        meId={meId}
        index={itemOpen}
        busy={busy || sending}
        onClose={() => setItemOpen(null)}
        onUse={(a) => act(a)}
        onDiscard={(i) => act({ type: 'DISCARD_ITEM', index: i })}
      />
      <BuildModal open={showBuild && canBuildNow(displayState, meId)} onClose={() => setShowBuild(false)} st={displayState} meId={meId} onBuild={(t, kind) => act({ type: 'BUILD', tile: t, kind })} />
      <Modal open={showLoan} onClose={() => setShowLoan(false)} title="💳 은행 대출">
        {meP.loan ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-white/5 p-3 text-sm">
              남은 대출 <b className="text-gold-300">{formatMoney(meP.loan.amount)}</b> · {meP.loan.dueRound}라운드까지 갚아야 해요. 기한이 지나면 차례가 시작될 때 강제로 갚게 됩니다.
            </div>
            <div className="flex items-center gap-2">
              <input className="input" inputMode="decimal" placeholder={`${meP.loan.amount / 10}`} value={loanText} onChange={(e) => setLoanText(e.target.value.replace(/[^0-9.]/g, ''))} />
              <span className="shrink-0 text-sm text-white/60">만원</span>
            </div>
            {(() => {
              const amt = Math.min(meP.loan!.amount, Math.round((loanText === '' ? meP.loan!.amount / 10 : Number(loanText)) * 10));
              const bad = !(amt >= 1) || amt > meP.cash;
              return (
                <button
                  className="btn-primary w-full"
                  disabled={!canAct || bad}
                  onClick={async () => {
                    if (await act({ type: 'REPAY_LOAN', amount: amt })) {
                      setShowLoan(false);
                      setLoanText('');
                    }
                  }}
                >
                  {amt > meP.cash ? `현금 부족 (${formatMoney(meP.cash)})` : `${formatMoney(amt || 0)}원 갚기`}
                </button>
              );
            })()}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-white/70">
              게임 중 <b>한 번만</b>, 최대 <b>{formatMoney(LOAN_MAX)}원</b>까지 빌릴 수 있어요. 다른 플레이어 <b>한 명 이상이 동의</b>해야 하고, <b>3라운드 안에</b> 나눠서 또는 한 번에 갚아야 합니다.
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {[10, 30, 50, 100].map((m) => (
                <button key={m} className={`rounded-lg py-2 text-sm font-bold ${loanText === String(m) ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`} onClick={() => setLoanText(String(m))}>
                  {m}만
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input className="input" inputMode="numeric" placeholder="빌릴 금액 (1~100)" value={loanText} onChange={(e) => setLoanText(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))} />
              <span className="shrink-0 text-sm text-white/60">만원</span>
            </div>
            {(() => {
              const amt = Math.round(Number(loanText || 0) * 10);
              const ok = amt >= 10 && amt <= LOAN_MAX;
              const denied = meP.loanDeniedTurn === st.turnCounter;
              return (
                <>
                  {loanText !== '' && !ok && <div className="text-xs text-rose-300">1만원~{formatMoney(LOAN_MAX)}원 사이로 입력해 주세요.</div>}
                  {denied && <div className="text-xs text-amber-200">이번 차례에는 이미 거절됐어요. 다음 차례에 다시 신청할 수 있어요.</div>}
                  <button
                    className="btn-primary w-full"
                    disabled={!canAct || !ok || denied}
                    onClick={async () => {
                      if (!confirm(`정말 ${formatMoney(amt)}원을 빌릴까요? 대출은 게임 중 한 번만 받을 수 있어요.`)) return;
                      if (await act({ type: 'REQUEST_LOAN', amount: amt })) {
                        setShowLoan(false);
                        setLoanText('');
                      }
                    }}
                  >
                    {ok ? `${formatMoney(amt)}원 대출 신청` : '금액을 입력하세요'}
                  </button>
                </>
              );
            })()}
          </div>
        )}
      </Modal>
      <PlayerDetail pid={playerInfo} st={displayState} onClose={() => setPlayerInfo(null)} onTile={(t) => { setPlayerInfo(null); setTileInfo(t); }} />
      <TradeModal open={!!trade} onClose={() => setTrade(null)} st={displayState} meId={meId} initial={trade ?? undefined} onSubmit={tradeSubmit} />
      <Modal open={showSettings} onClose={() => setShowSettings(false)} title="설정">
        <SettingsForm compact />
      </Modal>
      <Modal open={leaveAsk} onClose={() => setLeaveAsk(false)} title="게임에서 나갈까요?">
        <p className="mb-4 text-sm text-white/70">
          게임은 서버에 저장되어 있어 로비의 「이어서 플레이」로 언제든 돌아올 수 있어요.
          {st.mode !== 'bot' && ' 자리를 비운 동안 내 차례는 자동으로 진행됩니다.'}
        </p>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" onClick={() => go({ name: 'lobby' })}>
            로비로 나가기
          </button>
          <button className="btn-ghost" onClick={() => setLeaveAsk(false)}>
            계속하기
          </button>
        </div>
      </Modal>

      {/* 결과 */}
      {showResult && st.status === 'finished' && winner?.id === meId && <Confetti />}
      <Modal open={showResult && st.status === 'finished'} onClose={() => setShowResult(false)} title="게임 결과" wide>
        <div className="text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -10, 10, 0] }} transition={{ type: 'spring' }} className="text-7xl">
            {winner?.id === meId ? '🏆' : '🎲'}
          </motion.div>
          <div className="font-display text-4xl text-gold-300">{winner?.id === meId ? '승리!' : `${winner?.name}님 승리`}</div>
          <div className="mb-4 text-sm text-white/60">
            {st.round}라운드 · {Math.round(((st.finishedAt ?? Date.now()) - st.startedAt) / 60000)}분 플레이
          </div>
        </div>
        <div className="space-y-2">
          {(st.ranking ?? []).map((pid, i) => {
            const p = st.players.find((x) => x.id === pid)!;
            return (
              <motion.div
                key={pid}
                initial={{ x: -30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.15 }}
                className={`flex items-center gap-3 rounded-xl p-3 ${i === 0 ? 'bg-gold-500/20 ring-2 ring-gold-400' : 'bg-white/5'}`}
              >
                <div className="w-8 font-display text-2xl">{['🥇', '🥈', '🥉', '4'][i]}</div>
                <PieceView piece={p.piece} size={40} color={p.color} />
                <div className="flex-1">
                  <div className="font-bold">
                    {p.name} {p.id === meId && <span className="text-xs text-gold-300">(나)</span>}
                  </div>
                  <div className="text-xs text-white/50">{p.bankrupt ? '파산' : `현금 ${formatMoney(p.cash)}`}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl text-gold-300">{formatMoney(totalAssets(st, pid))}</div>
                  {st.rewards?.[pid] && (
                    <div className="text-xs font-bold">
                      <span className={st.rewards[pid].trophies > 0 ? 'text-emerald-300' : st.rewards[pid].trophies < 0 ? 'text-rose-300' : 'text-white/50'}>
                        🏆 {st.rewards[pid].trophies > 0 ? '+' : ''}
                        {st.rewards[pid].trophies}
                      </span>{' '}
                      <span className="text-gold-200">🪙 +{st.rewards[pid].coins}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
        {computeAwards(st).length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 text-center text-sm font-bold text-white/70">🏅 이번 판 MVP</div>
            <div className="grid grid-cols-2 gap-1.5">
              {computeAwards(st).map((a, i) => {
                const p = st.players.find((x) => x.id === a.playerId);
                return (
                  <motion.div
                    key={a.key}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5 + i * 0.12 }}
                    className="flex items-center gap-2 rounded-xl bg-white/5 px-2 py-1.5"
                    style={{ borderLeft: `3px solid ${p?.color}` }}
                  >
                    <span className="text-2xl">{a.emoji}</span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-gold-200">{a.title}</div>
                      <div className="truncate text-[11px] text-white/70">
                        {p?.name} · {a.text}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
        {st.rewards?.[meId] && (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.8 }} className="mt-4 rounded-2xl border border-gold-400/40 bg-gold-500/10 p-3 text-center">
            <div className="text-sm text-white/70">내 보상</div>
            <div className="font-display text-2xl">
              <span className={st.rewards[meId].trophies >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                🏆 {st.rewards[meId].trophies > 0 ? '+' : ''}
                {st.rewards[meId].trophies}
              </span>
              <span className="ml-4 text-gold-300">🪙 +{st.rewards[meId].coins}</span>
            </div>
            <div className="text-[11px] text-white/50">
              게임 중 코인 {st.rewards[meId].playCoins} + 순위 코인 {st.rewards[meId].rankCoins}
              {st.players.some((p) => p.isBot) && ' · 봇 게임이라 트로피 절반·코인 70%'}
            </div>
            <button className="btn-ghost mt-2 px-3 py-1 text-xs" onClick={() => go({ name: 'shop' })}>
              🛒 상점 가기
            </button>
          </motion.div>
        )}
        <div className="mt-5 flex gap-2">
          <button className="btn-primary flex-1" onClick={() => go({ name: 'lobby' })}>
            로비로
          </button>
          <button className="btn-ghost" onClick={() => go({ name: 'records' })}>
            기록 보기
          </button>
          <button className="btn-ghost" onClick={() => setShowResult(false)}>
            보드 보기
          </button>
        </div>
      </Modal>
    </div>
  );
}
