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
import { BuildPicker, GoldenCard, PlayerCard, PlayerDetail, SideTabs, TileInfo, TradeModal, type MoneyFloat } from './GameUI';
import { COLUMBIA_INDEX, SPACE_FEE, SPACE_INDEX, TILES, formatMoney } from '@shared/board';
import { liquidationValue, totalAssets } from '@shared/engine';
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
  const [tilt, setTilt] = useState(() => (localStorage.getItem('wm_tilt') === '0' ? 0 : 24));
  const [lastLanded, setLastLanded] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);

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
          sound.play('turn');
          banner({ text: mine(e.player) ? '내 차례!' : `${p?.name}님의 차례`, sub: `${e.round}라운드`, tone: mine(e.player) ? 'gold' : 'blue', big: mine(e.player) }, 1000);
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
          const parts = [e.villas ? `별장 ${e.villas}` : '', e.building ? '빌딩' : '', e.hotel ? '호텔' : ''].filter(Boolean).join(' · ');
          banner({ text: '건설 완료!', sub: `${TILES[e.tile].name} ${parts}`, tone: 'gold' }, 1100);
          await wait(900);
          break;
        }
        case 'toll': {
          addFx({ tile: e.tile, kind: 'toll', color: '#f43f5e' }, 1200);
          if (e.big) {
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
    const onChat = (d: { gameId: string; entry: ChatEntry }) => {
      if (d.gameId !== gameId) return;
      setChat((c) => [...c.slice(-99), d.entry]);
      if (d.entry.player !== meIdRef.current) sound.play('hover');
    };
    s.on('game:state', onState);
    s.on('game:update', onUpdate);
    s.on('game:presence', onPresence);
    s.on('game:chat', onChat);
    s.on('connect', join);
    join();
    return () => {
      s.off('game:state', onState);
      s.off('game:update', onUpdate);
      s.off('game:presence', onPresence);
      s.off('game:chat', onChat);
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
    prompt = (
      <div className="flex flex-col items-center gap-2">
        {meP.islandTurns > 0 && <div className="rounded-full bg-sky-500/30 px-3 py-1 text-xs font-bold">🏝️ 무인도 {meP.islandTurns}턴 남음 · 더블이면 탈출</div>}
        <motion.button
          className="btn-primary px-8 py-4 text-xl sm:text-2xl"
          disabled={!canAct}
          onClick={() => {
            sound.play('click');
            act({ type: 'ROLL' });
          }}
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
        >
          🎲 주사위 굴리기
        </motion.button>
        {meP.islandTurns > 0 && meP.escapeCards > 0 && (
          <button className="btn-green px-4 py-2 text-sm" disabled={!canAct} onClick={() => act({ type: 'USE_ESCAPE' })}>
            🎫 무인도 탈출권 사용 ({meP.escapeCards})
          </button>
        )}
        <div className="hidden text-[11px] text-white/40 sm:block">스페이스바로도 굴릴 수 있어요 · 땅을 눌러 매각/정보 확인</div>
      </div>
    );
  } else if (st.phase === 'buy' && pending?.kind === 'buy') {
    const t = TILES[pending.tile];
    prompt = (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto max-w-[300px] rounded-2xl border border-white/15 bg-ink-900/95 p-3 text-center shadow-panel">
        <div className="text-xs text-white/50">{t.region}</div>
        <div className="font-display text-2xl text-gold-300">{t.name}</div>
        <div className="my-1 text-sm">
          가격 <b>{formatMoney(t.price!)}</b> · 통행료 <b>{formatMoney(t.kind === 'city' ? t.landToll! : t.toll!)}</b>
        </div>
        <div className="mb-2 text-xs text-white/50">구매 후 잔액 {formatMoney(meP.cash - t.price!)}</div>
        {!me?.tutorialDone && <div className="mb-2 text-[11px] text-sky-200">💡 땅을 사두면 다른 사람이 도착할 때마다 통행료를 받아요. 다음에 다시 오면 건물도 지을 수 있어요!</div>}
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
  } else if (st.phase === 'build' && pending?.kind === 'build') {
    prompt = (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto max-w-[340px] rounded-2xl border border-white/15 bg-ink-900/95 p-3 shadow-panel">
        <BuildPicker
          tile={pending.tile}
          o={props[String(pending.tile)]}
          cash={meP.cash}
          busy={!canAct}
          onBuild={(v, b, h) => act({ type: 'BUILD', villas: v, building: b, hotel: h })}
          onPass={() => act({ type: 'PASS' })}
        />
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
    const col = props[String(COLUMBIA_INDEX)];
    const fee = col?.owner === meId ? 0 : SPACE_FEE;
    prompt = (
      <div className="mx-auto max-w-[320px] rounded-2xl border border-indigo-300/40 bg-indigo-950/95 p-3 text-center shadow-panel">
        <div className="font-display text-xl text-indigo-200">🚀 우주여행</div>
        <div className="my-1 text-sm">보드에서 이동할 칸을 누르세요 (비용 {formatMoney(fee)})</div>
        {spacePick != null && (
          <div className="mb-2 rounded-lg bg-white/10 py-1 font-bold">
            목적지: {TILES[spacePick].name}
          </div>
        )}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={!canAct || spacePick == null || meP.cash < fee} onClick={async () => { if (await act({ type: 'SPACE_TRAVEL', target: spacePick! })) setSpacePick(null); }}>
            출발!
          </button>
          <button className="btn-ghost text-sm" disabled={!canAct} onClick={() => { setSpacePick(null); act({ type: 'ROLL' }); }}>
            그냥 주사위
          </button>
        </div>
      </div>
    );
  } else if (st.phase === 'debt' && pending?.kind === 'debt') {
    const need = pending.amount - meP.cash;
    const liq = liquidationValue(displayState, meId);
    prompt = (
      <div className="mx-auto max-w-[330px] rounded-2xl border border-rose-400/50 bg-rose-950/95 p-3 text-center shadow-panel">
        <div className="font-display text-xl text-rose-200">💸 돈이 부족해요!</div>
        <div className="my-1 text-sm">
          {pending.reason}: <b>{formatMoney(pending.amount)}</b>
        </div>
        <div className="text-xs text-white/70">
          현금 {formatMoney(meP.cash)} · {need > 0 ? `${formatMoney(need)} 부족` : '지불 가능!'} · 매각 가능 {formatMoney(liq)}
        </div>
        <div className="my-2 text-[11px] text-white/50">보드의 내 땅을 눌러 건물·땅을 은행에 팔거나, 거래로 돈을 마련하세요.</div>
        <div className="flex gap-2">
          <button className="btn-green flex-1" disabled={!canAct || need > 0} onClick={() => act({ type: 'PAY_DEBT' })}>
            지불하기
          </button>
          <button
            className="btn-red"
            disabled={!canAct || meP.cash + liq >= pending.amount}
            onClick={() => {
              if (confirm('정말 파산을 선언할까요? 게임에서 탈락합니다.')) act({ type: 'BANKRUPT' });
            }}
          >
            파산
          </button>
        </div>
      </div>
    );
  }

  const center = (
    <div className="flex flex-col items-center gap-2 sm:gap-3">
      <div className="pointer-events-none select-none text-center">
        <div className="font-display text-[clamp(18px,4.2vw,40px)] leading-none tracking-wider text-gold-300 title-3d">월드마블</div>
        <div className="mt-1 text-[10px] text-white/50 sm:text-xs">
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
    <div className="app-bg relative min-h-full overflow-x-hidden">
      {/* 상단 바 */}
      <div className="sticky top-0 z-40 flex items-center gap-2 border-b border-white/10 bg-ink-950/80 px-3 py-2 backdrop-blur">
        <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => (st.status === 'finished' ? go({ name: 'lobby' }) : setLeaveAsk(true))}>
          ← 나가기
        </button>
        <div className="min-w-0 flex-1 truncate text-center text-sm font-bold text-white/70">{st.partyName ?? '게임'}</div>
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
          <div className="panel p-3 text-xs text-white/50">
            <div className="mb-1 font-bold text-white/70">내 보유 카드</div>
            🎟️ 우대권 {meP.waiverCards} · 🎫 무인도 탈출권 {meP.escapeCards}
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
          <AnimatePresence>{coins > 0 && <motion.div key={coins} className="pointer-events-none absolute inset-0 z-[66]" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><CoinBurst /></motion.div>}</AnimatePresence>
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

      <TileInfo tile={tileInfo} st={displayState} meId={meId} onClose={() => setTileInfo(null)} canSell={sellable} onSell={(t, part) => act({ type: 'SELL', tile: t, part })} />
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
                <div className="font-display text-xl text-gold-300">{formatMoney(totalAssets(st, pid))}</div>
              </motion.div>
            );
          })}
        </div>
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
