// 40칸 보드의 칸 위치 계산 (모서리 1.6, 일반 칸 1 단위, 전체 12.2 단위)
export const CORNER = 1.6;
export const TOTAL = CORNER * 2 + 9;

export type Side = 'bottom' | 'left' | 'top' | 'right' | 'corner';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  side: Side;
}

export function tileRect(i: number): Rect {
  const far = TOTAL - CORNER;
  if (i === 0) return { x: far, y: far, w: CORNER, h: CORNER, side: 'corner' };
  if (i < 10) return { x: far - i, y: far, w: 1, h: CORNER, side: 'bottom' };
  if (i === 10) return { x: 0, y: far, w: CORNER, h: CORNER, side: 'corner' };
  if (i < 20) return { x: 0, y: far - (i - 10), w: CORNER, h: 1, side: 'left' };
  if (i === 20) return { x: 0, y: 0, w: CORNER, h: CORNER, side: 'corner' };
  if (i < 30) return { x: CORNER + (i - 21), y: 0, w: 1, h: CORNER, side: 'top' };
  if (i === 30) return { x: far, y: 0, w: CORNER, h: CORNER, side: 'corner' };
  return { x: far, y: CORNER + (i - 31), w: CORNER, h: 1, side: 'right' };
}

export const pct = (v: number) => `${(v / TOTAL) * 100}%`;

/** 같은 칸의 여러 말이 겹치지 않도록 칸 안 위치(%) */
export function pieceSpot(tile: number, slot: number, count: number): { left: number; top: number } {
  const r = tileRect(tile);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const offsets: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [
      [-0.22, 0],
      [0.22, 0],
    ],
    3: [
      [-0.22, -0.16],
      [0.22, -0.16],
      [0, 0.2],
    ],
    4: [
      [-0.22, -0.18],
      [0.22, -0.18],
      [-0.22, 0.2],
      [0.22, 0.2],
    ],
  };
  const o = (offsets[Math.min(4, Math.max(1, count))] ?? offsets[1])[slot] ?? [0, 0];
  const sx = r.w >= 1.5 && r.h >= 1.5 ? 1.4 : 1;
  return { left: ((cx + o[0] * sx * Math.min(r.w, 1.2)) / TOTAL) * 100, top: ((cy + o[1] * sx * Math.min(r.h, 1.2)) / TOTAL) * 100 };
}
