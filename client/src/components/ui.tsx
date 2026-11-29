import { AnimatePresence, motion } from 'framer-motion';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { sound } from '../sound';

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  closable = true,
}: {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  closable?: boolean;
}) {
  useEffect(() => {
    if (!open || !closable) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, closable, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && closable) onClose?.();
          }}
        >
          <motion.div
            className={`panel relative max-h-[92vh] w-full overflow-hidden rounded-b-none sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            {(title || closable) && (
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="font-display text-xl tracking-wide text-gold-300">{title}</div>
                {closable && (
                  <button
                    className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
                    onClick={() => {
                      sound.play('click');
                      onClose?.();
                    }}
                    aria-label="닫기"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}
            <div className="scroll-thin max-h-[calc(92vh-60px)] overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------
// 토스트
// ------------------------------------------------------------
interface Toast {
  id: number;
  text: ReactNode;
  kind: 'info' | 'error' | 'success';
  action?: { label: string; onClick: () => void };
}
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-3), { ...t, id }]);
    if (t.kind === 'error') sound.play('error');
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.action ? 12000 : 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ y: -30, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-panel backdrop-blur ${
                t.kind === 'error'
                  ? 'border-rose-400/40 bg-rose-950/90 text-rose-100'
                  : t.kind === 'success'
                    ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-100'
                    : 'border-white/15 bg-ink-800/95 text-white'
              }`}
            >
              <span>{t.text}</span>
              {t.action && (
                <button
                  className="btn-primary px-3 py-1 text-xs"
                  onClick={() => {
                    t.action!.onClick();
                    setList((l) => l.filter((x) => x.id !== t.id));
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-gold-400 ${className}`} />;
}

export function Avatar({ src, name, size = 40, ring }: { src?: string | null; name: string; size?: number; ring?: string }) {
  const hue = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360;
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-full"
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div
          className="grid h-full w-full place-items-center font-display text-white"
          style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 40) % 360} 70% 35%))`, fontSize: size * 0.45 }}
        >
          {name.slice(0, 1)}
        </div>
      )}
    </div>
  );
}

export function PageShell({ title, onBack, children, right }: { title: string; onBack?: () => void; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="app-bg stars min-h-full">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5">
        <div className="mb-5 flex items-center gap-3">
          {onBack && (
            <button
              className="btn-ghost h-10 w-10 p-0"
              onClick={() => {
                sound.play('click');
                onBack();
              }}
              aria-label="뒤로"
            >
              ←
            </button>
          )}
          <h1 className="font-display text-3xl tracking-wide text-gold-300 title-3d">{title}</h1>
          <div className="ml-auto">{right}</div>
        </div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-left"
      onClick={() => {
        onChange(!value);
        sound.play('click');
      }}
    >
      <span className="font-medium">{label}</span>
      <span className={`relative h-7 w-12 rounded-full transition ${value ? 'bg-gold-500' : 'bg-white/15'}`}>
        <motion.span
          className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
          animate={{ left: value ? 26 : 4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </span>
    </button>
  );
}
