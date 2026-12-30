// 특수 칸·건물 아이콘 (직접 디자인한 SVG)
const O = '#1e1b2e';

export function SpecialIcon({ kind, size = 40 }: { kind: string; size?: number }) {
  const s = { width: size, height: size };
  switch (kind) {
    case 'start':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <circle cx="32" cy="32" r="26" fill="#22c55e" stroke={O} strokeWidth="3" />
          <path d="M44 32 L26 18 L26 26 L16 26 L16 38 L26 38 L26 46Z" fill="#fff" stroke={O} strokeWidth="2.5" strokeLinejoin="round" transform="rotate(180 32 32)" />
        </svg>
      );
    case 'island':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <ellipse cx="32" cy="52" rx="26" ry="8" fill="#38bdf8" />
          <ellipse cx="32" cy="48" rx="18" ry="6" fill="#fde68a" stroke={O} strokeWidth="2.5" />
          <path d="M32 46 Q30 30 36 16" fill="none" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 16 Q24 10 16 18 Q26 16 34 20Z M36 16 Q48 8 54 18 Q44 15 38 20Z M36 16 Q34 6 26 4 Q32 10 35 18Z M36 16 Q46 22 46 32 Q42 24 36 20Z" fill="#22c55e" stroke={O} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="35" cy="20" r="2.5" fill="#78350f" />
        </svg>
      );
    case 'space':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <circle cx="32" cy="32" r="28" fill="#1e1b4b" />
          <circle cx="14" cy="16" r="1.5" fill="#fff" />
          <circle cx="50" cy="12" r="1" fill="#fff" />
          <circle cx="52" cy="46" r="1.5" fill="#fff" />
          <ellipse cx="40" cy="42" rx="10" ry="10" fill="#f97316" stroke={O} strokeWidth="2" />
          <ellipse cx="40" cy="42" rx="16" ry="4" fill="none" stroke="#fde68a" strokeWidth="2" transform="rotate(-20 40 42)" />
          <path d="M18 46 L30 22 Q36 14 40 16 Q42 20 34 28Z" fill="#e2e8f0" stroke={O} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 46 L22 40 L26 44Z" fill="#fb923c" />
        </svg>
      );
    case 'fundReceive':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <rect x="12" y="24" width="40" height="30" rx="4" fill="#ef4444" stroke={O} strokeWidth="3" />
          <rect x="8" y="16" width="48" height="12" rx="3" fill="#f87171" stroke={O} strokeWidth="3" />
          <rect x="28" y="16" width="8" height="38" fill="#fde047" stroke={O} strokeWidth="2" />
          <path d="M32 16 Q20 4 16 12 Q18 16 32 16 Q44 4 48 12 Q46 16 32 16" fill="#fde047" stroke={O} strokeWidth="2" />
        </svg>
      );
    case 'fundPay':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <path d="M14 30 Q14 18 32 18 Q50 18 50 30 L50 52 L14 52Z" fill="#a855f7" stroke={O} strokeWidth="3" />
          <rect x="22" y="26" width="20" height="4" rx="2" fill={O} />
          <circle cx="32" cy="12" r="8" fill="#facc15" stroke={O} strokeWidth="2.5" />
          <text x="32" y="16" textAnchor="middle" fontSize="10" fontWeight="900" fill="#92400e">₩</text>
          <path d="M24 40 Q32 46 40 40" stroke="#f0abfc" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'key':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <circle cx="22" cy="24" r="13" fill="#facc15" stroke={O} strokeWidth="3" />
          <circle cx="22" cy="24" r="5" fill="#fef9c3" stroke={O} strokeWidth="2" />
          <path d="M30 32 L52 54 M42 44 L48 38 M47 49 L53 43" stroke={O} strokeWidth="8" strokeLinecap="round" />
          <path d="M30 32 L52 54 M42 44 L48 38 M47 49 L53 43" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'plane':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <path d="M6 34 L40 30 Q54 28 58 32 Q54 36 40 34Z" fill="#e2e8f0" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 31 L36 16 L40 16 L36 31Z M26 34 L36 48 L40 48 L36 34Z M8 33 L6 24 L10 24 L14 32Z" fill="#3b82f6" stroke={O} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <rect x="22" y="14" width="8" height="12" fill="#ef4444" stroke={O} strokeWidth="2" />
          <rect x="34" y="14" width="8" height="12" fill="#ef4444" stroke={O} strokeWidth="2" />
          <rect x="14" y="24" width="36" height="10" fill="#fff" stroke={O} strokeWidth="2" />
          <path d="M6 34 L58 34 L50 48 L14 48Z" fill="#1e3a8a" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M2 54 Q10 50 18 54 T34 54 T50 54 T64 54" fill="none" stroke="#38bdf8" strokeWidth="3" />
        </svg>
      );
    case 'shuttle':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <path d="M32 4 Q42 14 42 36 L22 36 Q22 14 32 4Z" fill="#f8fafc" stroke={O} strokeWidth="2.5" />
          <path d="M22 26 L10 44 L22 42Z M42 26 L54 44 L42 42Z" fill="#334155" stroke={O} strokeWidth="2" strokeLinejoin="round" />
          <rect x="24" y="36" width="16" height="8" fill="#64748b" stroke={O} strokeWidth="2" />
          <path d="M26 44 Q32 60 38 44Z" fill="#fb923c" />
        </svg>
      );
    case 'jeju':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <path d="M4 50 L24 18 L34 30 L42 22 L60 50Z" fill="#16a34a" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24 18 L19 26 L24 24 L28 26Z" fill="#fff" />
          <ellipse cx="32" cy="52" rx="28" ry="5" fill="#38bdf8" />
          <circle cx="50" cy="14" r="6" fill="#fde047" />
        </svg>
      );
    case 'busan':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <path d="M4 44 L60 44" stroke="#38bdf8" strokeWidth="6" />
          <path d="M10 44 L10 20 M54 44 L54 20" stroke={O} strokeWidth="3" />
          <path d="M10 20 Q32 40 54 20" fill="none" stroke="#ef4444" strokeWidth="3" />
          <path d="M18 44 L18 30 M26 44 L26 35 M38 44 L38 35 M46 44 L46 30" stroke="#ef4444" strokeWidth="2" />
          <rect x="4" y="36" width="56" height="4" fill="#94a3b8" stroke={O} strokeWidth="1.5" />
        </svg>
      );
    case 'seoul':
      return (
        <svg viewBox="0 0 64 64" style={s}>
          <rect x="30" y="8" width="4" height="12" fill="#e2e8f0" stroke={O} strokeWidth="1.5" />
          <ellipse cx="32" cy="22" rx="8" ry="4" fill="#94a3b8" stroke={O} strokeWidth="2" />
          <rect x="28" y="24" width="8" height="24" fill="#cbd5e1" stroke={O} strokeWidth="2" />
          <path d="M8 56 Q20 36 32 46 Q44 36 56 56Z" fill="#16a34a" stroke={O} strokeWidth="2.5" />
          <rect x="10" y="40" width="8" height="16" fill="#60a5fa" stroke={O} strokeWidth="1.6" />
          <rect x="46" y="36" width="8" height="20" fill="#60a5fa" stroke={O} strokeWidth="1.6" />
        </svg>
      );
    default:
      return null;
  }
}

export function Villa({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size}>
      <path d="M2 10 L10 3 L18 10 L16 10 L16 18 L4 18 L4 10Z" fill={color} stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="8" y="12" width="4" height="6" fill="#fff" opacity=".85" />
    </svg>
  );
}
export function Building({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 20 24" width={size * 0.85} height={size}>
      <rect x="3" y="2" width="14" height="21" rx="1" fill={color} stroke={O} strokeWidth="1.6" />
      <path d="M6 6h3M11 6h3M6 10h3M11 10h3M6 14h3M11 14h3" stroke="#fff" strokeWidth="2" opacity=".85" />
    </svg>
  );
}
export function Hotel({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      <path d="M2 8 L12 1 L22 8 L22 23 L2 23Z" fill={color} stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
      <text x="12" y="19" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" stroke={O} strokeWidth=".6">H</text>
    </svg>
  );
}

// ------------------------------------------------------------
// 칸 위에 서 있는 입체 미니어처 건물 (앞면 + 옆면 + 지붕은 주인 색)
// lit: 밤에 창문에 불이 켜짐
// ------------------------------------------------------------
function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  const r = c((n >> 16) & 255);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `rgb(${r},${g},${b})`;
}

export function Villa3D({ color, size, lit }: { color: string; size: number; lit?: boolean }) {
  const win = lit ? '#fde047' : '#bae6fd';
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} style={{ overflow: 'visible' }}>
      <ellipse cx="15" cy="28" rx="12" ry="2.4" fill="rgba(0,0,0,.35)" />
      <path d="M4 16 L4 28 L18 28 L18 16Z" fill="#f8fafc" stroke={O} strokeWidth="1.3" />
      <path d="M18 16 L26 12 L26 24 L18 28Z" fill="#cbd5e1" stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M2 17 L11 7 L20 17Z" fill={color} stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M11 7 L19 3 L28 13 L20 17Z" fill={shade(color, -0.18)} stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="9" y="21" width="4" height="7" fill={shade(color, -0.3)} stroke={O} strokeWidth=".8" />
      <rect x="5.5" y="19" width="3" height="3" fill={win} stroke={O} strokeWidth=".6" />
      <rect x="14" y="19" width="3" height="3" fill={win} stroke={O} strokeWidth=".6" />
    </svg>
  );
}

export function Building3D({ color, size, lit }: { color: string; size: number; lit?: boolean }) {
  const win = lit ? '#fde047' : '#e0f2fe';
  return (
    <svg viewBox="0 0 30 44" width={size * 0.7} height={size} style={{ overflow: 'visible' }}>
      <ellipse cx="15" cy="42" rx="13" ry="2.6" fill="rgba(0,0,0,.35)" />
      <path d="M4 10 L4 42 L18 42 L18 10Z" fill={color} stroke={O} strokeWidth="1.3" />
      <path d="M18 10 L26 6 L26 38 L18 42Z" fill={shade(color, -0.22)} stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M4 10 L12 6 L26 6 L18 10Z" fill={shade(color, 0.2)} stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      {[14, 20, 26, 32].map((y) => (
        <g key={y}>
          <rect x="6" y={y} width="4" height="3.4" fill={win} stroke={O} strokeWidth=".5" />
          <rect x="12" y={y} width="4" height="3.4" fill={win} stroke={O} strokeWidth=".5" />
          <path d={`M20 ${y + 0.5} L24 ${y - 1.5} L24 ${y + 1.9} L20 ${y + 3.9}Z`} fill={lit ? '#facc15' : '#94a3b8'} opacity=".8" />
        </g>
      ))}
      <rect x="9" y="37" width="4" height="5" fill="#334155" />
    </svg>
  );
}

export function Hotel3D({ color, size, lit }: { color: string; size: number; lit?: boolean }) {
  const win = lit ? '#fde047' : '#e0f2fe';
  return (
    <svg viewBox="0 0 36 54" width={size * 0.75} height={size * 1.12} style={{ overflow: 'visible' }}>
      <ellipse cx="18" cy="52" rx="16" ry="3" fill="rgba(0,0,0,.4)" />
      {lit && <ellipse cx="14" cy="30" rx="16" ry="24" fill="#fde047" opacity=".18" />}
      <path d="M4 12 L4 52 L22 52 L22 12Z" fill="#f8fafc" stroke={O} strokeWidth="1.3" />
      <path d="M22 12 L32 7 L32 47 L22 52Z" fill="#cbd5e1" stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M2 12 L12 4 L34 4 L24 12Z" fill={color} stroke={O} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M2 12 L24 12 L24 15 L2 15Z" fill={shade(color, -0.2)} stroke={O} strokeWidth="1" />
      <path d="M17 4 L17 -3 M17 -3 L23 -1 L17 1" stroke={O} strokeWidth="1" fill={color} />
      <text x="13" y="12" textAnchor="middle" fontSize="7" fontWeight="900" fill="#fff" stroke={O} strokeWidth=".4">H</text>
      {[18, 24, 30, 36, 42].map((y) => (
        <g key={y}>
          {[6, 11, 16].map((x) => (
            <rect key={x} x={x} y={y} width="3.6" height="3.6" fill={win} stroke={O} strokeWidth=".45" />
          ))}
          <path d={`M24 ${y} L30 ${y - 3} L30 ${y + 1} L24 ${y + 4}Z`} fill={lit ? '#facc15' : '#94a3b8'} opacity=".75" />
        </g>
      ))}
      <path d="M9 52 L9 47 Q13 44 17 47 L17 52" fill={color} stroke={O} strokeWidth=".8" />
    </svg>
  );
}
