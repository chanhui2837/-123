import type { ReactElement } from 'react';
// 도시 칸 랜드마크 그림 (직접 그린 SVG, viewBox 0 0 40 40)
const O = '#1e1b2e';
const W = 1.4; // 외곽선 두께

const ART: Record<string, ReactElement> = {
  타이베이: (
    <>
      <path d="M17 38 L18 8 L22 8 L23 38Z" fill="#a7f3d0" stroke={O} strokeWidth={W} />
      {[10, 15, 20, 25, 30].map((y) => (
        <path key={y} d={`M16 ${y + 4} L18 ${y} L22 ${y} L24 ${y + 4}Z`} fill="#34d399" stroke={O} strokeWidth={1} />
      ))}
      <path d="M20 8 L20 2" stroke={O} strokeWidth="1.6" />
      <path d="M8 38 L8 28 L13 28 L13 38 M27 38 L27 30 L32 30 L32 38" fill="#cbd5e1" stroke={O} strokeWidth={1} />
    </>
  ),
  홍콩: (
    <>
      <path d="M4 34 L4 18 L9 18 L9 34 M10 34 L10 12 L15 12 L15 34 M28 34 L28 16 L33 16 L33 34" fill="#93c5fd" stroke={O} strokeWidth={1} />
      <path d="M16 30 L16 8 L20 14 L20 30" fill="#e11d48" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M21 30 L21 12 L26 18 L26 30" fill="#f43f5e" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M12 30 L32 30 L29 35 L15 35Z" fill="#92400e" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M2 37 Q8 35 14 37 T26 37 T38 37" stroke="#38bdf8" strokeWidth="1.6" fill="none" />
    </>
  ),
  마닐라: (
    <>
      <rect x="5" y="16" width="30" height="14" rx="3" fill="#f59e0b" stroke={O} strokeWidth={W} />
      <path d="M5 20 L35 20" stroke="#ef4444" strokeWidth="2" />
      <rect x="8" y="22" width="5" height="4" fill="#bae6fd" stroke={O} strokeWidth=".8" />
      <rect x="15" y="22" width="5" height="4" fill="#bae6fd" stroke={O} strokeWidth=".8" />
      <rect x="22" y="22" width="5" height="4" fill="#bae6fd" stroke={O} strokeWidth=".8" />
      <path d="M8 16 L10 12 L30 12 L32 16" fill="#22c55e" stroke={O} strokeWidth={W} />
      <circle cx="11" cy="31" r="3.4" fill="#334155" stroke={O} strokeWidth={W} />
      <circle cx="29" cy="31" r="3.4" fill="#334155" stroke={O} strokeWidth={W} />
      <circle cx="35" cy="24" r="1.4" fill="#fde047" />
    </>
  ),
  싱가포르: (
    <>
      <path d="M8 36 L10 14 L14 14 L15 36 M17 36 L18 14 L22 14 L23 36 M25 36 L26 14 L30 14 L32 36" fill="#cbd5e1" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M5 12 Q20 8 35 12 L35 14 L5 14Z" fill="#64748b" stroke={O} strokeWidth={W} />
      <path d="M2 38 L38 38" stroke="#38bdf8" strokeWidth="2.4" />
      <circle cx="33" cy="6" r="3" fill="#fde047" />
    </>
  ),
  카이로: (
    <>
      <circle cx="31" cy="9" r="4" fill="#fb923c" />
      <path d="M2 36 L14 14 L26 36Z" fill="#fbbf24" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M14 14 L20 36" stroke="#d97706" strokeWidth="1" />
      <path d="M20 36 L29 20 L38 36Z" fill="#f59e0b" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M2 37 L38 37" stroke="#d6a35c" strokeWidth="2" />
    </>
  ),
  이스탄불: (
    <>
      <path d="M10 22 Q20 6 30 22Z" fill="#94a3b8" stroke={O} strokeWidth={W} />
      <path d="M20 10 L20 6" stroke={O} strokeWidth="1.4" />
      <rect x="8" y="22" width="24" height="14" fill="#e2e8f0" stroke={O} strokeWidth={W} />
      <path d="M16 36 L16 29 Q20 25 24 29 L24 36" fill="#64748b" stroke={O} strokeWidth="1" />
      <path d="M4 36 L4 12 M36 36 L36 12" stroke={O} strokeWidth="3.6" />
      <path d="M4 36 L4 12 M36 36 L36 12" stroke="#e2e8f0" strokeWidth="1.8" />
      <path d="M3 12 L4 8 L5 12 M35 12 L36 8 L37 12" fill="#64748b" stroke={O} strokeWidth=".8" />
    </>
  ),
  아테네: (
    <>
      <path d="M4 14 L20 6 L36 14Z" fill="#f5f5f4" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <rect x="4" y="14" width="32" height="3" fill="#e7e5e4" stroke={O} strokeWidth="1" />
      {[7, 13, 19, 25, 31].map((x) => (
        <rect key={x} x={x} y="17" width="3" height="15" fill="#fafaf9" stroke={O} strokeWidth=".9" />
      ))}
      <rect x="2" y="32" width="36" height="4" fill="#d6d3d1" stroke={O} strokeWidth={W} />
    </>
  ),
  코펜하겐: (
    <>
      {[
        ['#ef4444', 2],
        ['#facc15', 11],
        ['#3b82f6', 20],
        ['#f97316', 29],
      ].map(([c, x]) => (
        <g key={x as number}>
          <path d={`M${x} 34 L${x} 16 L${(x as number) + 4.5} 10 L${(x as number) + 9} 16 L${(x as number) + 9} 34Z`} fill={c as string} stroke={O} strokeWidth={W} strokeLinejoin="round" />
          <rect x={(x as number) + 2.5} y="20" width="4" height="4" fill="#fff" opacity=".85" />
          <rect x={(x as number) + 2.5} y="27" width="4" height="4" fill="#fff" opacity=".85" />
        </g>
      ))}
      <path d="M0 37 Q6 35 12 37 T24 37 T40 37" stroke="#38bdf8" strokeWidth="2" fill="none" />
    </>
  ),
  스톡홀름: (
    <>
      <rect x="15" y="10" width="10" height="26" fill="#b45309" stroke={O} strokeWidth={W} />
      <path d="M14 10 L20 4 L26 10Z" fill="#65a30d" stroke={O} strokeWidth={W} />
      <circle cx="17" cy="3" r="1.3" fill="#facc15" />
      <circle cx="20" cy="2" r="1.3" fill="#facc15" />
      <circle cx="23" cy="3" r="1.3" fill="#facc15" />
      <rect x="4" y="24" width="11" height="12" fill="#c2410c" stroke={O} strokeWidth={W} />
      <rect x="25" y="24" width="11" height="12" fill="#c2410c" stroke={O} strokeWidth={W} />
      <path d="M18 18 h4 M18 24 h4 M18 30 h4" stroke="#fde68a" strokeWidth="1.4" />
      <path d="M0 38 L40 38" stroke="#38bdf8" strokeWidth="2.4" />
    </>
  ),
  취리히: (
    <>
      <path d="M0 34 L12 12 L18 20 L26 8 L40 34Z" fill="#94a3b8" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M12 12 L9 18 L12 17 L15 18Z M26 8 L22 15 L26 13 L30 15Z" fill="#fff" />
      <circle cx="30" cy="27" r="6" fill="#fff" stroke={O} strokeWidth={W} />
      <path d="M30 23 L30 27 L33 28" stroke={O} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <rect x="6" y="28" width="10" height="8" fill="#ef4444" stroke={O} strokeWidth="1" />
      <path d="M11 30 v4 M9 32 h4" stroke="#fff" strokeWidth="1.4" />
    </>
  ),
  베를린: (
    <>
      <rect x="4" y="12" width="32" height="5" fill="#e7e5e4" stroke={O} strokeWidth={W} />
      {[5, 12, 19, 26, 33].map((x) => (
        <rect key={x} x={x} y="17" width="2.6" height="17" fill="#f5f5f4" stroke={O} strokeWidth=".9" />
      ))}
      <rect x="2" y="34" width="36" height="3" fill="#d6d3d1" stroke={O} strokeWidth="1" />
      <path d="M16 12 L16 8 L24 8 L24 12" fill="#a16207" stroke={O} strokeWidth="1" />
      <path d="M18 8 L20 4 L22 8" fill="#ca8a04" stroke={O} strokeWidth=".8" />
    </>
  ),
  몬트리올: (
    <path
      d="M20 3 L22.5 10 L27 8 L25.5 16 L32 13 L30.5 19 L36 20 L28 26 L29.5 30 L21 28.5 L21 37 L19 37 L19 28.5 L10.5 30 L12 26 L4 20 L9.5 19 L8 13 L14.5 16 L13 8 L17.5 10Z"
      fill="#ef4444"
      stroke={O}
      strokeWidth={W}
      strokeLinejoin="round"
    />
  ),
  부에노스아이레스: (
    <>
      <path d="M17 36 L18.5 8 L20 3 L21.5 8 L23 36Z" fill="#f5f5f4" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <rect x="19" y="10" width="2" height="2.4" fill="#475569" />
      <path d="M4 37 L36 37" stroke="#64748b" strokeWidth="2.4" />
      <circle cx="9" cy="12" r="4" fill="#facc15" stroke="#f59e0b" strokeWidth="1" />
      <path d="M26 30 Q30 24 34 30" stroke="#60a5fa" strokeWidth="1.6" fill="none" />
    </>
  ),
  상파울루: (
    <>
      <path d="M20 4 L18 30 L22 30Z" fill="#cbd5e1" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      {[8, 12, 16, 20].map((y) => (
        <g key={y}>
          <path d={`M19.5 ${y} L${4 + y * 0.2} 30`} stroke="#64748b" strokeWidth=".8" />
          <path d={`M20.5 ${y} L${36 - y * 0.2} 30`} stroke="#64748b" strokeWidth=".8" />
        </g>
      ))}
      <path d="M2 30 L38 30" stroke={O} strokeWidth="2.6" />
      <path d="M2 30 L38 30" stroke="#94a3b8" strokeWidth="1.2" />
      <path d="M0 36 Q10 33 20 36 T40 36" stroke="#22c55e" strokeWidth="2.4" fill="none" />
    </>
  ),
  시드니: (
    <>
      <path d="M4 32 Q8 14 16 12 Q14 22 16 32Z" fill="#f8fafc" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M13 32 Q18 10 26 8 Q24 20 26 32Z" fill="#f1f5f9" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M23 32 Q28 16 35 16 Q33 24 35 32Z" fill="#f8fafc" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <rect x="2" y="32" width="36" height="3" fill="#d6d3d1" stroke={O} strokeWidth="1" />
      <path d="M0 38 Q10 36 20 38 T40 38" stroke="#38bdf8" strokeWidth="2" fill="none" />
    </>
  ),
  하와이: (
    <>
      <circle cx="30" cy="10" r="5" fill="#fb923c" />
      <path d="M12 36 Q10 22 16 10" stroke="#92400e" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M16 10 Q8 6 3 12 Q10 10 15 13Z M16 10 Q24 4 30 10 Q22 9 17 13Z M16 10 Q14 3 9 2 Q13 6 15 12Z" fill="#22c55e" stroke={O} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M24 36 L30 16 Q32 14 33 16 L31 36Z" fill="#f43f5e" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M27 26 L32 26" stroke="#fff" strokeWidth="1.2" />
      <path d="M0 37 Q6 33 12 37 T24 37 T40 37" stroke="#0ea5e9" strokeWidth="2.6" fill="none" />
    </>
  ),
  리스본: (
    <>
      <path d="M8 6 L32 6" stroke={O} strokeWidth="1" />
      <path d="M20 6 L20 12" stroke={O} strokeWidth="1.2" />
      <rect x="5" y="12" width="30" height="18" rx="3" fill="#facc15" stroke={O} strokeWidth={W} />
      <rect x="5" y="25" width="30" height="5" fill="#f8fafc" stroke={O} strokeWidth="1" />
      {[8, 15, 22, 29].map((x) => (
        <rect key={x} x={x} y="15" width="4.5" height="6" fill="#bae6fd" stroke={O} strokeWidth=".8" />
      ))}
      <circle cx="12" cy="33" r="2.8" fill="#334155" stroke={O} strokeWidth="1" />
      <circle cx="28" cy="33" r="2.8" fill="#334155" stroke={O} strokeWidth="1" />
      <path d="M0 37 L40 33" stroke="#64748b" strokeWidth="1.6" />
    </>
  ),
  마드리드: (
    <>
      <path d="M20 34 L4 16 Q12 6 20 5 Q28 6 36 16Z" fill="#dc2626" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      {[
        [7, 15],
        [12, 9],
        [20, 5],
        [28, 9],
        [33, 15],
      ].map(([x, y]) => (
        <path key={x} d={`M20 34 L${x} ${y}`} stroke="#7f1d1d" strokeWidth=".9" />
      ))}
      <path d="M10 18 Q20 12 30 18" stroke="#facc15" strokeWidth="1.6" fill="none" />
      <circle cx="20" cy="34" r="2.2" fill="#facc15" stroke={O} strokeWidth="1" />
    </>
  ),
  도쿄: (
    <>
      <path d="M8 37 L18 4 L22 4 L32 37" fill="none" stroke={O} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M8 37 L18 4 L22 4 L32 37" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 26 L28 26 M15 16 L25 16" stroke={O} strokeWidth="3" />
      <path d="M12 26 L28 26 M15 16 L25 16" stroke="#f8fafc" strokeWidth="1.6" />
      <path d="M20 4 L20 0" stroke={O} strokeWidth="1.2" />
    </>
  ),
  파리: (
    <>
      <path d="M8 37 Q16 26 18 8 L22 8 Q24 26 32 37" fill="none" stroke={O} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M8 37 Q16 26 18 8 L22 8 Q24 26 32 37" fill="none" stroke="#a16207" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M13 28 L27 28 M16 18 L24 18" stroke={O} strokeWidth="2.6" />
      <path d="M13 28 L27 28 M16 18 L24 18" stroke="#ca8a04" strokeWidth="1.2" />
      <path d="M16 37 Q20 31 24 37" fill="none" stroke="#a16207" strokeWidth="1.4" />
      <path d="M20 8 L20 2" stroke={O} strokeWidth="1.2" />
    </>
  ),
  로마: (
    <>
      <path d="M3 36 L3 14 Q20 6 37 14 L37 36Z" fill="#d6a35c" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <path d="M3 21 Q20 14 37 21 M3 29 Q20 22 37 29" stroke="#92400e" strokeWidth="1" fill="none" />
      {[7, 13, 19, 25, 31].map((x) => (
        <g key={x}>
          <path d={`M${x} 21 L${x} 18 Q${x + 2} 15.5 ${x + 4} 18 L${x + 4} 21`} fill="#78350f" opacity=".75" />
          <path d={`M${x} 29 L${x} 26 Q${x + 2} 23.5 ${x + 4} 26 L${x + 4} 29`} fill="#78350f" opacity=".75" />
          <path d={`M${x} 36 L${x} 33 Q${x + 2} 30.5 ${x + 4} 33 L${x + 4} 36`} fill="#78350f" opacity=".75" />
        </g>
      ))}
    </>
  ),
  런던: (
    <>
      <rect x="14" y="12" width="12" height="25" fill="#d6a35c" stroke={O} strokeWidth={W} />
      <rect x="13" y="10" width="14" height="4" fill="#b45309" stroke={O} strokeWidth="1" />
      <path d="M14 10 L20 2 L26 10Z" fill="#475569" stroke={O} strokeWidth={W} strokeLinejoin="round" />
      <circle cx="20" cy="19" r="4.2" fill="#fef9c3" stroke={O} strokeWidth="1.2" />
      <path d="M20 16.5 L20 19 L22 20" stroke={O} strokeWidth="1" fill="none" />
      <path d="M17 26 h6 M17 30 h6" stroke="#92400e" strokeWidth="1.2" />
      <rect x="2" y="30" width="9" height="7" rx="1.5" fill="#dc2626" stroke={O} strokeWidth="1" />
      <rect x="29" y="28" width="7" height="9" rx="1" fill="#dc2626" stroke={O} strokeWidth="1" />
    </>
  ),
  뉴욕: (
    <>
      <path d="M15 37 L16 22 L24 22 L25 37Z" fill="#94a3b8" stroke={O} strokeWidth={W} />
      <path d="M16 22 Q15 14 20 11 Q25 14 24 22Z" fill="#5eead4" stroke={O} strokeWidth={W} />
      <circle cx="20" cy="9" r="3" fill="#5eead4" stroke={O} strokeWidth="1.1" />
      <path d="M17.5 7 L16 4 M20 6 L20 3 M22.5 7 L24 4" stroke={O} strokeWidth="1" />
      <path d="M24 14 L28 5" stroke={O} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 14 L28 5" stroke="#5eead4" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M27 5 Q28 1 30 4 Q29 5 28 6Z" fill="#fb923c" stroke={O} strokeWidth=".8" />
      <path d="M4 37 L4 26 L9 26 L9 37 M31 37 L31 24 L36 24 L36 37" fill="#cbd5e1" stroke={O} strokeWidth="1" />
    </>
  ),
};

export function Landmark({ city, size }: { city: string; size: number | string }) {
  const art = ART[city];
  if (!art) return null;
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} style={{ overflow: 'visible' }} aria-hidden>
      {art}
    </svg>
  );
}

export const LANDMARK_CITIES = Object.keys(ART);
