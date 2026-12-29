import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from './store';
import { emit, getSocket } from './api';
import { useToast } from './components/ui';
import { sound } from './sound';
import AuthPage from './pages/Auth';
import Lobby from './pages/Lobby';
import PartyRoom from './pages/PartyRoom';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Rules from './pages/Rules';
import Records from './pages/Records';
import PieceEditor from './pages/PieceEditor';
import GamePage from './game/GamePage';
import Shop from './pages/Shop';
import Ranking from './pages/Ranking';

export default function App() {
  const { me, route, go, connected, dbMode, refreshMe } = useApp();
  const toast = useToast();

  // 전역 소켓 이벤트: 초대, 파티 시작, 강퇴
  useEffect(() => {
    if (!me) return;
    const s = getSocket();
    const onInvite = (d: { from: string; code: string; partyName: string }) => {
      sound.play('turn');
      toast({
        kind: 'info',
        text: `📨 ${d.from}님이 「${d.partyName}」 파티에 초대했어요`,
        action: {
          label: '참가',
          onClick: () => {
            emit('party:join', { code: d.code })
              .then(() => go({ name: 'party' }))
              .catch((e) => toast({ kind: 'error', text: e.message }));
          },
        },
      });
    };
    const onStarted = (d: { gameId: string }) => go({ name: 'game', id: d.gameId });
    const onKicked = (d: { name: string }) => {
      toast({ kind: 'error', text: `「${d.name}」 파티에서 내보내졌습니다.` });
      go({ name: 'lobby' }, true);
    };
    const onCoins = (d: { coins: number; by: string; amount: number }) => {
      sound.play('coin');
      refreshMe().catch(() => {});
      toast({ kind: d.amount > 0 ? 'success' : 'info', text: d.amount > 0 ? `🪙 ${d.by}님(관리자)이 코인 ${d.amount.toLocaleString()}개를 줬어요!` : `🪙 관리자가 코인 ${(-d.amount).toLocaleString()}개를 회수했어요.` });
    };
    s.on('coins', onCoins);
    s.on('invite', onInvite);
    s.on('party:started', onStarted);
    s.on('party:kicked', onKicked);
    return () => {
      s.off('coins', onCoins);
      s.off('invite', onInvite);
      s.off('party:started', onStarted);
      s.off('party:kicked', onKicked);
    };
  }, [me?.id, go, toast, refreshMe]);

  // 배경음악 트랙
  useEffect(() => {
    if (!me) sound.startBgm('lobby');
    else if (route.name === 'game') {
      if (sound.bgmTrack !== 'tension') sound.startBgm('game');
    }
    else if (sound.bgmTrack !== 'lobby') sound.startBgm('lobby');
  }, [route.name, me]);

  if (!me) return <AuthPage />;

  let page;
  switch (route.name) {
    case 'party':
      page = <PartyRoom />;
      break;
    case 'game':
      page = <GamePage key={route.id} gameId={route.id} />;
      break;
    case 'profile':
      page = <Profile />;
      break;
    case 'settings':
      page = <Settings />;
      break;
    case 'rules':
      page = <Rules />;
      break;
    case 'shop':
      page = <Shop />;
      break;
    case 'ranking':
      page = <Ranking />;
      break;
    case 'records':
      page = <Records />;
      break;
    case 'editor':
      page = <PieceEditor />;
      break;
    default:
      page = <Lobby />;
  }

  return (
    <>
      {dbMode === 'memory' && (
        <div className="fixed inset-x-0 bottom-0 z-[90] bg-rose-700 px-3 py-1 text-center text-xs font-bold">
          ⚠️ 데이터베이스가 연결되지 않아 임시 저장소로 동작 중입니다. 서버 재시작 시 데이터가 사라집니다.
        </div>
      )}
      <AnimatePresence>
        {!connected && (
          <motion.div
            initial={{ y: -40 }}
            animate={{ y: 0 }}
            exit={{ y: -40 }}
            className="fixed inset-x-0 top-0 z-[95] flex items-center justify-center gap-2 bg-amber-600/95 py-1.5 text-sm font-bold text-ink-950"
          >
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-ink-950/30 border-t-ink-950" />
            서버에 다시 연결하는 중…
          </motion.div>
        )}
      </AnimatePresence>
      {page}
    </>
  );
}
