import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, closeSocket, getSocket, type Me } from './api';
import { sound } from './sound';

export type Route =
  | { name: 'auth' }
  | { name: 'lobby' }
  | { name: 'party' }
  | { name: 'game'; id: string }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'rules' }
  | { name: 'records' }
  | { name: 'editor' }
  | { name: 'shop' }
  | { name: 'ranking' };

function parseRoute(): Route {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  switch (a) {
    case 'game':
      return b ? { name: 'game', id: b } : { name: 'lobby' };
    case 'party':
    case 'profile':
    case 'settings':
    case 'rules':
    case 'records':
    case 'editor':
    case 'shop':
    case 'ranking':
      return { name: a } as Route;
    default:
      return { name: 'lobby' };
  }
}

export function routeHash(r: Route) {
  return r.name === 'game' ? `#/game/${r.id}` : `#/${r.name}`;
}

interface AppCtx {
  me: Me | null;
  setMe: (m: Me | null) => void;
  route: Route;
  go: (r: Route, replace?: boolean) => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  connected: boolean;
  dbMode: string;
}

const Ctx = createContext<AppCtx>(null as any);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMeState] = useState<Me | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [route, setRoute] = useState<Route>(parseRoute);
  const [connected, setConnected] = useState(false);
  const [dbMode, setDbMode] = useState('mongo');

  const setMe = useCallback((m: Me | null) => {
    setMeState(m);
    if (m) sound.apply(m.settings);
  }, []);

  useEffect(() => {
    api<{ user: Me; db: string }>('/api/me')
      .then((r) => {
        setMe(r.user);
        setDbMode(r.db);
      })
      .catch(() => setMe(null))
      .finally(() => setLoaded(true));
    const h = () => setRoute(parseRoute());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, [setMe]);

  // 로그인 되면 소켓 연결
  useEffect(() => {
    if (!me) return;
    const s = getSocket();
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    s.on('connect', on);
    s.on('disconnect', off);
    if (s.connected) setConnected(true);
    return () => {
      s.off('connect', on);
      s.off('disconnect', off);
    };
  }, [me?.id]);

  const go = useCallback((r: Route, replace = false) => {
    const h = routeHash(r);
    if (replace) history.replaceState(null, '', h);
    else history.pushState(null, '', h);
    setRoute(r);
    window.scrollTo(0, 0);
  }, []);

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    closeSocket();
    setMeState(null);
    go({ name: 'lobby' }, true);
  }, [go]);

  const refreshMe = useCallback(async () => {
    const r = await api<{ user: Me }>('/api/me');
    setMe(r.user);
  }, [setMe]);

  if (!loaded)
    return (
      <div className="app-bg grid h-full place-items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-14 w-14 animate-spin rounded-full border-4 border-white/20 border-t-gold-400" />
          <div className="font-display text-xl text-gold-300">월드마블 불러오는 중…</div>
        </div>
      </div>
    );

  return <Ctx.Provider value={{ me, setMe, route, go, logout, refreshMe, connected, dbMode }}>{children}</Ctx.Provider>;
}
