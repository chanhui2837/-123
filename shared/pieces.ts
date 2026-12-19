// 직접 디자인한 게임 말 24종 (SVG, viewBox 0 0 64 64)
// 외곽선 O, 본체 색상 c, 밝은 면 L, 어두운 면 D 를 조합해 입체감 있는 피규어 느낌을 낸다.

export interface PieceDef {
  id: string;
  name: string;
  category: '탈것' | '하늘' | '바다' | '로봇' | '동물' | '판타지' | '피규어' | '브레인롯';
  color: string;
  svg: string;
}

const O = '#1e1b2e';

function p(id: string, name: string, category: PieceDef['category'], color: string, svg: string): PieceDef {
  return { id, name, category, color, svg };
}

export const PIECES: PieceDef[] = [
  p('car', '스포츠카', '탈것', '#ef4444', `
    <path d="M6 40 L10 30 Q14 24 22 23 L38 22 Q46 22 52 30 L58 33 Q61 35 60 40 L60 44 L6 44 Z" fill="#ef4444" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18 30 L22 25 L36 24 L43 30 Z" fill="#bfdbfe" stroke="${O}" stroke-width="2"/>
    <path d="M10 37 L56 36" stroke="#fca5a5" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="18" cy="45" r="6" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="18" cy="45" r="2.2" fill="#d1d5db"/>
    <circle cx="48" cy="45" r="6" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="48" cy="45" r="2.2" fill="#d1d5db"/>
    <rect x="55" y="35" width="4" height="3" rx="1" fill="#fde047"/>`),
  p('taxi', '택시', '탈것', '#facc15', `
    <rect x="25" y="12" width="14" height="6" rx="2" fill="#fef08a" stroke="${O}" stroke-width="2"/>
    <path d="M8 36 L14 22 Q16 18 21 18 L43 18 Q48 18 50 22 L56 36 L58 46 L6 46 Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M17 32 L20 23 L31 23 L31 32 Z M34 23 L44 23 L47 32 L34 32 Z" fill="#bfdbfe" stroke="${O}" stroke-width="1.8"/>
    <rect x="6" y="37" width="52" height="4" fill="${O}"/><rect x="10" y="38" width="5" height="2" fill="#fff"/><rect x="20" y="38" width="5" height="2" fill="#fff"/><rect x="30" y="38" width="5" height="2" fill="#fff"/><rect x="40" y="38" width="5" height="2" fill="#fff"/><rect x="50" y="38" width="5" height="2" fill="#fff"/>
    <circle cx="17" cy="47" r="5.5" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="47" cy="47" r="5.5" fill="#374151" stroke="${O}" stroke-width="2.5"/>`),
  p('bus', '이층버스', '탈것', '#dc2626', `
    <rect x="8" y="10" width="48" height="38" rx="6" fill="#dc2626" stroke="${O}" stroke-width="2.5"/>
    <rect x="12" y="15" width="40" height="9" rx="2" fill="#bfdbfe" stroke="${O}" stroke-width="1.8"/>
    <rect x="12" y="29" width="40" height="9" rx="2" fill="#bfdbfe" stroke="${O}" stroke-width="1.8"/>
    <path d="M22 15 V24 M32 15 V24 M42 15 V24 M22 29 V38 M32 29 V38 M42 29 V38" stroke="${O}" stroke-width="1.5"/>
    <circle cx="18" cy="49" r="5" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="46" cy="49" r="5" fill="#374151" stroke="${O}" stroke-width="2.5"/>`),
  p('train', '증기기관차', '탈것', '#16a34a', `
    <rect x="34" y="14" width="20" height="24" rx="3" fill="#15803d" stroke="${O}" stroke-width="2.5"/>
    <rect x="38" y="18" width="12" height="8" rx="1.5" fill="#fde68a" stroke="${O}" stroke-width="1.8"/>
    <rect x="8" y="24" width="30" height="16" rx="7" fill="#16a34a" stroke="${O}" stroke-width="2.5"/>
    <rect x="13" y="10" width="7" height="15" fill="#374151" stroke="${O}" stroke-width="2.5"/>
    <circle cx="16" cy="6" r="4" fill="#e5e7eb" opacity=".9"/><circle cx="23" cy="4" r="3" fill="#e5e7eb" opacity=".7"/>
    <rect x="4" y="38" width="54" height="5" rx="2" fill="#b91c1c" stroke="${O}" stroke-width="2"/>
    <circle cx="15" cy="47" r="6" fill="#facc15" stroke="${O}" stroke-width="2.5"/><circle cx="31" cy="47" r="6" fill="#facc15" stroke="${O}" stroke-width="2.5"/><circle cx="47" cy="47" r="6" fill="#facc15" stroke="${O}" stroke-width="2.5"/>`),
  p('tank', '탱크', '탈것', '#65a30d', `
    <rect x="34" y="20" width="26" height="5" rx="2" fill="#4d7c0f" stroke="${O}" stroke-width="2.2"/>
    <path d="M18 18 Q20 12 32 12 Q42 12 44 18 L46 28 L16 28 Z" fill="#65a30d" stroke="${O}" stroke-width="2.5"/>
    <path d="M8 30 L56 30 L52 40 L12 40 Z" fill="#4d7c0f" stroke="${O}" stroke-width="2.5"/>
    <rect x="6" y="40" width="52" height="11" rx="5.5" fill="#374151" stroke="${O}" stroke-width="2.5"/>
    <circle cx="14" cy="45.5" r="3" fill="#9ca3af"/><circle cx="24" cy="45.5" r="3" fill="#9ca3af"/><circle cx="34" cy="45.5" r="3" fill="#9ca3af"/><circle cx="44" cy="45.5" r="3" fill="#9ca3af"/><circle cx="52" cy="45.5" r="2.5" fill="#9ca3af"/>
    <circle cx="28" cy="18" r="2" fill="#fef08a"/>`),
  p('bike', '오토바이', '탈것', '#f97316', `
    <circle cx="14" cy="44" r="10" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="50" cy="44" r="10" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="14" cy="44" r="5" fill="#9ca3af"/><circle cx="50" cy="44" r="5" fill="#9ca3af"/>
    <circle cx="14" cy="44" r="2.5" fill="#9ca3af"/><circle cx="50" cy="44" r="2.5" fill="#9ca3af"/>
    <path d="M14 44 L26 30 L40 30 L50 44" fill="none" stroke="#d1d5db" stroke-width="3.5"/>
    <path d="M18 32 Q24 18 38 20 L48 24 L46 34 L22 36 Z" fill="#f97316" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M44 22 L48 14 L54 14" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M18 24 L30 22" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`),
  p('plane', '비행기', '하늘', '#3b82f6', `
    <path d="M30 6 Q34 6 34 14 L34 26 L58 38 L58 43 L34 36 L34 50 L42 56 L42 59 L32 56 L22 59 L22 56 L30 50 L30 36 L6 43 L6 38 L30 26 L30 14 Q30 6 32 6 Z" fill="#3b82f6" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 9 Q33.5 10 33.5 15 L30.5 15 Q30.5 10 32 9Z" fill="#bfdbfe"/>
    <path d="M10 40 L28 33" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/><path d="M54 40 L36 33" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>`),
  p('heli', '헬리콥터', '하늘', '#0ea5e9', `
    <rect x="6" y="9" width="44" height="4" rx="2" fill="#374151" stroke="${O}" stroke-width="1.5"/>
    <rect x="25" y="12" width="4" height="7" fill="#374151"/>
    <path d="M12 30 Q12 18 28 18 Q42 18 44 30 Q44 40 30 42 L16 42 Q12 40 12 30Z" fill="#0ea5e9" stroke="${O}" stroke-width="2.5"/>
    <path d="M16 28 Q17 22 26 22 L26 32 L16 32 Z" fill="#e0f2fe" stroke="${O}" stroke-width="1.8"/>
    <path d="M43 28 L58 24 L60 30 L44 34" fill="#0284c7" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M58 20 L58 34" stroke="#374151" stroke-width="2.5"/>
    <path d="M14 50 L44 50 M20 42 L18 50 M38 42 L40 50" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`),
  p('balloon', '열기구', '하늘', '#a855f7', `
    <path d="M32 4 C14 4 8 18 12 28 C15 36 24 42 26 46 L38 46 C40 42 49 36 52 28 C56 18 50 4 32 4Z" fill="#a855f7" stroke="${O}" stroke-width="2.5"/>
    <path d="M32 4 C24 10 22 30 27 46 M32 4 C40 10 42 30 37 46" fill="none" stroke="#f0abfc" stroke-width="2.5"/>
    <path d="M13 22 Q32 28 51 22" fill="none" stroke="#fde047" stroke-width="3"/>
    <path d="M27 46 L26 52 M37 46 L38 52" stroke="${O}" stroke-width="1.8"/>
    <rect x="24" y="51" width="16" height="9" rx="2" fill="#a16207" stroke="${O}" stroke-width="2.2"/>`),
  p('rocket', '로켓', '하늘', '#f43f5e', `
    <path d="M32 3 Q46 14 44 38 L20 38 Q18 14 32 3Z" fill="#f1f5f9" stroke="${O}" stroke-width="2.5"/>
    <path d="M32 3 Q40 9 42 16 L22 16 Q24 9 32 3Z" fill="#f43f5e" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="25" r="5" fill="#7dd3fc" stroke="${O}" stroke-width="2.2"/>
    <path d="M20 30 L10 44 L20 42Z M44 30 L54 44 L44 42Z" fill="#f43f5e" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M24 38 L26 44 L38 44 L40 38" fill="#64748b" stroke="${O}" stroke-width="2"/>
    <path d="M27 45 Q32 60 37 45Z" fill="#fb923c"/><path d="M29.5 45 Q32 54 34.5 45Z" fill="#fde047"/>`),
  p('ufo', 'UFO', '하늘', '#14b8a6', `
    <path d="M20 26 Q20 12 32 12 Q44 12 44 26Z" fill="#a5f3fc" stroke="${O}" stroke-width="2.5" opacity=".95"/>
    <circle cx="32" cy="21" r="4" fill="#4ade80" stroke="${O}" stroke-width="1.6"/><circle cx="30.5" cy="20" r="1" fill="${O}"/><circle cx="33.5" cy="20" r="1" fill="${O}"/>
    <ellipse cx="32" cy="30" rx="27" ry="9" fill="#14b8a6" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="28" rx="18" ry="4" fill="#5eead4"/>
    <circle cx="14" cy="31" r="2.2" fill="#fde047"/><circle cx="24" cy="34" r="2.2" fill="#fde047"/><circle cx="40" cy="34" r="2.2" fill="#fde047"/><circle cx="50" cy="31" r="2.2" fill="#fde047"/>
    <path d="M22 39 L16 56 L48 56 L42 39Z" fill="#fef9c3" opacity=".55"/>`),
  p('ship', '여객선', '바다', '#1d4ed8', `
    <rect x="22" y="10" width="8" height="12" fill="#ef4444" stroke="${O}" stroke-width="2.2"/><rect x="34" y="10" width="8" height="12" fill="#ef4444" stroke="${O}" stroke-width="2.2"/>
    <rect x="22" y="10" width="8" height="3" fill="${O}"/><rect x="34" y="10" width="8" height="3" fill="${O}"/>
    <rect x="14" y="21" width="36" height="12" rx="2" fill="#f8fafc" stroke="${O}" stroke-width="2.2"/>
    <circle cx="21" cy="27" r="2" fill="#60a5fa"/><circle cx="28" cy="27" r="2" fill="#60a5fa"/><circle cx="35" cy="27" r="2" fill="#60a5fa"/><circle cx="42" cy="27" r="2" fill="#60a5fa"/>
    <path d="M4 33 L60 33 L52 48 L12 48Z" fill="#1d4ed8" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M4 54 Q12 50 20 54 T36 54 T52 54 T64 54" fill="none" stroke="#38bdf8" stroke-width="3"/>`),
  p('sub', '잠수함', '바다', '#eab308', `
    <rect x="26" y="12" width="12" height="12" rx="3" fill="#eab308" stroke="${O}" stroke-width="2.5"/>
    <path d="M32 12 L32 6 L38 6" stroke="${O}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <rect x="6" y="22" width="50" height="22" rx="11" fill="#eab308" stroke="${O}" stroke-width="2.5"/>
    <circle cx="20" cy="33" r="4" fill="#7dd3fc" stroke="${O}" stroke-width="2"/><circle cx="32" cy="33" r="4" fill="#7dd3fc" stroke="${O}" stroke-width="2"/><circle cx="44" cy="33" r="4" fill="#7dd3fc" stroke="${O}" stroke-width="2"/>
    <path d="M56 28 L62 24 L62 42 L56 38" fill="#ca8a04" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="8" cy="18" r="2" fill="#bae6fd"/><circle cx="12" cy="12" r="3" fill="#bae6fd"/>`),
  p('whale', '고래', '바다', '#0284c7', `
    <path d="M6 36 Q6 18 28 18 Q46 18 50 32 L58 24 Q62 26 60 32 L56 38 L60 46 Q56 48 52 42 Q46 52 28 52 Q6 52 6 36Z" fill="#0284c7" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 40 Q20 50 40 46" fill="#bae6fd" stroke="none"/>
    <circle cx="18" cy="32" r="2.8" fill="${O}"/><circle cx="19" cy="31" r="1" fill="#fff"/>
    <path d="M24 18 Q22 10 18 8 M24 18 Q26 10 30 8" stroke="#7dd3fc" stroke-width="2.5" fill="none" stroke-linecap="round"/>`),
  p('robot', '로봇', '로봇', '#94a3b8', `
    <path d="M32 4 V10" stroke="${O}" stroke-width="2.5"/><circle cx="32" cy="4" r="3" fill="#f43f5e" stroke="${O}" stroke-width="1.8"/>
    <rect x="16" y="10" width="32" height="20" rx="5" fill="#cbd5e1" stroke="${O}" stroke-width="2.5"/>
    <rect x="21" y="15" width="22" height="9" rx="4" fill="#0f172a"/><circle cx="27" cy="19.5" r="2.5" fill="#22d3ee"/><circle cx="37" cy="19.5" r="2.5" fill="#22d3ee"/>
    <rect x="14" y="32" width="36" height="20" rx="4" fill="#94a3b8" stroke="${O}" stroke-width="2.5"/>
    <rect x="24" y="37" width="16" height="8" rx="2" fill="#fbbf24" stroke="${O}" stroke-width="1.6"/>
    <rect x="6" y="33" width="7" height="15" rx="3.5" fill="#cbd5e1" stroke="${O}" stroke-width="2.2"/><rect x="51" y="33" width="7" height="15" rx="3.5" fill="#cbd5e1" stroke="${O}" stroke-width="2.2"/>
    <rect x="18" y="52" width="9" height="7" fill="#64748b" stroke="${O}" stroke-width="2"/><rect x="37" y="52" width="9" height="7" fill="#64748b" stroke="${O}" stroke-width="2"/>`),
  p('mecha', '거대 메카', '로봇', '#6366f1', `
    <path d="M24 6 L40 6 L44 16 L20 16Z" fill="#818cf8" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M26 6 L22 0 M38 6 L42 0" stroke="${O}" stroke-width="2.5"/>
    <rect x="25" y="9" width="14" height="4" fill="#fde047"/>
    <path d="M12 18 L52 18 L48 38 L16 38Z" fill="#6366f1" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M28 22 L36 22 L34 30 L30 30Z" fill="#22d3ee" stroke="${O}" stroke-width="1.6"/>
    <rect x="3" y="18" width="10" height="18" rx="3" fill="#4338ca" stroke="${O}" stroke-width="2.2"/><rect x="51" y="18" width="10" height="18" rx="3" fill="#4338ca" stroke="${O}" stroke-width="2.2"/>
    <path d="M18 38 L16 60 L28 60 L30 38Z M34 38 L36 60 L48 60 L46 38Z" fill="#818cf8" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>`),
  p('cat', '고양이', '동물', '#fb923c', `
    <path d="M14 22 L12 6 L26 14Z M50 22 L52 6 L38 14Z" fill="#fb923c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M16 12 L17 18 L22 15Z M48 12 L47 18 L42 15Z" fill="#fecaca"/>
    <ellipse cx="32" cy="28" rx="20" ry="16" fill="#fb923c" stroke="${O}" stroke-width="2.5"/>
    <path d="M24 16 L26 22 M32 14 V20 M40 16 L38 22" stroke="#c2410c" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="25" cy="28" rx="3" ry="4" fill="${O}"/><ellipse cx="39" cy="28" rx="3" ry="4" fill="${O}"/><circle cx="26" cy="27" r="1" fill="#fff"/><circle cx="40" cy="27" r="1" fill="#fff"/>
    <path d="M30 34 L34 34 L32 36Z" fill="#f43f5e"/><path d="M32 36 Q29 39 27 37 M32 36 Q35 39 37 37" stroke="${O}" stroke-width="1.6" fill="none"/>
    <path d="M14 33 L4 31 M14 36 L5 38 M50 33 L60 31 M50 36 L59 38" stroke="${O}" stroke-width="1.4"/>
    <path d="M18 42 Q32 50 46 42 L48 58 L16 58Z" fill="#fdba74" stroke="${O}" stroke-width="2.5"/>`),
  p('dog', '강아지', '동물', '#a16207', `
    <path d="M12 12 Q6 16 8 34 Q12 36 16 30 L18 16Z M52 12 Q58 16 56 34 Q52 36 48 30 L46 16Z" fill="#78350f" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="26" rx="17" ry="16" fill="#ca8a04" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="33" rx="9" ry="7" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <ellipse cx="32" cy="29" rx="4" ry="3" fill="${O}"/>
    <circle cx="25" cy="22" r="2.6" fill="${O}"/><circle cx="39" cy="22" r="2.6" fill="${O}"/><circle cx="26" cy="21" r=".9" fill="#fff"/><circle cx="40" cy="21" r=".9" fill="#fff"/>
    <path d="M32 36 Q32 41 35 40" stroke="#f43f5e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M18 44 Q32 50 46 44 L46 58 L18 58Z" fill="#ca8a04" stroke="${O}" stroke-width="2.5"/>
    <rect x="18" y="42" width="28" height="4" rx="2" fill="#ef4444" stroke="${O}" stroke-width="1.6"/><circle cx="32" cy="48" r="2.5" fill="#fde047" stroke="${O}" stroke-width="1.2"/>`),
  p('penguin', '펭귄', '동물', '#334155', `
    <ellipse cx="32" cy="36" rx="20" ry="24" fill="#1e293b" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="40" rx="13" ry="18" fill="#f8fafc"/>
    <ellipse cx="32" cy="20" rx="14" ry="12" fill="#f8fafc"/>
    <circle cx="26" cy="20" r="2.6" fill="${O}"/><circle cx="38" cy="20" r="2.6" fill="${O}"/><circle cx="27" cy="19" r=".9" fill="#fff"/><circle cx="39" cy="19" r=".9" fill="#fff"/>
    <path d="M28 25 L36 25 L32 30Z" fill="#f59e0b" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M12 32 Q4 42 10 48 L14 40Z M52 32 Q60 42 54 48 L50 40Z" fill="#1e293b" stroke="${O}" stroke-width="2.2"/>
    <ellipse cx="24" cy="59" rx="6" ry="3" fill="#f59e0b" stroke="${O}" stroke-width="1.8"/><ellipse cx="40" cy="59" rx="6" ry="3" fill="#f59e0b" stroke="${O}" stroke-width="1.8"/>`),
  p('rabbit', '토끼', '동물', '#f9a8d4', `
    <ellipse cx="24" cy="14" rx="5" ry="13" fill="#fdf2f8" stroke="${O}" stroke-width="2.5"/><ellipse cx="40" cy="14" rx="5" ry="13" fill="#fdf2f8" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="24" cy="14" rx="2.2" ry="9" fill="#f9a8d4"/><ellipse cx="40" cy="14" rx="2.2" ry="9" fill="#f9a8d4"/>
    <ellipse cx="32" cy="34" rx="16" ry="14" fill="#fdf2f8" stroke="${O}" stroke-width="2.5"/>
    <circle cx="26" cy="32" r="2.5" fill="${O}"/><circle cx="38" cy="32" r="2.5" fill="${O}"/>
    <ellipse cx="22" cy="38" rx="3" ry="2" fill="#fbcfe8"/><ellipse cx="42" cy="38" rx="3" ry="2" fill="#fbcfe8"/>
    <path d="M30 37 L34 37 L32 39Z" fill="#ec4899"/>
    <ellipse cx="32" cy="54" rx="14" ry="7" fill="#fdf2f8" stroke="${O}" stroke-width="2.5"/>`),
  p('fox', '여우', '동물', '#ea580c', `
    <path d="M10 8 L22 22 L14 30Z M54 8 L42 22 L50 30Z" fill="#ea580c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10 22 Q12 14 32 14 Q52 14 54 22 L50 34 L32 48 L14 34Z" fill="#ea580c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M14 30 L32 48 L50 30 Q40 32 32 40 Q24 32 14 30Z" fill="#fff7ed"/>
    <circle cx="32" cy="46" r="3" fill="${O}"/>
    <path d="M22 26 L28 28 M42 26 L36 28" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <path d="M44 50 Q60 46 58 58 Q50 62 40 56Z" fill="#ea580c" stroke="${O}" stroke-width="2.2"/><path d="M54 58 Q58 56 58 58 Q54 61 52 60Z" fill="#fff"/>
    <ellipse cx="32" cy="56" rx="10" ry="5" fill="#ea580c" stroke="${O}" stroke-width="2.2"/>`),
  p('dragon', '아기 드래곤', '판타지', '#22c55e', `
    <path d="M8 22 Q2 10 12 6 Q14 16 20 20Z M56 22 Q62 10 52 6 Q50 16 44 20Z" fill="#a855f7" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M24 10 L26 4 L29 10 M35 10 L38 4 L40 10" fill="#fde047" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="32" cy="22" rx="16" ry="13" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="27" rx="8" ry="5" fill="#bbf7d0" stroke="${O}" stroke-width="1.6"/><circle cx="29" cy="27" r="1.1" fill="${O}"/><circle cx="35" cy="27" r="1.1" fill="${O}"/>
    <ellipse cx="25" cy="19" rx="3" ry="3.6" fill="#fff" stroke="${O}" stroke-width="1.6"/><ellipse cx="39" cy="19" rx="3" ry="3.6" fill="#fff" stroke="${O}" stroke-width="1.6"/><circle cx="25.6" cy="19.5" r="1.8" fill="${O}"/><circle cx="39.6" cy="19.5" r="1.8" fill="${O}"/>
    <ellipse cx="32" cy="46" rx="15" ry="13" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="48" rx="8" ry="9" fill="#fef08a" stroke="${O}" stroke-width="1.6"/>
    <path d="M44 52 Q58 54 58 44 L54 46" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M44 52 Q58 54 58 44" fill="none" stroke="#22c55e" stroke-width="2.6" stroke-linecap="round"/>`),
  p('unicorn', '유니콘', '판타지', '#e879f9', `
    <path d="M30 2 L34 18 L26 18Z" fill="#fde047" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M14 26 Q14 14 30 14 Q48 14 48 30 L46 44 Q40 50 34 46 L30 36 Q22 38 16 34Z" fill="#fdf4ff" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M44 16 Q56 18 54 30 Q60 36 52 44 Q50 34 46 30Z" fill="#e879f9" stroke="${O}" stroke-width="2"/><path d="M48 22 Q56 28 50 36" fill="none" stroke="#67e8f9" stroke-width="3"/>
    <circle cx="26" cy="24" r="2.6" fill="${O}"/><circle cx="27" cy="23" r=".9" fill="#fff"/>
    <ellipse cx="19" cy="31" rx="2" ry="1.4" fill="#f0abfc"/>
    <path d="M18 44 Q32 50 50 44 L48 60 L20 60Z" fill="#fdf4ff" stroke="${O}" stroke-width="2.5"/>`),
  p('ghost', '유령', '판타지', '#e2e8f0', `
    <path d="M12 30 Q12 6 32 6 Q52 6 52 30 L52 56 L46 50 L40 56 L34 50 L28 56 L22 50 L16 56 L12 52Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="24" cy="26" rx="4" ry="5.5" fill="${O}"/><ellipse cx="40" cy="26" rx="4" ry="5.5" fill="${O}"/><circle cx="25" cy="24" r="1.4" fill="#fff"/><circle cx="41" cy="24" r="1.4" fill="#fff"/>
    <ellipse cx="32" cy="38" rx="4" ry="5" fill="${O}"/>
    <ellipse cx="18" cy="34" rx="3" ry="2" fill="#fbcfe8"/><ellipse cx="46" cy="34" rx="3" ry="2" fill="#fbcfe8"/>`),
  p('wizard', '마법사', '판타지', '#4f46e5', `
    <path d="M32 2 L46 30 L18 30Z" fill="#4f46e5" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30 12 L31 15 L34 15 L31.5 17 L32.5 20 L30 18 L27.5 20 L28.5 17 L26 15 L29 15Z" fill="#fde047"/>
    <ellipse cx="32" cy="31" rx="20" ry="4" fill="#4338ca" stroke="${O}" stroke-width="2.2"/>
    <circle cx="32" cy="38" r="8" fill="#fde2c4" stroke="${O}" stroke-width="2.2"/><circle cx="29" cy="37" r="1.3" fill="${O}"/><circle cx="35" cy="37" r="1.3" fill="${O}"/>
    <path d="M24 42 Q32 60 40 42 Q36 46 32 46 Q28 46 24 42Z" fill="#f1f5f9" stroke="${O}" stroke-width="2"/>
    <path d="M18 46 L46 46 L50 60 L14 60Z" fill="#4f46e5" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M52 30 L52 60" stroke="#92400e" stroke-width="3"/><circle cx="52" cy="28" r="4" fill="#22d3ee" stroke="${O}" stroke-width="1.8"/>`),
  p('knight', '기사', '피규어', '#64748b', `
    <path d="M18 24 Q18 8 32 8 Q46 8 46 24 L46 34 L18 34Z" fill="#cbd5e1" stroke="${O}" stroke-width="2.5"/>
    <path d="M32 8 Q36 0 44 2 Q40 6 36 10" fill="#ef4444" stroke="${O}" stroke-width="2"/>
    <rect x="22" y="20" width="20" height="4" rx="1" fill="${O}"/>
    <path d="M32 24 V34" stroke="${O}" stroke-width="2"/>
    <path d="M14 36 L50 36 L48 58 L16 58Z" fill="#94a3b8" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 38 L40 38 L40 48 Q32 56 24 48Z" fill="#2563eb" stroke="${O}" stroke-width="2"/><path d="M32 40 V52 M27 45 H37" stroke="#fde047" stroke-width="2.5"/>`),
  p('king', '왕관', '피규어', '#f59e0b', `
    <path d="M8 18 L18 34 L26 12 L32 30 L38 12 L46 34 L56 18 L52 48 L12 48Z" fill="#f59e0b" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="8" cy="16" r="3.5" fill="#fde047" stroke="${O}" stroke-width="1.8"/><circle cx="26" cy="10" r="3.5" fill="#fde047" stroke="${O}" stroke-width="1.8"/><circle cx="38" cy="10" r="3.5" fill="#fde047" stroke="${O}" stroke-width="1.8"/><circle cx="56" cy="16" r="3.5" fill="#fde047" stroke="${O}" stroke-width="1.8"/>
    <rect x="10" y="46" width="44" height="10" rx="3" fill="#d97706" stroke="${O}" stroke-width="2.5"/>
    <circle cx="22" cy="51" r="2.6" fill="#ef4444"/><circle cx="32" cy="51" r="2.6" fill="#3b82f6"/><circle cx="42" cy="51" r="2.6" fill="#22c55e"/>`),
  p('tophat', '신사 모자', '피규어', '#111827', `
    <rect x="16" y="8" width="32" height="36" rx="3" fill="#1f2937" stroke="${O}" stroke-width="2.5"/>
    <rect x="16" y="32" width="32" height="6" fill="#dc2626" stroke="${O}" stroke-width="1.8"/>
    <path d="M20 12 V30" stroke="#4b5563" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="32" cy="46" rx="28" ry="8" fill="#1f2937" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="44" rx="16" ry="3" fill="#111827"/>`),
  p('dino', '공룡', '동물', '#84cc16', `
    <path d="M10 58 L14 40 Q8 30 14 22 Q20 12 34 12 Q48 12 50 22 L50 28 L40 30 L42 40 L54 50 Q60 56 52 58 L40 52 L36 58Z" fill="#84cc16" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18 14 L20 6 L24 12 L28 4 L32 11 L36 5 L38 12" fill="#facc15" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="38" cy="19" r="3" fill="#fff" stroke="${O}" stroke-width="1.6"/><circle cx="39" cy="19" r="1.6" fill="${O}"/>
    <path d="M40 26 L48 25" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <path d="M16 36 Q24 42 34 36" fill="none" stroke="#d9f99d" stroke-width="3"/>`),
  p('duck', '오리', '동물', '#facc15', `
    <circle cx="26" cy="18" r="12" fill="#facc15" stroke="${O}" stroke-width="2.5"/>
    <path d="M36 18 L50 20 L36 24Z" fill="#f97316" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="28" cy="15" r="2.4" fill="${O}"/>
    <path d="M8 42 Q8 28 24 28 L44 30 Q58 32 56 44 Q52 56 32 56 Q8 56 8 42Z" fill="#facc15" stroke="${O}" stroke-width="2.5"/>
    <path d="M20 38 Q30 50 44 40" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>`),
  p('firetruck', '소방차', '탈것', '#dc2626', `
    <rect x="30" y="10" width="26" height="4" rx="2" fill="#e5e7eb" stroke="${O}" stroke-width="1.8"/>
    <path d="M34 10 L52 10 M38 8 V14 M44 8 V14 M50 8 V14" stroke="${O}" stroke-width="1.5"/>
    <path d="M4 26 L30 26 L30 18 L44 18 Q52 18 56 26 L60 30 L60 46 L4 46 Z" fill="#dc2626" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M34 22 L44 22 Q49 22 52 28 L34 28 Z" fill="#bfdbfe" stroke="${O}" stroke-width="1.8"/>
    <rect x="8" y="30" width="20" height="8" rx="1.5" fill="#fca5a5" stroke="${O}" stroke-width="1.6"/>
    <rect x="34" y="16" width="6" height="3" rx="1" fill="#60a5fa"/>
    <rect x="4" y="38" width="56" height="3" fill="#facc15"/>
    <circle cx="15" cy="47" r="6" fill="#374151" stroke="${O}" stroke-width="2.5"/><circle cx="47" cy="47" r="6" fill="#374151" stroke="${O}" stroke-width="2.5"/>
    <circle cx="15" cy="47" r="2.2" fill="#d1d5db"/><circle cx="47" cy="47" r="2.2" fill="#d1d5db"/>`),
  p('pirate', '해적선', '바다', '#92400e', `
    <path d="M32 4 V40" stroke="${O}" stroke-width="3"/>
    <path d="M32 6 Q50 12 32 22 Z" fill="#111827" stroke="${O}" stroke-width="2"/>
    <circle cx="38" cy="13" r="2.4" fill="#f8fafc"/><path d="M35.5 16.5 L40.5 16.5" stroke="#f8fafc" stroke-width="1.4"/>
    <path d="M32 22 Q14 26 16 38 L32 38 Z" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <path d="M6 40 L58 40 L50 54 L14 54 Z" fill="#92400e" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10 46 L54 46" stroke="#fbbf24" stroke-width="2"/>
    <circle cx="20" cy="50" r="1.8" fill="${O}"/><circle cx="32" cy="50" r="1.8" fill="${O}"/><circle cx="44" cy="50" r="1.8" fill="${O}"/>
    <path d="M2 59 Q10 55 18 59 T34 59 T50 59 T64 59" fill="none" stroke="#38bdf8" stroke-width="3"/>`),
  p('astronaut', '우주비행사', '피규어', '#e2e8f0', `
    <rect x="12" y="30" width="8" height="16" rx="3" fill="#94a3b8" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="20" r="15" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <path d="M21 18 Q21 11 32 11 Q43 11 43 18 Q43 27 32 27 Q21 27 21 18Z" fill="#1e3a8a" stroke="${O}" stroke-width="2"/>
    <path d="M25 15 Q28 12 32 13" stroke="#93c5fd" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M18 36 Q18 32 24 32 L40 32 Q46 32 46 36 L46 54 L18 54 Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <rect x="27" y="37" width="10" height="7" rx="1.5" fill="#ef4444" stroke="${O}" stroke-width="1.5"/>
    <circle cx="29.5" cy="40.5" r="1.2" fill="#fde047"/><circle cx="34.5" cy="40.5" r="1.2" fill="#22d3ee"/>
    <rect x="20" y="54" width="9" height="6" rx="2" fill="#cbd5e1" stroke="${O}" stroke-width="2"/><rect x="35" y="54" width="9" height="6" rx="2" fill="#cbd5e1" stroke="${O}" stroke-width="2"/>`),
  p('ninja', '닌자', '피규어', '#1f2937', `
    <circle cx="32" cy="22" r="14" fill="#1f2937" stroke="${O}" stroke-width="2.5"/>
    <rect x="19" y="18" width="26" height="8" rx="3" fill="#fde2c4" stroke="${O}" stroke-width="1.6"/>
    <path d="M23 22 L29 21 M35 21 L41 22" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M18 15 L46 15" stroke="#dc2626" stroke-width="4"/>
    <path d="M46 15 Q54 12 58 18 M46 16 Q52 20 56 26" stroke="#dc2626" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M18 38 Q18 34 26 34 L38 34 Q46 34 46 38 L48 58 L16 58 Z" fill="#1f2937" stroke="${O}" stroke-width="2.5"/>
    <path d="M20 44 L44 44" stroke="#dc2626" stroke-width="3"/>
    <path d="M44 30 L56 54" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/><path d="M42 27 L47 33" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>`),
  p('panda', '판다', '동물', '#f8fafc', `
    <circle cx="16" cy="12" r="7" fill="#111827" stroke="${O}" stroke-width="2"/><circle cx="48" cy="12" r="7" fill="#111827" stroke="${O}" stroke-width="2"/>
    <ellipse cx="32" cy="26" rx="20" ry="17" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="23" cy="25" rx="5.5" ry="7" fill="#111827" transform="rotate(-20 23 25)"/><ellipse cx="41" cy="25" rx="5.5" ry="7" fill="#111827" transform="rotate(20 41 25)"/>
    <circle cx="24" cy="25" r="2" fill="#fff"/><circle cx="40" cy="25" r="2" fill="#fff"/>
    <ellipse cx="32" cy="33" rx="3.5" ry="2.5" fill="#111827"/>
    <path d="M28 37 Q32 40 36 37" stroke="${O}" stroke-width="1.6" fill="none"/>
    <path d="M14 46 Q32 38 50 46 L50 58 L14 58 Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="18" cy="52" rx="5" ry="7" fill="#111827"/><ellipse cx="46" cy="52" rx="5" ry="7" fill="#111827"/>
    <path d="M50 30 L58 26 M54 22 L58 30" stroke="#22c55e" stroke-width="3" stroke-linecap="round"/>`),
  p('giraffe', '기린', '동물', '#f59e0b', `
    <path d="M26 6 L26 2 M34 6 L34 2" stroke="${O}" stroke-width="2.5"/><circle cx="26" cy="2" r="2" fill="#92400e"/><circle cx="34" cy="2" r="2" fill="#92400e"/>
    <ellipse cx="30" cy="12" rx="10" ry="7" fill="#fbbf24" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="34" cy="15" rx="6" ry="4" fill="#fde68a" stroke="${O}" stroke-width="1.6"/>
    <circle cx="27" cy="10" r="1.8" fill="${O}"/>
    <path d="M24 16 L22 44 L36 44 L34 17" fill="#fbbf24" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="27" cy="24" r="2.5" fill="#b45309"/><circle cx="31" cy="32" r="2.2" fill="#b45309"/><circle cx="26" cy="38" r="2.4" fill="#b45309"/>
    <ellipse cx="34" cy="46" rx="18" ry="9" fill="#fbbf24" stroke="${O}" stroke-width="2.5"/>
    <circle cx="30" cy="45" r="2.5" fill="#b45309"/><circle cx="40" cy="44" r="2.5" fill="#b45309"/><circle cx="44" cy="49" r="2" fill="#b45309"/>
    <path d="M20 52 V61 M28 54 V61 M40 54 V61 M48 52 V61" stroke="${O}" stroke-width="3.5" stroke-linecap="round"/>`),
  p('turtle', '거북이', '동물', '#16a34a', `
    <ellipse cx="54" cy="38" rx="7" ry="6" fill="#86efac" stroke="${O}" stroke-width="2.2"/><circle cx="56" cy="36" r="1.5" fill="${O}"/>
    <ellipse cx="14" cy="50" rx="5" ry="4" fill="#86efac" stroke="${O}" stroke-width="2"/><ellipse cx="46" cy="52" rx="5" ry="4" fill="#86efac" stroke="${O}" stroke-width="2"/>
    <path d="M6 44 Q6 18 30 18 Q52 18 52 44 Z" fill="#16a34a" stroke="${O}" stroke-width="2.5"/>
    <path d="M18 26 L30 22 L42 26 L44 38 L30 42 L16 38 Z" fill="#22c55e" stroke="#14532d" stroke-width="2"/>
    <path d="M30 22 V42 M16 38 L6 44 M44 38 L52 44 M18 26 L10 30 M42 26 L50 30" stroke="#14532d" stroke-width="1.8"/>
    <path d="M4 44 L54 44" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`),
  p('slime', '젤리 슬라임', '판타지', '#38bdf8', `
    <path d="M8 54 Q6 30 20 20 Q32 10 44 20 Q58 30 56 54 Z" fill="#38bdf8" stroke="${O}" stroke-width="2.5" opacity=".95"/>
    <path d="M18 26 Q24 18 32 18" stroke="#e0f2fe" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="25" cy="36" rx="3.5" ry="5" fill="${O}"/><ellipse cx="39" cy="36" rx="3.5" ry="5" fill="${O}"/>
    <circle cx="26" cy="34" r="1.3" fill="#fff"/><circle cx="40" cy="34" r="1.3" fill="#fff"/>
    <path d="M27 45 Q32 49 37 45" stroke="${O}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="18" cy="43" rx="3" ry="2" fill="#f9a8d4"/><ellipse cx="46" cy="43" rx="3" ry="2" fill="#f9a8d4"/>
    <path d="M6 54 L58 54" stroke="${O}" stroke-width="2.5" stroke-linecap="round"/>`),
  p('kimbapsaur', '김바보 다이노사우로', '브레인롯', '#15803d', `
    <path d="M50 20 Q60 22 58 32 L48 34" fill="#15803d" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="54" cy="26" r="1.8" fill="#fff"/><circle cx="54.5" cy="26.3" r="0.9" fill="${O}"/>
    <path d="M57 31 L52 31" stroke="${O}" stroke-width="1.6"/>
    <ellipse cx="30" cy="34" rx="22" ry="16" fill="#14532d" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="30" cy="34" rx="16" ry="11" fill="#f8fafc" stroke="${O}" stroke-width="1.6"/>
    <circle cx="25" cy="31" r="3" fill="#f97316"/><circle cx="34" cy="30" r="3" fill="#facc15"/><circle cx="30" cy="38" r="3" fill="#22c55e"/><circle cx="37" cy="37" r="2.5" fill="#ec4899"/><circle cx="23" cy="38" r="2.5" fill="#a16207"/>
    <path d="M10 26 L4 20 L12 22 Z M8 34 L1 34 L8 38 Z" fill="#14532d" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M18 48 L16 58 M28 50 V58 M38 49 L40 58" stroke="${O}" stroke-width="4" stroke-linecap="round"/><path d="M18 48 L16 58 M28 50 V58 M38 49 L40 58" stroke="#15803d" stroke-width="2" stroke-linecap="round"/>`),
  p('fanowl', '부엉부엉 바람바람', '브레인롯', '#94a3b8', `
    <path d="M30 44 L30 54 M22 58 L38 58" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="30" cy="26" r="20" fill="#cbd5e1" stroke="${O}" stroke-width="2.5"/>
    <circle cx="30" cy="26" r="15" fill="none" stroke="#64748b" stroke-width="1.4"/>
    <path d="M30 26 L30 9 Q38 12 34 22Z M30 26 L46 32 Q42 39 34 30Z M30 26 L16 36 Q12 28 24 26Z" fill="#7dd3fc" stroke="${O}" stroke-width="1.5" opacity=".85"/>
    <path d="M14 12 L10 2 L20 8 Z M46 12 L50 2 L40 8 Z" fill="#a16207" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="22" cy="20" r="6" fill="#fef08a" stroke="${O}" stroke-width="2"/><circle cx="38" cy="20" r="6" fill="#fef08a" stroke="${O}" stroke-width="2"/>
    <circle cx="22" cy="20" r="2.8" fill="${O}"/><circle cx="38" cy="20" r="2.8" fill="${O}"/>
    <path d="M28 25 L32 25 L30 29Z" fill="#f97316" stroke="${O}" stroke-width="1.2"/>
    <circle cx="30" cy="26" r="3" fill="#475569" stroke="${O}" stroke-width="1.5"/>`),
  p('bungeoppang', '냥냥 붕어빵치노', '브레인롯', '#d97706', `
    <path d="M12 16 L10 4 L20 12 Z M30 14 L34 3 L38 14 Z" fill="#d97706" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M6 34 Q6 12 26 12 Q46 12 50 30 L60 20 Q62 34 60 48 L50 38 Q46 56 26 56 Q6 56 6 34Z" fill="#f59e0b" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22 22 Q26 26 22 30 M30 24 Q34 28 30 32 M38 26 Q42 30 38 34 M24 38 Q28 42 24 46 M32 40 Q36 44 32 48" stroke="#b45309" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="16" cy="28" r="3.2" fill="${O}"/><circle cx="17" cy="27" r="1.1" fill="#fff"/>
    <path d="M10 36 Q13 39 16 36" stroke="${O}" stroke-width="1.8" fill="none"/>
    <path d="M6 32 L0 30 M6 35 L0 36" stroke="${O}" stroke-width="1.3"/>
    <ellipse cx="13" cy="41" rx="2.5" ry="1.6" fill="#fda4af"/>`),
  p('ramenoctopus', '후루룩 문어니', '브레인롯', '#ef4444', `
    <path d="M14 42 Q8 50 12 58 M22 46 Q20 54 24 60 M42 46 Q44 54 40 60 M50 42 Q56 50 52 58" stroke="${O}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M14 42 Q8 50 12 58 M22 46 Q20 54 24 60 M42 46 Q44 54 40 60 M50 42 Q56 50 52 58" stroke="#f87171" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M8 30 L56 30 Q54 48 32 48 Q10 48 8 30Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <path d="M10 34 L54 34" stroke="#ef4444" stroke-width="2.5"/>
    <path d="M14 38 L18 40 L22 38 L26 40 L30 38 L34 40 L38 38 L42 40 L46 38 L50 40" stroke="#ef4444" stroke-width="1.5" fill="none"/>
    <ellipse cx="32" cy="22" rx="18" ry="14" fill="#f87171" stroke="${O}" stroke-width="2.5"/>
    <path d="M14 28 Q20 24 26 30 Q32 24 38 30 Q44 24 50 28" stroke="#fde68a" stroke-width="3" fill="none"/>
    <circle cx="25" cy="18" r="3" fill="#fff" stroke="${O}" stroke-width="1.5"/><circle cx="39" cy="18" r="3" fill="#fff" stroke="${O}" stroke-width="1.5"/>
    <circle cx="25.6" cy="18.4" r="1.4" fill="${O}"/><circle cx="39.6" cy="18.4" r="1.4" fill="${O}"/>
    <path d="M46 8 L58 2 M48 12 L60 8" stroke="#a16207" stroke-width="2.5" stroke-linecap="round"/>`),
  p('ricecooker', '밥솥 밥소토 칙칙이', '브레인롯', '#f1f5f9', `
    <path d="M22 50 L18 60 M14 60 L22 60 M42 50 L46 60 M42 60 L50 60" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="10" y="20" width="44" height="32" rx="12" fill="#f1f5f9" stroke="${O}" stroke-width="2.5"/>
    <path d="M12 22 Q32 8 52 22" fill="#e2e8f0" stroke="${O}" stroke-width="2.5"/>
    <rect x="28" y="10" width="8" height="5" rx="2" fill="#64748b" stroke="${O}" stroke-width="1.6"/>
    <path d="M30 8 Q28 2 32 0 M34 8 Q36 3 33 0" stroke="#e5e7eb" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="20" y="36" width="24" height="9" rx="3" fill="#1e293b" stroke="${O}" stroke-width="1.6"/>
    <circle cx="25" cy="40.5" r="1.6" fill="#22c55e"/><circle cx="31" cy="40.5" r="1.6" fill="#ef4444"/>
    <path d="M35 39 L41 39 M35 42 L39 42" stroke="#38bdf8" stroke-width="1.4"/>
    <circle cx="22" cy="28" r="2.6" fill="${O}"/><circle cx="42" cy="28" r="2.6" fill="${O}"/>
    <path d="M28 31 Q32 34 36 31" stroke="${O}" stroke-width="1.8" fill="none"/>`),
];

export const PIECE_IDS = PIECES.map((p) => p.id);

export function pieceById(id: string) {
  return PIECES.find((p) => p.id === id) ?? PIECES[0];
}
