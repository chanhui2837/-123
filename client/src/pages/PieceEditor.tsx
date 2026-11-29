import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { api, type Me } from '../api';
import { useApp } from '../store';
import { PageShell, useToast } from '../components/ui';
import { PieceView } from '../components/Piece';
import { fileToSquareDataUrl } from './Profile';
import { sound } from '../sound';

const SIZE = 256;
const PALETTE = ['#1e1b2e', '#ffffff', '#ef4444', '#f97316', '#facc15', '#84cc16', '#22c55e', '#14b8a6', '#0ea5e9', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#f9a8d4', '#a16207', '#94a3b8'];

type Tool = 'pen' | 'eraser' | 'fill';

function floodFill(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string) {
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  const idx = (y * SIZE + x) * 4;
  const target = [d[idx], d[idx + 1], d[idx + 2], d[idx + 3]];
  const r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);
  if (target[0] === r && target[1] === g && target[2] === b && target[3] === 255) return;
  const match = (i: number) => Math.abs(d[i] - target[0]) < 24 && Math.abs(d[i + 1] - target[1]) < 24 && Math.abs(d[i + 2] - target[2]) < 24 && Math.abs(d[i + 3] - target[3]) < 24;
  const stack = [[x, y]];
  const seen = new Uint8Array(SIZE * SIZE);
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    if (cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE) continue;
    const p = cy * SIZE + cx;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (!match(i)) continue;
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  ctx.putImageData(img, 0, 0);
}

export default function PieceEditor() {
  const { me, setMe, go } = useApp();
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#ef4444');
  const [brush, setBrush] = useState(10);
  const [undo, setUndo] = useState<ImageData[]>([]);
  const [redo, setRedo] = useState<ImageData[]>([]);
  const [preview, setPreview] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ctx = () => canvasRef.current!.getContext('2d', { willReadFrequently: true })!;
  const snapshot = () => ctx().getImageData(0, 0, SIZE, SIZE);
  const updatePreview = useCallback(() => setPreview(canvasRef.current!.toDataURL('image/png')), []);

  const pushUndo = () => {
    setUndo((u) => [...u.slice(-39), snapshot()]);
    setRedo([]);
  };

  // 기존 말 불러오기
  useEffect(() => {
    if (!me?.hasCustomPiece) {
      updatePreview();
      return;
    }
    api<{ image: string | null }>('/api/me/custom-piece').then((r) => {
      if (!r.image) return;
      const img = new Image();
      img.onload = () => {
        ctx().drawImage(img, 0, 0, SIZE, SIZE);
        updatePreview();
      };
      img.src = r.image;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };

  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const c = ctx();
    c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    c.strokeStyle = color;
    c.lineWidth = brush;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.globalCompositeOperation = 'source-over';
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pushUndo();
    const p = pos(e);
    if (tool === 'fill') {
      floodFill(ctx(), Math.floor(p.x), Math.floor(p.y), color);
      updatePreview();
      return;
    }
    drawing.current = true;
    last.current = p;
    line(p, { x: p.x + 0.01, y: p.y + 0.01 });
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const p = pos(e);
    line(last.current, p);
    last.current = p;
  };
  const up = () => {
    if (drawing.current) updatePreview();
    drawing.current = false;
    last.current = null;
  };

  const doUndo = () => {
    if (!undo.length) return;
    setRedo((r) => [...r, snapshot()]);
    const prev = undo[undo.length - 1];
    setUndo((u) => u.slice(0, -1));
    ctx().putImageData(prev, 0, 0);
    updatePreview();
  };
  const doRedo = () => {
    if (!redo.length) return;
    setUndo((u) => [...u, snapshot()]);
    const nxt = redo[redo.length - 1];
    setRedo((r) => r.slice(0, -1));
    ctx().putImageData(nxt, 0, 0);
    updatePreview();
  };
  const clear = () => {
    pushUndo();
    ctx().clearRect(0, 0, SIZE, SIZE);
    updatePreview();
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? doRedo() : doUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        doRedo();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  async function save() {
    const data = snapshot().data;
    let filled = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) filled++;
    if (filled < 200) return toast({ kind: 'error', text: '그림이 너무 작아요. 조금 더 그려 주세요.' });
    const url = canvasRef.current!.toDataURL('image/png');
    if (url.length > 270_000) return toast({ kind: 'error', text: '그림 용량이 너무 큽니다. 단순하게 그려 주세요.' });
    setSaving(true);
    try {
      const r = await api<{ user: Me }>('/api/me/custom-piece', { method: 'PUT', body: { image: url } });
      setMe(r.user);
      sound.play('buy');
      toast({ kind: 'success', text: '나만의 말을 저장하고 게임 말로 설정했어요!' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!confirm('저장된 나만의 말을 삭제하고 기본 말로 되돌릴까요?')) return;
    try {
      const r = await api<{ user: Me }>('/api/me/custom-piece', { method: 'DELETE' });
      setMe(r.user);
      ctx().clearRect(0, 0, SIZE, SIZE);
      updatePreview();
      toast({ kind: 'success', text: '기본 말로 되돌렸어요.' });
    } catch (e: any) {
      toast({ kind: 'error', text: e.message });
    }
  }

  const toolBtn = (t: Tool, icon: string, label: string) => (
    <button
      className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-xs font-bold ${tool === t ? 'bg-gold-500 text-ink-950' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
      onClick={() => {
        setTool(t);
        sound.play('click');
      }}
    >
      <span className="text-xl">{icon}</span>
      {label}
    </button>
  );

  return (
    <PageShell title="나만의 말 만들기" onBack={() => go({ name: 'profile' })}>
      <div className="grid gap-5 lg:grid-cols-[auto_1fr]">
        <div className="panel p-4">
          <div
            className="relative mx-auto overflow-hidden rounded-xl border-2 border-white/20"
            style={{ width: 'min(84vw, 384px)', height: 'min(84vw, 384px)', backgroundImage: 'conic-gradient(#2a2754 25%, #34306a 0 50%, #2a2754 0 75%, #34306a 0)', backgroundSize: '24px 24px' }}
          >
            <canvas
              ref={canvasRef}
              width={SIZE}
              height={SIZE}
              className="h-full w-full touch-none"
              style={{ cursor: tool === 'fill' ? 'cell' : 'crosshair' }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={up}
            />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {toolBtn('pen', '🖌️', '브러시')}
            {toolBtn('eraser', '🧽', '지우개')}
            {toolBtn('fill', '🪣', '채우기')}
            <button className="flex flex-col items-center gap-0.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-white/70 hover:bg-white/10 disabled:opacity-30" disabled={!undo.length} onClick={doUndo}>
              <span className="text-xl">↩️</span>실행 취소
            </button>
            <button className="flex flex-col items-center gap-0.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-white/70 hover:bg-white/10 disabled:opacity-30" disabled={!redo.length} onClick={doRedo}>
              <span className="text-xl">↪️</span>다시 실행
            </button>
            <button className="flex flex-col items-center gap-0.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-white/70 hover:bg-white/10" onClick={clear}>
              <span className="text-xl">🗑️</span>전체 지우기
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel space-y-4 p-5">
            <div>
              <div className="label">색상</div>
              <div className="flex flex-wrap gap-2">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    className={`h-9 w-9 rounded-full border-2 transition ${color === c ? 'scale-110 border-gold-300' : 'border-white/20'}`}
                    style={{ background: c }}
                    onClick={() => {
                      setColor(c);
                      if (tool === 'eraser') setTool('pen');
                    }}
                    aria-label={c}
                  />
                ))}
                <label className="relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-white/20" style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} title="직접 고르기">
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 opacity-0" />
                </label>
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-bold text-white/70">브러시 크기</span>
                <span className="text-white/50">{brush}px</span>
              </div>
              <div className="flex items-center gap-3">
                <input type="range" min={2} max={48} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="flex-1" />
                <div className="grid h-12 w-12 place-items-center rounded-lg bg-black/30">
                  <div className="rounded-full" style={{ width: Math.max(3, brush * 0.75), height: Math.max(3, brush * 0.75), background: tool === 'eraser' ? '#fff' : color }} />
                </div>
              </div>
            </div>
            <div>
              <button className="btn-ghost w-full text-sm" onClick={() => fileRef.current?.click()}>
                🖼️ 이미지 불러와서 편집 (PNG/JPG/WEBP, 3MB 이하)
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
                    const url = await fileToSquareDataUrl(f, SIZE, 'image/png', 'contain');
                    const img = new Image();
                    img.onload = () => {
                      pushUndo();
                      ctx().clearRect(0, 0, SIZE, SIZE);
                      ctx().drawImage(img, 0, 0);
                      updatePreview();
                    };
                    img.src = url;
                  } catch (err: any) {
                    toast({ kind: 'error', text: err.message });
                  }
                }}
              />
              <p className="mt-1 text-xs text-white/40">타인의 저작물·불쾌한 이미지는 사용하지 마세요. 다른 플레이어는 설정에서 직접 그린 말 표시를 끌 수 있습니다.</p>
            </div>
          </div>

          <div className="panel p-5">
            <div className="label">미리보기</div>
            <div className="flex flex-wrap items-end justify-around gap-4 rounded-xl bg-gradient-to-b from-sky-900/40 to-emerald-900/40 p-5">
              {[72, 48, 32].map((s) => (
                <motion.div key={s} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: s / 100 }} className="flex flex-col items-center gap-2">
                  {preview && <PieceView piece={{ kind: 'custom-local', src: preview }} size={s} color="#3b82f6" />}
                  <span className="text-[10px] text-white/40">{s}px</span>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-primary flex-1 py-3 text-lg" onClick={save} disabled={saving}>
              💾 저장하고 사용하기
            </button>
            <button className="btn-ghost" onClick={reset} disabled={!me?.hasCustomPiece}>
              기본 말로 되돌리기
            </button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
