// 플레이어 색: 설정에서 고르고, 겹치면 나중에 들어온 사람이 다른 색으로 바뀐다.

export const COLOR_CHOICES: { id: string; name: string; hex: string }[] = [
  { id: 'red', name: '빨강', hex: '#ef4444' },
  { id: 'blue', name: '파랑', hex: '#3b82f6' },
  { id: 'green', name: '초록', hex: '#22c55e' },
  { id: 'orange', name: '주황', hex: '#f59e0b' },
  { id: 'purple', name: '보라', hex: '#a855f7' },
  { id: 'pink', name: '분홍', hex: '#ec4899' },
  { id: 'cyan', name: '하늘', hex: '#06b6d4' },
  { id: 'lime', name: '연두', hex: '#84cc16' },
  { id: 'indigo', name: '남색', hex: '#6366f1' },
  { id: 'white', name: '하양', hex: '#e2e8f0' },
];

export function isColorId(x: unknown): x is string {
  return typeof x === 'string' && COLOR_CHOICES.some((c) => c.id === x);
}
export function colorHex(id: string | null | undefined) {
  return COLOR_CHOICES.find((c) => c.id === id)?.hex ?? null;
}
export function colorName(hex: string) {
  return COLOR_CHOICES.find((c) => c.hex === hex)?.name ?? '';
}

/**
 * 들어온 순서대로 색 배정. 원하는 색이 이미 쓰이면(먼저 들어온 사람이 가져감)
 * 아직 안 쓰인 색 중 기본 순서대로 첫 번째 색을 준다. 색을 정하지 않은 사람(봇)도 같은 방식.
 */
export function assignColors(prefs: (string | null | undefined)[]): string[] {
  const used = new Set<string>();
  const out: string[] = [];
  // 1단계: 원하는 색이 있으면 먼저 들어온 사람부터 차지
  const want = prefs.map((p) => colorHex(p));
  want.forEach((hex, i) => {
    if (hex && !used.has(hex)) {
      used.add(hex);
      out[i] = hex;
    }
  });
  // 2단계: 못 받은 사람(겹친 늦은 사람·미지정)은 남는 색
  prefs.forEach((_, i) => {
    if (out[i]) return;
    const free = COLOR_CHOICES.find((c) => !used.has(c.hex))!;
    used.add(free.hex);
    out[i] = free.hex;
  });
  return out;
}
