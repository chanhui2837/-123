// 개인 그래픽 설정: 프리셋(자동·낮음·보통·높음) + 항목별 켜고 끄기
import type { UserSettings } from './api';

export type GfxPreset = 'auto' | 'low' | 'medium' | 'high';
export type GfxTier = 'low' | 'medium' | 'high';

export interface GfxFlags {
  /** 2.5D 입체 시점 기본값 */
  tilt: boolean;
  /** 배경 분위기 (하늘색 변화·별·구름·막판 붉은 테두리) */
  ambience: boolean;
  /** 게임판 움직임 (구름·비행기·파도·반짝임·카메라) */
  boardFx: boolean;
  /** 파티클 (동전 비·불꽃놀이·도착 반짝이·빛 자국) */
  particles: boolean;
  /** 그림자·광택·흐림·조명 합성 (무거움) */
  shadows: boolean;
  /** 계속 움직이는 작은 애니메이션 (펫 통통, 차례 화살표, 별 반짝임) */
  idle: boolean;
}

export type GfxKey = keyof GfxFlags;

export const GFX_ITEMS: { key: GfxKey; label: string; desc: string }[] = [
  { key: 'tilt', label: '2.5D 입체 시점', desc: '판을 비스듬히 세워 보여 줘요. 끄면 위에서 내려다보는 탑뷰가 기본이에요.' },
  { key: 'boardFx', label: '게임판 움직임', desc: '구름·비행기·파도·반짝임, 말을 따라가는 카메라' },
  { key: 'particles', label: '파티클 효과', desc: '잭팟 동전 비, 호텔 불꽃놀이, 도착 반짝이, 지나간 길 빛 자국' },
  { key: 'ambience', label: '배경 분위기', desc: '시간대에 따라 바뀌는 하늘, 별, 구름, 막판 붉은 테두리' },
  { key: 'idle', label: '상시 애니메이션', desc: '펫 통통 뛰기, 내 차례 화살표, 별 반짝임 등 계속 움직이는 것' },
  { key: 'shadows', label: '그림자·광택·조명', desc: '말·건물 그림자, 판 광택, 시간대 조명 합성 (가장 무거움)' },
];

export const PRESETS: Record<GfxTier, GfxFlags> = {
  high: { tilt: true, ambience: true, boardFx: true, particles: true, shadows: true, idle: true },
  medium: { tilt: true, ambience: true, boardFx: false, particles: true, shadows: false, idle: true },
  low: { tilt: false, ambience: false, boardFx: false, particles: false, shadows: false, idle: false },
};

export const TIER_NAME: Record<GfxTier, string> = { low: '낮음', medium: '보통', high: '높음' };

/** 기기 사양으로 처음 등급 추정 */
export function detectTier(): GfxTier {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 4;
    const mem = nav.deviceMemory ?? 4;
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent);
    if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'low';
    if (cores <= 2 || mem <= 2) return 'low';
    if (mobile || cores <= 4 || mem <= 4) return 'medium';
    return 'high';
  } catch {
    return 'medium';
  }
}

const AUTO_KEY = 'wm_gfx_auto';
/** 자동 모드에서 렉이 감지되어 낮춘 등급 (이 기기에만 저장) */
export function autoTier(): GfxTier {
  try {
    const v = localStorage.getItem(AUTO_KEY);
    if (v === 'low' || v === 'medium' || v === 'high') return v;
  } catch {}
  return detectTier();
}
export function saveAutoTier(t: GfxTier) {
  try {
    localStorage.setItem(AUTO_KEY, t);
  } catch {}
}

export function lowerTier(t: GfxTier): GfxTier | null {
  return t === 'high' ? 'medium' : t === 'medium' ? 'low' : null;
}

export interface GfxSettings {
  preset: GfxPreset;
  /** 프리셋에서 바꾼 항목만 */
  custom?: Partial<GfxFlags>;
}

/** 그래픽 설정은 기기마다 따로 저장 (폰은 낮게, PC는 높게) */
const GFX_KEY = 'wm_gfx';
export function loadGfx(): GfxSettings {
  try {
    const v = JSON.parse(localStorage.getItem(GFX_KEY) ?? 'null');
    if (v && ['auto', 'low', 'medium', 'high'].includes(v.preset)) return { preset: v.preset, custom: v.custom && typeof v.custom === 'object' ? v.custom : {} };
  } catch {}
  return { preset: 'auto', custom: {} };
}
export function saveGfx(g: GfxSettings) {
  try {
    localStorage.setItem(GFX_KEY, JSON.stringify(g));
    localStorage.removeItem('wm_tilt'); // 시점 기본값을 새 설정으로
  } catch {}
  window.dispatchEvent(new Event('wm-gfx'));
}

/** 저장된 설정 → 실제로 쓸 값 */
export function resolveGfx(s: UserSettings | undefined | null): { flags: GfxFlags; tier: GfxTier; preset: GfxPreset } {
  const g = loadGfx();
  const preset: GfxPreset = g.preset;
  const tier: GfxTier = preset === 'auto' ? autoTier() : preset;
  const flags = { ...PRESETS[tier], ...(g.custom ?? {}) };
  // 예전 설정(게임판 연출 끄기)도 존중
  if (s?.boardFx === false && g.custom?.boardFx === undefined) flags.boardFx = false;
  return { flags, tier, preset };
}

/**
 * 프레임 속도 측정 (requestAnimationFrame). durationMs 동안의 평균 fps를 돌려준다.
 * 탭이 숨겨져 있으면 측정하지 않는다(null).
 */
export function measureFps(durationMs = 3000): Promise<number | null> {
  return new Promise((resolve) => {
    if (document.hidden) return resolve(null);
    let frames = 0;
    const start = performance.now();
    const tick = (t: number) => {
      if (document.hidden) return resolve(null);
      frames++;
      if (t - start < durationMs) requestAnimationFrame(tick);
      else resolve((frames * 1000) / (t - start));
    };
    requestAnimationFrame(tick);
  });
}
