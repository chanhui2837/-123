// 직접 디자인한 게임 말·펫 그림 (SVG, viewBox 0 0 64 64)
// 외곽선 O, 본체 색상 c, 밝은 면 L, 어두운 면 D 를 조합해 입체감 있는 피규어 느낌을 낸다.

export interface PieceDef {
  id: string;
  name: string;
  category: '탈것' | '하늘' | '바다' | '로봇' | '동물' | '판타지' | '피규어' | '브레인롯' | '프리미엄' | '펫';
  color: string;
  svg: string;
}

const O = '#1e1b2e';

function p(id: string, name: string, category: PieceDef['category'], color: string, svg: string): PieceDef {
  return { id, name, category, color, svg };
}

const ALL: PieceDef[] = [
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
  // ---------------- 상점 전용 (프리미엄) ----------------
  p('skateboard', '스케이트보드', '프리미엄', '#f97316', `
    <path d="M6 38 Q6 32 12 33 L52 33 Q58 32 58 38 Q58 42 52 41 L12 41 Q6 42 6 38Z" fill="#f97316" stroke="${O}" stroke-width="2.5"/>
    <path d="M14 37 L50 37" stroke="#fed7aa" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M20 41 L20 45 M44 41 L44 45" stroke="${O}" stroke-width="2.5"/>
    <circle cx="16" cy="48" r="4.5" fill="#22d3ee" stroke="${O}" stroke-width="2.2"/><circle cx="24" cy="48" r="4.5" fill="#22d3ee" stroke="${O}" stroke-width="2.2"/>
    <circle cx="40" cy="48" r="4.5" fill="#22d3ee" stroke="${O}" stroke-width="2.2"/><circle cx="48" cy="48" r="4.5" fill="#22d3ee" stroke="${O}" stroke-width="2.2"/>
    <path d="M18 26 L26 20 M28 24 L36 16 M38 26 L46 20" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>`),
  p('hamster', '햄스터', '프리미엄', '#fbbf24', `
    <ellipse cx="32" cy="38" rx="22" ry="18" fill="#fbbf24" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="44" rx="14" ry="10" fill="#fef3c7"/>
    <circle cx="14" cy="22" r="6" fill="#fbbf24" stroke="${O}" stroke-width="2.2"/><circle cx="14" cy="22" r="3" fill="#fda4af"/>
    <circle cx="50" cy="22" r="6" fill="#fbbf24" stroke="${O}" stroke-width="2.2"/><circle cx="50" cy="22" r="3" fill="#fda4af"/>
    <ellipse cx="18" cy="40" rx="7" ry="6" fill="#fde68a" stroke="${O}" stroke-width="1.6"/><ellipse cx="46" cy="40" rx="7" ry="6" fill="#fde68a" stroke="${O}" stroke-width="1.6"/>
    <circle cx="25" cy="32" r="2.8" fill="${O}"/><circle cx="39" cy="32" r="2.8" fill="${O}"/><circle cx="26" cy="31" r="1" fill="#fff"/><circle cx="40" cy="31" r="1" fill="#fff"/>
    <path d="M30 37 L34 37 L32 39Z" fill="#f472b6"/><path d="M29 41 Q32 43 35 41" stroke="${O}" stroke-width="1.5" fill="none"/>
    <ellipse cx="32" cy="50" rx="5" ry="3.5" fill="#a16207" stroke="${O}" stroke-width="1.4"/>`),
  p('bee', '꿀벌', '프리미엄', '#facc15', `
    <ellipse cx="22" cy="18" rx="10" ry="7" fill="#e0f2fe" stroke="${O}" stroke-width="2" opacity=".9"/><ellipse cx="40" cy="16" rx="10" ry="7" fill="#e0f2fe" stroke="${O}" stroke-width="2" opacity=".9"/>
    <ellipse cx="32" cy="36" rx="20" ry="15" fill="#facc15" stroke="${O}" stroke-width="2.5"/>
    <path d="M24 22 Q22 36 24 50 M34 21 Q32 36 34 51 M43 25 Q41 36 43 47" stroke="${O}" stroke-width="4" fill="none"/>
    <path d="M52 36 L60 38 L52 40Z" fill="${O}"/>
    <circle cx="16" cy="32" r="3" fill="${O}"/><circle cx="17" cy="31" r="1" fill="#fff"/>
    <path d="M12 38 Q15 41 18 38" stroke="${O}" stroke-width="1.6" fill="none"/>
    <path d="M14 24 Q10 14 6 12 M18 22 Q18 12 14 8" stroke="${O}" stroke-width="1.8" fill="none"/><circle cx="6" cy="12" r="2" fill="${O}"/><circle cx="14" cy="8" r="2" fill="${O}"/>`),
  p('snowman', '눈사람', '프리미엄', '#e0f2fe', `
    <circle cx="32" cy="44" r="15" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="22" r="11" fill="#f8fafc" stroke="${O}" stroke-width="2.5"/>
    <rect x="22" y="6" width="20" height="5" rx="1.5" fill="#1e293b" stroke="${O}" stroke-width="1.6"/><rect x="25" y="0" width="14" height="7" rx="1.5" fill="#1e293b" stroke="${O}" stroke-width="1.6"/>
    <path d="M20 31 Q32 37 44 31 L44 35 Q32 41 20 35Z" fill="#ef4444" stroke="${O}" stroke-width="1.6"/><path d="M40 34 L44 46 L38 44Z" fill="#ef4444" stroke="${O}" stroke-width="1.4"/>
    <circle cx="28" cy="20" r="1.8" fill="${O}"/><circle cx="36" cy="20" r="1.8" fill="${O}"/>
    <path d="M32 23 L41 25 L32 26Z" fill="#f97316" stroke="${O}" stroke-width="1"/>
    <circle cx="32" cy="42" r="1.8" fill="${O}"/><circle cx="32" cy="49" r="1.8" fill="${O}"/>
    <path d="M17 40 L6 32 M47 40 L58 32 M9 34 L6 28 M55 34 L58 28" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>`),
  p('shark', '상어', '프리미엄', '#64748b', `
    <path d="M30 18 L38 4 L42 22Z" fill="#64748b" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M4 34 Q16 18 38 20 Q52 22 58 32 L62 24 L62 46 L56 40 Q48 50 30 48 Q12 48 4 34Z" fill="#64748b" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 36 Q20 46 42 42 Q50 40 56 38" fill="#e2e8f0" stroke="${O}" stroke-width="1.6"/>
    <path d="M10 38 L13 35 L16 39 L19 36 L22 40 L25 37 L28 41" stroke="${O}" stroke-width="1.4" fill="#fff"/>
    <circle cx="16" cy="29" r="2.6" fill="${O}"/><circle cx="16.8" cy="28.2" r=".9" fill="#fff"/>
    <path d="M26 28 Q27 32 26 36 M30 27 Q31 31 30 35" stroke="#475569" stroke-width="1.6" fill="none"/>
    <path d="M32 46 L36 56 L40 46" fill="#64748b" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>`),
  p('samurai', '사무라이 투구', '프리미엄', '#b91c1c', `
    <path d="M18 18 Q12 4 4 2 Q14 10 16 22Z M46 18 Q52 4 60 2 Q50 10 48 22Z" fill="#facc15" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M12 34 Q12 14 32 14 Q52 14 52 34Z" fill="#b91c1c" stroke="${O}" stroke-width="2.5"/>
    <path d="M28 14 L32 6 L36 14" fill="#facc15" stroke="${O}" stroke-width="1.8"/>
    <path d="M6 34 L58 34 L54 40 L10 40Z" fill="#7f1d1d" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 40 L18 52 Q32 60 46 52 L46 40Z" fill="#1e293b" stroke="${O}" stroke-width="2.2"/>
    <path d="M22 44 L28 46 M42 44 L36 46" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M24 52 L40 52 M26 49 L38 49" stroke="#64748b" stroke-width="1.5"/>
    <path d="M10 44 L4 56 M54 44 L60 56" stroke="#b91c1c" stroke-width="4" stroke-linecap="round"/>`),
  p('golem', '바위 골렘', '프리미엄', '#78716c', `
    <path d="M16 16 L28 10 L40 12 L48 20 L46 32 L34 36 L20 34 L14 26Z" fill="#a8a29e" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12 38 L22 34 L42 34 L54 38 L52 54 L12 54Z" fill="#78716c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M4 36 L12 38 L12 52 L4 50Z M60 36 L52 38 L52 52 L60 50Z" fill="#57534e" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M22 22 L28 22 M36 22 L42 22" stroke="#22d3ee" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M26 29 L38 29" stroke="${O}" stroke-width="2"/>
    <path d="M30 40 L28 46 L34 46 L32 52" stroke="#22d3ee" stroke-width="2" fill="none"/>
    <path d="M18 18 L22 14 M44 26 L40 30 M16 46 L22 44 M46 48 L42 44" stroke="#57534e" stroke-width="1.6"/>
    <path d="M16 54 L16 60 L28 60 L28 54 M36 54 L36 60 L48 60 L48 54" fill="#57534e" stroke="${O}" stroke-width="2"/>`),
  p('kraken', '크라켄', '프리미엄', '#7c3aed', `
    <path d="M10 40 Q2 50 8 58 Q12 52 16 46 M20 44 Q16 56 22 62 Q24 54 26 46 M38 46 Q40 54 42 62 Q48 56 44 44 M48 40 Q56 50 56 58 Q60 50 54 40" fill="#6d28d9" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="8" cy="56" r="1.4" fill="#c4b5fd"/><circle cx="22" cy="60" r="1.4" fill="#c4b5fd"/><circle cx="42" cy="60" r="1.4" fill="#c4b5fd"/><circle cx="56" cy="56" r="1.4" fill="#c4b5fd"/>
    <path d="M12 34 Q10 6 32 6 Q54 6 52 34 Q50 46 32 46 Q14 46 12 34Z" fill="#7c3aed" stroke="${O}" stroke-width="2.5"/>
    <path d="M20 12 Q26 8 30 12" stroke="#c4b5fd" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="24" cy="28" rx="5" ry="6" fill="#fef08a" stroke="${O}" stroke-width="1.8"/><ellipse cx="40" cy="28" rx="5" ry="6" fill="#fef08a" stroke="${O}" stroke-width="1.8"/>
    <rect x="23" y="24" width="2" height="8" rx="1" fill="${O}"/><rect x="39" y="24" width="2" height="8" rx="1" fill="${O}"/>
    <circle cx="20" cy="40" r="2" fill="#a78bfa"/><circle cx="32" cy="41" r="2" fill="#a78bfa"/><circle cx="44" cy="40" r="2" fill="#a78bfa"/>`),
  p('thunderbird', '썬더버드', '프리미엄', '#0ea5e9', `
    <path d="M30 30 L4 14 Q8 26 16 30 L2 30 Q10 38 24 38Z M34 30 L60 14 Q56 26 48 30 L62 30 Q54 38 40 38Z" fill="#0284c7" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M8 18 L20 26 M10 31 L22 34 M56 18 L44 26 M54 31 L42 34" stroke="#7dd3fc" stroke-width="1.6"/>
    <ellipse cx="32" cy="34" rx="10" ry="14" fill="#0ea5e9" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="18" r="8" fill="#0ea5e9" stroke="${O}" stroke-width="2.5"/>
    <path d="M28 10 L26 2 L31 8 L34 0 L35 9" fill="#facc15" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M30 20 L32 26 L34 20Z" fill="#facc15" stroke="${O}" stroke-width="1.4"/>
    <circle cx="29" cy="16" r="1.6" fill="#fef08a"/><circle cx="35" cy="16" r="1.6" fill="#fef08a"/>
    <path d="M32 30 L28 38 L33 38 L29 46" stroke="#fde047" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <path d="M26 48 L22 58 L30 52 L32 60 L34 52 L42 58 L38 48" fill="#0284c7" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>`),
  p('goldcarriage', '황금 마차', '프리미엄', '#eab308', `
    <path d="M14 18 Q14 10 32 10 Q50 10 50 18 L54 42 L10 42Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M28 6 L32 2 L36 6 L32 10Z" fill="#f43f5e" stroke="${O}" stroke-width="1.5"/>
    <path d="M20 20 Q20 16 26 16 L26 32 L20 32Z M38 16 Q44 16 44 20 L44 32 L38 32Z" fill="#bfdbfe" stroke="${O}" stroke-width="1.8"/>
    <path d="M14 36 L50 36" stroke="#a16207" stroke-width="2"/>
    <path d="M30 22 L34 22 L34 30 L30 30Z" fill="#a16207" stroke="${O}" stroke-width="1.3"/>
    <circle cx="18" cy="48" r="8" fill="#fef08a" stroke="${O}" stroke-width="2.5"/><circle cx="46" cy="48" r="8" fill="#fef08a" stroke="${O}" stroke-width="2.5"/>
    <path d="M18 40 V56 M10 48 H26 M46 40 V56 M38 48 H54" stroke="#a16207" stroke-width="1.6"/>
    <circle cx="18" cy="48" r="2.4" fill="#a16207"/><circle cx="46" cy="48" r="2.4" fill="#a16207"/>
    <path d="M8 22 L4 18 M56 22 L60 18 M6 30 L2 30 M58 30 L62 30" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>`),
  p('dragonking', '용왕', '프리미엄', '#059669', `
    <path d="M10 20 Q4 10 8 4 Q12 12 18 14 M54 20 Q60 10 56 4 Q52 12 46 14" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
    <path d="M16 14 L22 4 L28 12 L32 2 L36 12 L42 4 L48 14Z" fill="#facc15" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="32" cy="9" r="2" fill="#38bdf8"/>
    <path d="M12 28 Q12 14 32 14 Q52 14 52 28 L52 38 Q52 50 32 52 Q12 50 12 38Z" fill="#10b981" stroke="${O}" stroke-width="2.5"/>
    <path d="M20 42 Q32 50 44 42 L44 48 Q32 56 20 48Z" fill="#a7f3d0" stroke="${O}" stroke-width="1.6"/>
    <circle cx="26" cy="46" r="1.4" fill="${O}"/><circle cx="38" cy="46" r="1.4" fill="${O}"/>
    <path d="M18 28 L28 30 L18 34Z M46 28 L36 30 L46 34Z" fill="#fef08a" stroke="${O}" stroke-width="1.6"/>
    <circle cx="23" cy="31" r="1.6" fill="${O}"/><circle cx="41" cy="31" r="1.6" fill="${O}"/>
    <path d="M20 46 Q10 50 4 46 Q8 54 18 52 M44 46 Q54 50 60 46 Q56 54 46 52" fill="none" stroke="#a7f3d0" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M14 56 Q32 64 50 56" stroke="#0ea5e9" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  p('starwhale', '별고래', '프리미엄', '#4338ca', `
    <path d="M6 30 Q6 14 28 14 Q50 14 54 30 L62 22 Q62 34 58 38 L62 50 Q54 46 52 42 Q46 54 28 54 Q6 54 6 30Z" fill="#4338ca" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10 36 Q20 50 40 46 Q48 44 52 40" fill="#818cf8" stroke="${O}" stroke-width="1.6"/>
    <path d="M14 40 L46 42 M16 44 L42 46" stroke="#4338ca" stroke-width="1.2"/>
    <circle cx="16" cy="28" r="3" fill="#fef9c3" stroke="${O}" stroke-width="1.4"/><circle cx="16.6" cy="28.6" r="1.3" fill="${O}"/>
    <path d="M28 20 L29.5 23 L33 23.5 L30.5 26 L31 29.5 L28 28 L25 29.5 L25.5 26 L23 23.5 L26.5 23Z" fill="#fde047"/>
    <circle cx="40" cy="22" r="1.6" fill="#fef9c3"/><circle cx="46" cy="30" r="1.2" fill="#fef9c3"/><circle cx="36" cy="32" r="1" fill="#fef9c3"/>
    <path d="M24 8 Q26 2 30 6 Q32 0 36 6" stroke="#22d3ee" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="10" cy="8" r="1.3" fill="#fde047"/><circle cx="52" cy="10" r="1.6" fill="#fde047"/><circle cx="58" cy="58" r="1.2" fill="#fde047"/><circle cx="6" cy="58" r="1.4" fill="#fde047"/>`),
  // ---------------- 상점 말 (동물 아님) ----------------
  p('scooter', '전동 킥보드', '프리미엄', '#14b8a6', `
    <path d="M44 10 L40 44" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M44 10 L40 44" stroke="#14b8a6" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M36 10 L52 10" stroke="${O}" stroke-width="4.5" stroke-linecap="round"/><path d="M37 10 L51 10" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
    <path d="M10 46 L44 46 Q46 46 46 48 L46 49 L10 49 Q8 49 8 47.5Z" fill="#14b8a6" stroke="${O}" stroke-width="2.2"/>
    <circle cx="14" cy="52" r="6" fill="#334155" stroke="${O}" stroke-width="2.4"/><circle cx="14" cy="52" r="2" fill="#99f6e4"/>
    <circle cx="44" cy="52" r="6" fill="#334155" stroke="${O}" stroke-width="2.4"/><circle cx="44" cy="52" r="2" fill="#99f6e4"/>
    <path d="M24 30 L20 38 L25 38 L21 46" stroke="#fde047" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <rect x="44" y="14" width="6" height="4" rx="1" fill="#fde047" stroke="${O}" stroke-width="1.2"/>`),
  p('sailboat', '요트', '프리미엄', '#0ea5e9', `
    <path d="M32 6 L32 44" stroke="${O}" stroke-width="3"/>
    <path d="M33 8 L54 40 L33 40Z" fill="#f8fafc" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M31 14 L14 40 L31 40Z" fill="#fca5a5" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M33 6 L42 9 L33 12Z" fill="#ef4444" stroke="${O}" stroke-width="1.4"/>
    <path d="M6 44 L58 44 L50 54 Q32 58 14 54Z" fill="#0ea5e9" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12 48 L52 48" stroke="#bae6fd" stroke-width="2"/>
    <path d="M4 60 Q10 56 16 60 T28 60 T40 60 T52 60 T62 60" stroke="#38bdf8" stroke-width="2.4" fill="none"/>`),
  p('drum', '진군의 북', '프리미엄', '#dc2626', `
    <ellipse cx="32" cy="22" rx="22" ry="8" fill="#fef3c7" stroke="${O}" stroke-width="2.5"/>
    <path d="M10 22 L10 46 Q32 58 54 46 L54 22 Q32 34 10 22Z" fill="#dc2626" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10 26 L22 50 L32 30 L42 50 L54 26" stroke="#fde047" stroke-width="2.2" fill="none"/>
    <path d="M10 44 Q32 56 54 44" stroke="#7f1d1d" stroke-width="3" fill="none"/>
    <path d="M18 4 L28 18 M46 4 L36 18" stroke="#a16207" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="18" cy="4" r="3.5" fill="#fef3c7" stroke="${O}" stroke-width="1.6"/><circle cx="46" cy="4" r="3.5" fill="#fef3c7" stroke="${O}" stroke-width="1.6"/>`),
  p('racecar', '레이싱카', '프리미엄', '#facc15', `
    <path d="M4 42 L8 34 L24 32 L30 24 L40 24 L44 32 L58 34 L60 42Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M30 26 L32 31 L40 31 L39 26Z" fill="#1e293b" stroke="${O}" stroke-width="1.6"/>
    <path d="M2 30 L12 30 L12 34 L4 34Z M52 28 L62 28 L62 33 L54 33Z" fill="#1e293b" stroke="${O}" stroke-width="1.6"/>
    <path d="M8 38 L56 38" stroke="#dc2626" stroke-width="3"/>
    <text x="22" y="37" font-size="7" font-weight="900" fill="#1e293b" font-family="sans-serif">7</text>
    <circle cx="16" cy="45" r="7" fill="#111827" stroke="${O}" stroke-width="2.4"/><circle cx="16" cy="45" r="2.4" fill="#facc15"/>
    <circle cx="48" cy="45" r="7" fill="#111827" stroke="${O}" stroke-width="2.4"/><circle cx="48" cy="45" r="2.4" fill="#facc15"/>`),
  p('pharaoh', '파라오 가면', '프리미엄', '#d97706', `
    <path d="M10 14 Q32 0 54 14 L58 52 L44 46 L44 58 L20 58 L20 46 L6 52Z" fill="#2563eb" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12 20 L56 20 M10 28 L56 28 M8 36 L58 36 M7 44 L58 44" stroke="#facc15" stroke-width="3"/>
    <path d="M20 14 Q32 8 44 14 L44 40 Q32 50 20 40Z" fill="#facc15" stroke="${O}" stroke-width="2.5"/>
    <path d="M24 24 L30 24 M34 24 L40 24" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M23 25 Q22 30 26 28 M41 25 Q42 30 38 28" stroke="#1e3a8a" stroke-width="1.6" fill="none"/>
    <path d="M30 30 L32 34 L34 30" stroke="#a16207" stroke-width="1.6" fill="none"/>
    <path d="M28 40 L36 40 L34 52 L30 52Z" fill="#2563eb" stroke="${O}" stroke-width="1.6"/>
    <circle cx="32" cy="10" r="3" fill="#ef4444" stroke="${O}" stroke-width="1.4"/>`),
  p('firework', '축포 폭죽', '프리미엄', '#f43f5e', `
    <path d="M24 28 L40 28 L38 56 L26 56Z" fill="#f43f5e" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M25 36 L39 36 M25 46 L39 46" stroke="#fde047" stroke-width="3"/>
    <path d="M22 28 L32 18 L42 28Z" fill="#fde047" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M32 18 Q34 12 30 8" stroke="${O}" stroke-width="1.8" fill="none"/>
    <path d="M30 6 L28 1 M32 6 L36 2 M28 8 L23 6 M34 8 L39 8" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/>
    <circle cx="10" cy="12" r="2.4" fill="#22d3ee"/><circle cx="54" cy="10" r="2.4" fill="#a3e635"/><circle cx="8" cy="30" r="1.8" fill="#f472b6"/><circle cx="56" cy="28" r="1.8" fill="#fde047"/>
    <path d="M10 18 L10 24 M7 21 L13 21 M54 16 L54 22 M51 19 L57 19" stroke="#fde047" stroke-width="1.6"/>`),
  p('crystalball', '수정 구슬', '프리미엄', '#8b5cf6', `
    <circle cx="32" cy="28" r="20" fill="#c4b5fd" stroke="${O}" stroke-width="2.5" opacity=".95"/>
    <circle cx="32" cy="28" r="14" fill="#8b5cf6" opacity=".55"/>
    <path d="M22 18 Q26 12 34 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M30 22 L32 28 L38 30 L32 32 L30 38 L28 32 L22 30 L28 28Z" fill="#fef9c3"/>
    <circle cx="40" cy="36" r="1.6" fill="#fef9c3"/><circle cx="24" cy="38" r="1.2" fill="#fef9c3"/>
    <path d="M18 46 L46 46 L50 56 L14 56Z" fill="#a16207" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M20 50 L44 50" stroke="#fde047" stroke-width="2"/>`),
  p('pirateking', '해적왕 모자', '프리미엄', '#1f2937', `
    <path d="M4 36 Q8 18 32 16 Q56 18 60 36 Q48 30 32 32 Q16 30 4 36Z" fill="#1f2937" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M14 26 Q32 6 50 26" fill="#1f2937" stroke="${O}" stroke-width="2.5"/>
    <path d="M6 34 Q32 26 58 34" stroke="#facc15" stroke-width="2.6" fill="none"/>
    <circle cx="32" cy="22" r="5" fill="#f8fafc" stroke="${O}" stroke-width="1.6"/>
    <circle cx="30" cy="21" r="1.2" fill="${O}"/><circle cx="34" cy="21" r="1.2" fill="${O}"/>
    <path d="M26 30 L38 26 M26 26 L38 30" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M44 14 Q52 6 58 10 Q52 12 50 18" fill="#ef4444" stroke="${O}" stroke-width="1.6"/>
    <rect x="22" y="44" width="20" height="14" rx="2" fill="#a16207" stroke="${O}" stroke-width="2.2"/><path d="M22 49 L42 49" stroke="#fde047" stroke-width="2"/><rect x="30" y="47" width="4" height="5" fill="#fde047" stroke="${O}" stroke-width="1"/>`),
  p('airship', '비행선', '프리미엄', '#64748b', `
    <ellipse cx="32" cy="22" rx="26" ry="13" fill="#94a3b8" stroke="${O}" stroke-width="2.5"/>
    <path d="M10 22 Q32 30 54 22" stroke="#64748b" stroke-width="2" fill="none"/>
    <path d="M14 14 Q32 8 50 14" stroke="#e2e8f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M54 18 L62 12 L62 32 L54 26Z" fill="#ef4444" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M24 34 L22 40 M40 34 L42 40" stroke="${O}" stroke-width="1.8"/>
    <rect x="20" y="40" width="24" height="9" rx="3" fill="#a16207" stroke="${O}" stroke-width="2.2"/>
    <rect x="24" y="42.5" width="4" height="4" fill="#fde047"/><rect x="30" y="42.5" width="4" height="4" fill="#fde047"/><rect x="36" y="42.5" width="4" height="4" fill="#fde047"/>
    <path d="M6 20 L2 18 M6 24 L2 26" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>`),
  p('hammer', '천둥 망치', '프리미엄', '#6b7280', `
    <rect x="10" y="10" width="44" height="20" rx="4" fill="#9ca3af" stroke="${O}" stroke-width="2.5"/>
    <path d="M14 14 L50 14" stroke="#e5e7eb" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M10 22 L54 22" stroke="#6b7280" stroke-width="2"/>
    <path d="M28 30 L36 30 L35 58 L29 58Z" fill="#92400e" stroke="${O}" stroke-width="2.2"/>
    <path d="M29 38 L35 40 M29 44 L35 46 M29 50 L35 52" stroke="#451a03" stroke-width="1.6"/>
    <path d="M30 18 L26 24 L32 24 L28 30" stroke="#38bdf8" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <path d="M4 6 L8 12 L5 12 L9 18 M58 4 L56 10 L60 10 L56 16" stroke="#fde047" stroke-width="2" fill="none" stroke-linejoin="round"/>`),
  p('timemachine', '타임머신', '프리미엄', '#0891b2', `
    <circle cx="32" cy="30" r="22" fill="#164e63" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="30" r="17" fill="#e0f2fe" stroke="#22d3ee" stroke-width="2.5"/>
    <path d="M32 16 L32 30 L42 36" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="30" r="2.6" fill="#ef4444"/>
    <path d="M32 15 L32 17 M47 30 L45 30 M32 45 L32 43 M17 30 L19 30" stroke="${O}" stroke-width="2"/>
    <path d="M8 14 Q4 30 10 44" stroke="#22d3ee" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M6 40 L10 46 L14 41" stroke="#22d3ee" stroke-width="2.4" fill="none"/>
    <path d="M20 52 L44 52 L48 60 L16 60Z" fill="#0891b2" stroke="${O}" stroke-width="2.2"/>`),
  p('phantomship', '유령선', '프리미엄', '#4b5563', `
    <path d="M30 4 L30 40" stroke="${O}" stroke-width="3"/>
    <path d="M31 8 Q46 14 44 22 Q48 28 46 36 L31 36Z" fill="#cbd5e1" stroke="${O}" stroke-width="2" opacity=".85"/>
    <path d="M36 14 L38 18 M40 26 L36 28" stroke="#64748b" stroke-width="1.6"/>
    <path d="M29 12 Q18 18 20 26 Q16 32 18 38 L29 38Z" fill="#cbd5e1" stroke="${O}" stroke-width="2" opacity=".85"/>
    <path d="M4 40 L60 40 L52 52 Q32 56 12 52Z" fill="#4b5563" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="20" cy="46" r="2" fill="#a3e635"/><circle cx="32" cy="47" r="2" fill="#a3e635"/><circle cx="44" cy="46" r="2" fill="#a3e635"/>
    <path d="M2 58 Q12 54 22 58 T42 58 T62 58" stroke="#a3e635" stroke-width="2" fill="none" opacity=".7"/>`),
  p('legendsword', '전설의 검', '프리미엄', '#38bdf8', `
    <path d="M32 2 L38 10 L36 40 L28 40 L26 10Z" fill="#e0f2fe" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 6 L32 38" stroke="#38bdf8" stroke-width="2"/>
    <path d="M14 40 Q32 46 50 40 L50 44 Q32 50 14 44Z" fill="#facc15" stroke="${O}" stroke-width="2.2"/>
    <circle cx="32" cy="44" r="3" fill="#ef4444" stroke="${O}" stroke-width="1.4"/>
    <rect x="29" y="47" width="6" height="11" rx="2" fill="#7c2d12" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="60" r="3" fill="#facc15" stroke="${O}" stroke-width="1.6"/>
    <path d="M12 12 L16 16 M52 12 L48 16 M8 26 L14 26 M56 26 L50 26" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>`),
  p('sunchariot', '태양 전차', '프리미엄', '#f97316', `
    <circle cx="44" cy="20" r="12" fill="#fde047" stroke="${O}" stroke-width="2.2"/>
    <path d="M44 2 L44 6 M44 34 L44 38 M26 20 L30 20 M58 20 L62 20 M31 7 L34 10 M57 7 L54 10" stroke="#f97316" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M6 30 L34 30 L40 46 L10 46Z" fill="#f97316" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10 34 L34 34" stroke="#fde047" stroke-width="2.4"/>
    <circle cx="22" cy="50" r="9" fill="#fde047" stroke="${O}" stroke-width="2.5"/>
    <path d="M22 41 V59 M13 50 H31 M16 44 L28 56 M28 44 L16 56" stroke="#ea580c" stroke-width="1.6"/>
    <circle cx="22" cy="50" r="2.6" fill="#ea580c"/>`),
  p('crystalcastle', '수정 성', '프리미엄', '#a78bfa', `
    <path d="M8 58 L8 26 L16 18 L24 26 L24 58Z M40 58 L40 26 L48 18 L56 26 L56 58Z" fill="#c4b5fd" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M20 58 L20 22 L32 6 L44 22 L44 58Z" fill="#ddd6fe" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 6 L32 58 M20 22 L44 22" stroke="#a78bfa" stroke-width="1.6"/>
    <path d="M28 58 L28 46 Q32 40 36 46 L36 58Z" fill="#6d28d9" stroke="${O}" stroke-width="2"/>
    <path d="M14 34 L18 34 M46 34 L50 34 M30 28 L34 28" stroke="#6d28d9" stroke-width="3" stroke-linecap="round"/>
    <path d="M32 0 L33 3 L36 4 L33 5 L32 8 L31 5 L28 4 L31 3Z" fill="#fde047"/>`),
  p('galaxyship', '은하 우주선', '프리미엄', '#312e81', `
    <path d="M32 4 Q46 16 46 36 L18 36 Q18 16 32 4Z" fill="#e0e7ff" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="22" r="6" fill="#22d3ee" stroke="${O}" stroke-width="2"/><circle cx="30" cy="20" r="1.8" fill="#fff"/>
    <path d="M18 28 L4 44 L18 40Z M46 28 L60 44 L46 40Z" fill="#6366f1" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 36 L46 36 L42 44 L22 44Z" fill="#4338ca" stroke="${O}" stroke-width="2.2"/>
    <path d="M24 46 Q26 56 22 62 M32 46 Q32 58 32 62 M40 46 Q38 56 42 62" stroke="#f0abfc" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="6" cy="10" r="1.6" fill="#fde047"/><circle cx="56" cy="8" r="1.4" fill="#fde047"/><circle cx="58" cy="54" r="1.6" fill="#fde047"/><circle cx="8" cy="56" r="1.2" fill="#fde047"/>`),
  p('blackhole', '블랙홀', '프리미엄', '#111827', `
    <ellipse cx="32" cy="32" rx="30" ry="12" fill="none" stroke="#f97316" stroke-width="4" opacity=".9"/>
    <ellipse cx="32" cy="32" rx="24" ry="8" fill="none" stroke="#fde047" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="14" fill="#020617" stroke="#a855f7" stroke-width="3"/>
    <path d="M18 30 Q32 20 46 30" stroke="#f97316" stroke-width="3" fill="none"/>
    <path d="M10 14 Q20 22 18 30 M54 50 Q44 42 46 34" stroke="#c084fc" stroke-width="2" fill="none"/>
    <circle cx="8" cy="8" r="1.6" fill="#e0e7ff"/><circle cx="56" cy="10" r="1.3" fill="#e0e7ff"/><circle cx="54" cy="58" r="1.6" fill="#e0e7ff"/><circle cx="10" cy="56" r="1.2" fill="#e0e7ff"/>`),
  p('infinitycube', '무한 큐브', '프리미엄', '#ec4899', `
    <path d="M32 6 L56 18 L32 30 L8 18Z" fill="#f9a8d4" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M8 18 L32 30 L32 58 L8 46Z" fill="#ec4899" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M56 18 L32 30 L32 58 L56 46Z" fill="#be185d" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M20 12 L44 24 M44 12 L20 24 M16 28 L16 50 M24 32 L24 54 M8 32 L32 44 M8 40 L32 52 M40 34 L40 56 M48 30 L48 52 M32 44 L56 32 M32 52 L56 40" stroke="${O}" stroke-width="1.3" opacity=".55"/>
    <path d="M22 4 Q12 0 10 8 M44 62 Q54 64 56 56" stroke="#22d3ee" stroke-width="2.2" fill="none" stroke-linecap="round"/>`),
  p('worldtree', '세계수', '프리미엄', '#15803d', `
    <circle cx="32" cy="22" r="18" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <circle cx="18" cy="28" r="10" fill="#16a34a" stroke="${O}" stroke-width="2.2"/><circle cx="46" cy="28" r="10" fill="#16a34a" stroke="${O}" stroke-width="2.2"/>
    <circle cx="24" cy="14" r="2.4" fill="#fde047"/><circle cx="40" cy="18" r="2.4" fill="#fde047"/><circle cx="32" cy="26" r="2.4" fill="#fde047"/><circle cx="16" cy="28" r="2" fill="#f472b6"/><circle cx="48" cy="30" r="2" fill="#f472b6"/>
    <path d="M26 36 L24 52 Q32 54 40 52 L38 36Z" fill="#92400e" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M24 52 Q14 54 8 60 M40 52 Q50 54 56 60 M30 54 L28 62 M34 54 L36 62" stroke="#92400e" stroke-width="3" stroke-linecap="round" fill="none"/>`),
  p('throne', '황제의 옥좌', '프리미엄', '#b91c1c', `
    <path d="M16 6 L22 12 L32 4 L42 12 L48 6 L48 34 L16 34Z" fill="#b91c1c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22 16 L42 16 L42 32 L22 32Z" fill="#7f1d1d" stroke="${O}" stroke-width="1.6"/>
    <circle cx="32" cy="12" r="2.6" fill="#fde047" stroke="${O}" stroke-width="1.2"/>
    <path d="M10 34 L54 34 L52 44 L12 44Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 26 L16 26 L16 44 L10 44Z M56 26 L48 26 L48 44 L54 44Z" fill="#facc15" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M14 44 L14 58 M50 44 L50 58 M24 44 L24 54 M40 44 L40 54" stroke="#a16207" stroke-width="4" stroke-linecap="round"/>
    <circle cx="22" cy="39" r="1.8" fill="#ef4444"/><circle cx="32" cy="39" r="1.8" fill="#38bdf8"/><circle cx="42" cy="39" r="1.8" fill="#22c55e"/>`),
  // ---------------- 펫 전용 그림 ----------------
  p('chick', '병아리', '펫', '#fde047', `
    <ellipse cx="32" cy="40" rx="18" ry="16" fill="#fde047" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="22" r="12" fill="#fde047" stroke="${O}" stroke-width="2.5"/>
    <path d="M30 10 Q32 4 34 10" stroke="${O}" stroke-width="2" fill="#fde047"/>
    <circle cx="27" cy="21" r="2.2" fill="${O}"/><circle cx="37" cy="21" r="2.2" fill="${O}"/><circle cx="27.8" cy="20.2" r=".8" fill="#fff"/><circle cx="37.8" cy="20.2" r=".8" fill="#fff"/>
    <path d="M28 26 L36 26 L32 31Z" fill="#f97316" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="23" cy="27" r="2.4" fill="#fda4af" opacity=".8"/><circle cx="41" cy="27" r="2.4" fill="#fda4af" opacity=".8"/>
    <path d="M14 38 Q8 34 10 44 M50 38 Q56 34 54 44" stroke="${O}" stroke-width="2" fill="#facc15"/>
    <path d="M26 55 L24 60 M30 55 L30 60 M38 55 L40 60" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/>`),
  p('frog', '개구리', '펫', '#22c55e', `
    <ellipse cx="32" cy="40" rx="24" ry="16" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <circle cx="20" cy="22" r="9" fill="#22c55e" stroke="${O}" stroke-width="2.5"/><circle cx="44" cy="22" r="9" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <circle cx="20" cy="21" r="5" fill="#fff" stroke="${O}" stroke-width="1.4"/><circle cx="44" cy="21" r="5" fill="#fff" stroke="${O}" stroke-width="1.4"/>
    <circle cx="21" cy="22" r="2.4" fill="${O}"/><circle cx="45" cy="22" r="2.4" fill="${O}"/>
    <path d="M18 40 Q32 50 46 40" stroke="${O}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="14" cy="36" r="3" fill="#fda4af" opacity=".7"/><circle cx="50" cy="36" r="3" fill="#fda4af" opacity=".7"/>
    <ellipse cx="32" cy="48" rx="12" ry="5" fill="#bbf7d0"/>
    <rect x="24" y="50" width="16" height="8" rx="2" fill="#facc15" stroke="${O}" stroke-width="1.6"/><path d="M28 53 L36 53" stroke="#a16207" stroke-width="1.6"/>`),
  p('parrot', '앵무새', '펫', '#22c55e', `
    <path d="M30 50 L24 62 L30 58 L34 62 Z" fill="#3b82f6" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="32" cy="38" rx="14" ry="16" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <path d="M20 34 Q14 42 22 50" fill="#facc15" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="20" r="12" fill="#ef4444" stroke="${O}" stroke-width="2.5"/>
    <circle cx="28" cy="18" r="4" fill="#fff" stroke="${O}" stroke-width="1.2"/><circle cx="28.5" cy="18.5" r="2" fill="${O}"/>
    <path d="M36 18 Q48 18 44 30 Q40 26 36 26Z" fill="#fde047" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M28 8 Q30 2 36 6 Q34 8 32 9" fill="#ef4444" stroke="${O}" stroke-width="1.6"/>
    <path d="M22 56 L22 60 M40 56 L40 60" stroke="#94a3b8" stroke-width="2.4"/>`),
  p('hedgehog', '고슴도치', '펫', '#a16207', `
    <path d="M8 44 L6 34 L12 36 L10 24 L18 28 L20 16 L26 24 L32 12 L36 24 L44 16 L44 28 L52 24 L50 36 L58 36 L54 46Z" fill="#78350f" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="34" cy="44" rx="22" ry="13" fill="#a16207" stroke="${O}" stroke-width="2.2"/>
    <path d="M40 34 Q60 36 56 50 Q48 56 38 52Z" fill="#fde68a" stroke="${O}" stroke-width="2.2"/>
    <circle cx="47" cy="41" r="2.2" fill="${O}"/><circle cx="47.6" cy="40.4" r=".8" fill="#fff"/>
    <circle cx="57" cy="47" r="2.6" fill="${O}"/>
    <circle cx="44" cy="47" r="2.4" fill="#fda4af" opacity=".8"/>
    <path d="M22 56 L22 60 M32 57 L32 61 M42 56 L42 60" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`),
  p('koala', '코알라', '펫', '#9ca3af', `
    <circle cx="14" cy="20" r="11" fill="#9ca3af" stroke="${O}" stroke-width="2.5"/><circle cx="14" cy="20" r="6" fill="#f9a8d4"/>
    <circle cx="50" cy="20" r="11" fill="#9ca3af" stroke="${O}" stroke-width="2.5"/><circle cx="50" cy="20" r="6" fill="#f9a8d4"/>
    <ellipse cx="32" cy="34" rx="20" ry="18" fill="#9ca3af" stroke="${O}" stroke-width="2.5"/>
    <ellipse cx="32" cy="38" rx="5" ry="7" fill="#374151" stroke="${O}" stroke-width="1.6"/>
    <circle cx="23" cy="30" r="2.6" fill="${O}"/><circle cx="41" cy="30" r="2.6" fill="${O}"/><circle cx="23.8" cy="29.2" r=".9" fill="#fff"/><circle cx="41.8" cy="29.2" r=".9" fill="#fff"/>
    <path d="M28 47 Q32 50 36 47" stroke="${O}" stroke-width="1.6" fill="none"/>
    <path d="M6 58 Q16 50 26 54 M58 58 Q48 50 38 54" stroke="#16a34a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="14" cy="54" rx="3" ry="2" fill="#22c55e"/><ellipse cx="50" cy="54" rx="3" ry="2" fill="#22c55e"/>`),
  p('phoenix', '불사조', '펫', '#f97316', `
    <path d="M30 34 Q10 20 2 4 Q16 12 26 24 Q14 8 18 2 Q26 16 32 28 Z" fill="#f97316" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M34 34 Q54 20 62 4 Q48 12 38 24 Q50 8 46 2 Q38 16 32 28 Z" fill="#f97316" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M10 10 Q20 20 26 26 M54 10 Q44 20 38 26" stroke="#fde047" stroke-width="2" fill="none"/>
    <ellipse cx="32" cy="36" rx="9" ry="12" fill="#ef4444" stroke="${O}" stroke-width="2.4"/>
    <circle cx="32" cy="22" r="7" fill="#ef4444" stroke="${O}" stroke-width="2.4"/>
    <path d="M30 15 Q32 8 34 15 M28 16 Q26 10 30 12 M36 16 Q38 10 34 12" stroke="#fde047" stroke-width="2" fill="none"/>
    <circle cx="30" cy="21" r="1.4" fill="#fde047"/><circle cx="34" cy="21" r="1.4" fill="#fde047"/>
    <path d="M30 24 L32 28 L34 24Z" fill="#fde047" stroke="${O}" stroke-width="1"/>
    <path d="M26 46 Q20 56 24 62 Q28 54 30 48 M38 46 Q44 56 40 62 Q36 54 34 48 M32 48 Q32 58 32 62" stroke="#fde047" stroke-width="2.6" fill="#f97316" stroke-linejoin="round"/>`),
  // ---------------- 추가 말 30종 (일반 5 + 상점 25) ----------------
  // 일반 (무료 기본)
  p('paperplane', '종이비행기', '하늘', '#60a5fa', `
    <path d="M61 5 L4 26 L24 34 L33 56 L41 38 Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M61 5 L24 34 L33 56 Z" fill="#bfdbfe" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M61 5 L24 34 L41 38" fill="none" stroke="#60a5fa" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M3 44 Q10 40 16 44 M7 54 Q14 50 22 54" stroke="#93c5fd" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M48 44 L49.4 48.2 L54 48.4 L50.4 51.2 L51.6 55.6 L48 53 L44.4 55.6 L45.6 51.2 L42 48.4 L46.6 48.2 Z" fill="#fde047"/>`),
  p('compass', '황금 나침반', '피규어', '#eab308', `
    <circle cx="32" cy="9" r="4" fill="none" stroke="${O}" stroke-width="2.6"/>
    <rect x="29" y="11" width="6" height="5" rx="1.5" fill="#f59e0b" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="38" r="23" fill="#fbbf24" stroke="${O}" stroke-width="2.5"/>
    <circle cx="32" cy="38" r="18.5" fill="#fef9c3" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="38" r="15.5" fill="#e0f2fe"/>
    <path d="M32 23 L36.5 38 L32 53 L27.5 38 Z" fill="#cbd5e1" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M32 23 L36.5 38 L27.5 38 Z" fill="#ef4444" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M32 53 L36.5 38 L27.5 38 Z" fill="#3b82f6" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="32" cy="38" r="2.6" fill="#fde047" stroke="${O}" stroke-width="1.4"/>
    <path d="M32 21 V23 M32 53 V55 M15 38 H17 M47 38 H49" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <path d="M18 29 Q22 21 30 18" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/>
    <path d="M10 24 L12 28 M54 24 L52 28" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>`),
  p('kite', '무지개 연', '하늘', '#f472b6', `
    <path d="M32 4 L52 22 L32 50 L12 22 Z" fill="#f472b6" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 4 L12 22 L32 22 Z" fill="#ef4444" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M32 4 L52 22 L32 22 Z" fill="#fde047" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 22 L32 50 L32 22 Z" fill="#22c55e" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M52 22 L32 50 L32 22 Z" fill="#38bdf8" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M32 4 V50 M12 22 H52" stroke="${O}" stroke-width="1.3" opacity=".55"/>
    <path d="M32 50 Q25 54 29 57 Q34 59 27 62" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <path d="M29 55 L22 52 L23 58 Z M28 59 L35 56 L34 61 Z" fill="#fda4af" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M6 12 Q10 18 6 24 M58 12 Q54 18 58 24" stroke="#bae6fd" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  p('drone', '정찰 드론', '로봇', '#22d3ee', `
    <path d="M32 32 L13 15 M32 32 L51 15 M32 32 L13 49 M32 32 L51 49" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="13" cy="14" rx="10" ry="2.6" fill="#bae6fd" stroke="${O}" stroke-width="1.8"/>
    <ellipse cx="51" cy="14" rx="10" ry="2.6" fill="#bae6fd" stroke="${O}" stroke-width="1.8"/>
    <ellipse cx="13" cy="50" rx="10" ry="2.6" fill="#bae6fd" stroke="${O}" stroke-width="1.8"/>
    <ellipse cx="51" cy="50" rx="10" ry="2.6" fill="#bae6fd" stroke="${O}" stroke-width="1.8"/>
    <circle cx="13" cy="14" r="3" fill="#475569" stroke="${O}" stroke-width="1.5"/><circle cx="51" cy="14" r="3" fill="#475569" stroke="${O}" stroke-width="1.5"/>
    <circle cx="13" cy="50" r="3" fill="#475569" stroke="${O}" stroke-width="1.5"/><circle cx="51" cy="50" r="3" fill="#475569" stroke="${O}" stroke-width="1.5"/>
    <path d="M32 24 L36 16" stroke="${O}" stroke-width="2" stroke-linecap="round"/><circle cx="36.5" cy="15" r="2.2" fill="#ef4444" stroke="${O}" stroke-width="1.2"/>
    <rect x="22" y="24" width="20" height="17" rx="6" fill="#0ea5e9" stroke="${O}" stroke-width="2.5"/>
    <path d="M24 28 Q24 26 27 26 L37 26 Q40 26 40 28 L40 31 L24 31 Z" fill="#7dd3fc"/>
    <circle cx="32" cy="35" r="4.6" fill="#0f172a" stroke="${O}" stroke-width="1.6"/>
    <circle cx="33.4" cy="33.8" r="1.4" fill="#67e8f9"/>
    <circle cx="25" cy="35" r="1.5" fill="#fde047"/><circle cx="39" cy="35" r="1.5" fill="#fde047"/>`),
  p('beehive', '벌집', '브레인롯', '#f59e0b', `
    <ellipse cx="13" cy="30" rx="7" ry="4" fill="#e0f2fe" stroke="${O}" stroke-width="1.8" opacity=".9" transform="rotate(-30 13 30)"/>
    <ellipse cx="51" cy="30" rx="7" ry="4" fill="#e0f2fe" stroke="${O}" stroke-width="1.8" opacity=".9" transform="rotate(30 51 30)"/>
    <circle cx="32" cy="10" r="4" fill="#b45309" stroke="${O}" stroke-width="2"/>
    <path d="M20 28 Q20 15 32 13 Q44 15 44 28 L47 45 Q46 55 32 57 Q18 55 17 45 Z" fill="#fbbf24" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M19 32 Q32 37 45 32 M18 41 Q32 46 46 41 M20 50 Q32 54 44 50" fill="none" stroke="#d97706" stroke-width="2.2"/>
    <circle cx="26" cy="28" r="2.4" fill="${O}"/><circle cx="38" cy="28" r="2.4" fill="${O}"/>
    <circle cx="26.8" cy="27.2" r=".8" fill="#fff"/><circle cx="38.8" cy="27.2" r=".8" fill="#fff"/>
    <ellipse cx="21" cy="33" rx="2.4" ry="1.6" fill="#fda4af"/><ellipse cx="43" cy="33" rx="2.4" ry="1.6" fill="#fda4af"/>
    <path d="M28 36 Q32 39.5 36 36" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M30 56 Q32 63 34 56 Z" fill="#fde047" stroke="${O}" stroke-width="1.4"/>
    <circle cx="9" cy="16" r="3.4" fill="#fde047" stroke="${O}" stroke-width="1.6"/><path d="M6.5 16 H11.5 M9 13 V19" stroke="${O}" stroke-width="1.2"/>
    <ellipse cx="12" cy="11" rx="3.5" ry="2" fill="#e0f2fe" stroke="${O}" stroke-width="1.2" transform="rotate(-25 12 11)"/>
    <circle cx="55" cy="47" r="3.2" fill="#fde047" stroke="${O}" stroke-width="1.6"/><path d="M52.8 47 H57.2" stroke="${O}" stroke-width="1.2"/>
    <ellipse cx="58" cy="42" rx="3.2" ry="1.8" fill="#e0f2fe" stroke="${O}" stroke-width="1.2" transform="rotate(25 58 42)"/>`),
  // 희귀
  p('umbrella', '우산', '프리미엄', '#6366f1', `
    <path d="M32 10 V52" stroke="${O}" stroke-width="3"/>
    <path d="M32 52 Q32 60 25 60 Q20 60 20 55" fill="none" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M32 52 Q32 60 25 60 Q20 60 20 55" fill="none" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M32 8 V4" stroke="${O}" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="3.5" r="2.2" fill="#c7d2fe" stroke="${O}" stroke-width="1.4"/>
    <path d="M5 31 Q9 8 32 8 Q55 8 59 31 Q53 24 47 31 Q41 24 32 31 Q23 24 17 31 Q11 24 5 31 Z" fill="#6366f1" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 8 Q24 16 20 29 M32 8 Q40 16 44 29 M32 8 V30" fill="none" stroke="#a5b4fc" stroke-width="1.8"/>
    <path d="M12 20 Q16 13 24 11" stroke="#e0e7ff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M8 42 Q6 45 8 47 Q10 49 12 47 Q14 45 12 42 Q10 39 8 42 Z" fill="#7dd3fc" stroke="${O}" stroke-width="1.4"/>
    <path d="M54 46 Q52 49 54 51 Q56 53 58 51 Q60 49 58 46 Q56 43 54 46 Z" fill="#7dd3fc" stroke="${O}" stroke-width="1.4"/>
    <path d="M10 55 L11 58 L14 58.5 L11.7 60.3 L12.4 63 L10 61.4 L7.6 63 L8.3 60.3 L6 58.5 L9 58 Z" fill="#fde047"/>`),
  p('cactus', '선인장', '프리미엄', '#16a34a', `
    <path d="M25 34 L16 34 Q12 34 12 29 L12 23" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
    <path d="M25 34 L16 34 Q12 34 12 29 L12 23" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round"/>
    <path d="M39 30 L48 30 Q52 30 52 25 L52 19" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
    <path d="M39 30 L48 30 Q52 30 52 25 L52 19" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round"/>
    <rect x="25" y="14" width="14" height="35" rx="7" fill="#22c55e" stroke="${O}" stroke-width="2.5"/>
    <path d="M30 18 Q29 31 30 44" stroke="#86efac" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M24 22 l-2.5 -2 M40 25 l2.5 -2 M24 33 l-2.5 -2 M40 36 l2.5 -2 M24 43 l-2.5 -2 M40 44 l2.5 -2" stroke="#14532d" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="29.5" cy="28" r="1.6" fill="${O}"/><circle cx="34.5" cy="28" r="1.6" fill="${O}"/>
    <path d="M29.5 32 Q32 34.5 34.5 32" stroke="${O}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="11" r="4.6" fill="#f472b6" stroke="${O}" stroke-width="2"/>
    <circle cx="32" cy="11" r="1.8" fill="#fde047"/>
    <path d="M16 47 L48 47 L43 60 L21 60 Z" fill="#d97706" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="14" y="44" width="36" height="6" rx="2.5" fill="#b45309" stroke="${O}" stroke-width="2.2"/>
    <path d="M25 51 L39 51" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>`),
  p('mailbox', '마법 우체통', '프리미엄', '#ef4444', `
    <rect x="28" y="44" width="8" height="17" fill="#78350f" stroke="${O}" stroke-width="2.4"/>
    <path d="M20 44 H46 L50 57 H16 Z" fill="#b45309" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 22 Q16 11 27 11 L43 11 Q52 11 52 22 L52 45 L16 45 Z" fill="#ef4444" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M16 38 H52" stroke="#b91c1c" stroke-width="2.4"/>
    <rect x="22" y="22" width="24" height="5" rx="2.5" fill="#1e1b2e"/>
    <path d="M52 25 L60 22 L60 32 L52 30 Z" fill="#facc15" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <g transform="rotate(12 38 12)">
      <rect x="28" y="4" width="21" height="14" rx="1.6" fill="#f8fafc" stroke="${O}" stroke-width="1.8"/>
      <path d="M29 5 L38.5 12 L48 5" fill="none" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="38.5" cy="12.5" r="2.2" fill="#dc2626" stroke="${O}" stroke-width="1"/>
    </g>
    <path d="M10 12 L11 15.5 L14.5 16 L11.8 18.2 L12.7 21.8 L10 19.7 L7.3 21.8 L8.2 18.2 L5.5 16 L9 15.5 Z" fill="#fde047"/>
    <path d="M8 34 L9 37 L12 37.5 L9.7 39.3 L10.4 42 L8 40.4 L5.6 42 L6.3 39.3 L4 37.5 L7 37 Z" fill="#fde047" opacity=".9"/>`),
  p('lantern', '호롱불', '프리미엄', '#f59e0b', `
    <circle cx="32" cy="34" r="26" fill="#fde047" opacity=".16"/>
    <circle cx="32" cy="34" r="17" fill="#fde047" opacity=".22"/>
    <circle cx="32" cy="8" r="4.5" fill="none" stroke="${O}" stroke-width="2.4"/>
    <path d="M24 14 L40 14 L38 20 L26 20 Z" fill="#92400e" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="32" cy="36" rx="12" ry="15" fill="#fef9c3" stroke="${O}" stroke-width="2.4"/>
    <path d="M32 25 Q38 32 35 40 Q32 44 29 40 Q26 34 32 25 Z" fill="#fb923c" stroke="#ea580c" stroke-width="1.2"/>
    <path d="M32 31 Q34 35 32 39 Q30 35 32 31 Z" fill="#fde047"/>
    <path d="M23 26 L22 47 M41 26 L42 47" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <path d="M22 49 L42 49 L45 59 L19 59 Z" fill="#b45309" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M20 59 H44" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="32" cy="53" r="2" fill="#fde047"/>
    <path d="M7 18 L8.2 21.2 L11.5 21.6 L9 23.6 L9.8 26.8 L7 25 L4.2 26.8 L5 23.6 L2.5 21.6 L5.8 21.2 Z" fill="#fde047"/>
    <circle cx="57" cy="46" r="1.8" fill="#fde047"/><circle cx="9" cy="50" r="1.4" fill="#fbbf24"/>`),
  p('bell', '마법 종', '프리미엄', '#eab308', `
    <circle cx="32" cy="9" r="4.5" fill="#fde047" stroke="${O}" stroke-width="2.4"/>
    <path d="M32 14 Q47 14 49 35 L53 46 L11 46 L15 35 Q17 14 32 14 Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M26 18 Q20 24 19 35" fill="none" stroke="#fef9c3" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M38 20 Q45 26 46 36" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <rect x="8" y="45" width="48" height="6.5" rx="3.2" fill="#f59e0b" stroke="${O}" stroke-width="2.4"/>
    <circle cx="32" cy="56" r="5.2" fill="#92400e" stroke="${O}" stroke-width="2.2"/>
    <circle cx="30.2" cy="54.4" r="1.3" fill="#fde68a"/>
    <path d="M6 22 Q3 30 6 38 M58 22 Q61 30 58 38" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M54 8 L55.4 11.6 L59 12.2 L56.3 14.5 L57.1 18 L54 16 L50.9 18 L51.7 14.5 L49 12.2 L52.6 11.6 Z" fill="#fde047"/>
    <circle cx="10" cy="12" r="1.8" fill="#fde047"/>`),
  // 에픽
  p('genie', '마법 램프', '프리미엄', '#a855f7', `
    <path d="M55 25 Q50 18 57 12 Q63 6 54 2 Q49 0 46 4" fill="none" stroke="#c084fc" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M59 27 Q57 22 61 18" fill="none" stroke="#d8b4fe" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M14 37 Q4 32 6 43 Q8 48 15 45" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 37 Q4 32 6 43 Q8 48 15 45" fill="none" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M51 40 Q60 36 61 28 Q57 27 54 33" fill="#fde047" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 43 Q11 31 26 31 L38 31 Q51 31 54 43 Q54 49 32 49 Q10 49 10 43 Z" fill="#facc15" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 31 Q32 22 40 31 Z" fill="#fbbf24" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="32" cy="24" r="3.2" fill="#f59e0b" stroke="${O}" stroke-width="1.8"/>
    <circle cx="32" cy="40" r="3.4" fill="#ef4444" stroke="${O}" stroke-width="1.4"/><circle cx="30.8" cy="38.8" r="1" fill="#fecaca"/>
    <path d="M16 38 Q22 36 26 37" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="20" y="49" width="24" height="6" rx="3" fill="#b45309" stroke="${O}" stroke-width="2.2"/>
    <path d="M12 18 L13.4 21.6 L17 22.2 L14.3 24.5 L15.1 28 L12 26 L8.9 28 L9.7 24.5 L7 22.2 L10.6 21.6 Z" fill="#fde047"/>
    <circle cx="48" cy="14" r="1.8" fill="#fde047"/><circle cx="40" cy="8" r="1.3" fill="#e9d5ff"/>`),
  p('meteor', '유성', '프리미엄', '#f97316', `
    <path d="M60 3 Q48 8 45 18 Q38 14 36 24 Q29 20 29 31 Q24 34 27 41 L39 48 Q54 38 58 22 Q61 12 60 3 Z" fill="#f97316" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M54 10 Q45 16 43 25 Q37 23 34 31 Q31 34 33 39 Q44 36 50 24 Q54 16 54 10 Z" fill="#fde047"/>
    <path d="M48 18 Q44 24 42 30 Q37 30 36 34 Q42 34 46 26 Z" fill="#fef9c3"/>
    <path d="M12 44 L20 35 L31 36 L38 45 L34 55 L22 59 L11 52 Z" fill="#78716c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22 42 L28 40 L32 46 L27 52 L20 50 Z" fill="#57534e"/>
    <path d="M16 47 L21 44 L25 49 M24 53 L29 50" stroke="#fb923c" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cx="15" cy="52" r="1.6" fill="#44403c"/><circle cx="28" cy="57" r="1.4" fill="#44403c"/>
    <path d="M58 34 L59.2 37.2 L62.5 37.6 L60 39.6 L60.8 42.8 L58 41 L55.2 42.8 L56 39.6 L53.5 37.6 L56.8 37.2 Z" fill="#fde047"/>
    <path d="M6 28 L8 32 M10 20 L12 24" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>`),
  p('kettle', '주전자', '프리미엄', '#0ea5e9', `
    <path d="M16 30 Q3 27 3 39 Q3 49 14 47" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/>
    <path d="M16 30 Q3 27 3 39 Q3 49 14 47" fill="none" stroke="#0369a1" stroke-width="3" stroke-linecap="round"/>
    <path d="M49 38 L60 29 L57 24 L50 31 Z" fill="#38bdf8" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M14 31 Q14 22 23 22 L41 22 Q50 22 50 31 L52 47 Q52 56 32 56 Q12 56 12 47 Z" fill="#0ea5e9" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M19 28 Q16 40 19 50" fill="none" stroke="#bae6fd" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22 22 Q22 14 32 14 Q42 14 42 22 Z" fill="#0369a1" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="32" cy="12" r="3.2" fill="#e0f2fe" stroke="${O}" stroke-width="1.8"/>
    <circle cx="28" cy="42" r="2.2" fill="#f8fafc"/><circle cx="36" cy="42" r="2.2" fill="#f8fafc"/><circle cx="32" cy="49" r="2.2" fill="#f8fafc"/>
    <path d="M55 22 Q50 17 55 13 Q60 9 55 5 M61 26 Q57 22 60 18" fill="none" stroke="#e0f2fe" stroke-width="2.4" stroke-linecap="round"/>`),
  p('fortress', '요새', '프리미엄', '#64748b', `
    <path d="M4 57 Q32 51 60 57 L60 62 L4 62 Z" fill="#86efac" stroke="${O}" stroke-width="2.2"/>
    <path d="M7 34 L7 27 L12 27 L12 31 L17 31 L17 27 L22 27 L22 54 L7 54 Z" fill="#94a3b8" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M42 30 L42 23 L47 23 L47 27 L52 27 L52 23 L57 23 L57 54 L42 54 Z" fill="#94a3b8" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M20 24 L20 17 L25 17 L25 21 L29 21 L29 17 L35 17 L35 21 L39 21 L39 17 L44 17 L44 24 L44 54 L20 54 Z" fill="#cbd5e1" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M38 24 L38 54" stroke="#94a3b8" stroke-width="3"/>
    <path d="M27 54 L27 43 Q27 36 32 36 Q37 36 37 43 L37 54 Z" fill="#475569" stroke="${O}" stroke-width="2.2"/>
    <path d="M31 38 V52 M34 38 V52" stroke="#1e293b" stroke-width="1.4"/>
    <rect x="10" y="39" width="5" height="8" rx="2.5" fill="#fde047" stroke="${O}" stroke-width="1.4"/>
    <rect x="48" y="36" width="5" height="8" rx="2.5" fill="#fde047" stroke="${O}" stroke-width="1.4"/>
    <path d="M23 32 H28 M36 32 H41 M23 44 H24 M40 44 H41" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M14 27 V15 M14 15 L22 17 V21 L14 19" fill="#ef4444" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M50 23 V11 M50 11 L57 13 V17 L50 15" fill="#ef4444" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`),
  p('kaleidoscope', '만화경', '프리미엄', '#ec4899', `
    <path d="M8 46 L40 10 L52 20 L20 56 Z" fill="#ec4899" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M16 37 L28 47 M25 26 L37 36" stroke="#fde047" stroke-width="3.4"/>
    <path d="M12 49 L16 53 M45 14 L48 18" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="48" cy="16" r="11" fill="#fdf2f8" stroke="${O}" stroke-width="2.4"/>
    <path d="M48 16 L48 7 M48 16 L56 11.5 M48 16 L56 20.5 M48 16 L48 25 M48 16 L40 20.5 M48 16 L40 11.5" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M48 16 L48 7 M48 16 L56 20.5 M48 16 L40 20.5" stroke="#f472b6"/>
    <path d="M48 16 L56 11.5 M48 16 L48 25 M48 16 L40 11.5" stroke="#38bdf8"/>
    <circle cx="48" cy="16" r="2.6" fill="#fde047" stroke="${O}" stroke-width="1.2"/>
    <circle cx="48" cy="9" r="1.6" fill="#a855f7"/><circle cx="54" cy="19" r="1.6" fill="#22c55e"/><circle cx="42" cy="19" r="1.6" fill="#f97316"/>
    <path d="M59 3 L60.2 6.2 L63.4 6.6 L61 8.6 L61.8 11.8 L59 10 L56.2 11.8 L57 8.6 L54.6 6.6 L57.8 6.2 Z" fill="#fde047"/>
    <circle cx="6" cy="30" r="1.8" fill="#f9a8d4"/><circle cx="30" cy="60" r="1.6" fill="#fde047"/>`),
  // 신화
  p('clocktower', '시계탑', '프리미엄', '#0f766e', `
    <path d="M16 27 L32 6 L48 27 Z" fill="#0f766e" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 6 V3" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="2.6" r="2" fill="#fde047" stroke="${O}" stroke-width="1.2"/>
    <path d="M22 27 L32 12 L32 27 Z" fill="#115e59" opacity=".7"/>
    <rect x="21" y="27" width="22" height="30" fill="#e2e8f0" stroke="${O}" stroke-width="2.5"/>
    <rect x="37" y="27" width="6" height="30" fill="#cbd5e1"/>
    <path d="M21 36 H43 M21 48 H43" stroke="#94a3b8" stroke-width="1.4"/>
    <circle cx="32" cy="36" r="8.6" fill="#fef9c3" stroke="${O}" stroke-width="2.4"/>
    <circle cx="32" cy="36" r="6.4" fill="none" stroke="#f59e0b" stroke-width="1.2"/>
    <path d="M32 36 L32 30.5 M32 36 L36.5 38.5" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="32" cy="36" r="1.6" fill="#ef4444"/>
    <path d="M32 28.2 V30 M32 42 V43.8 M24.2 36 H26 M38 36 H39.8" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M28 55 L28 48 Q28 44 32 44 Q36 44 36 48 L36 55 Z" fill="#334155" stroke="${O}" stroke-width="1.8"/>
    <path d="M30.5 50 H33.5 M30.5 53 H33.5" stroke="#fde047" stroke-width="1.6"/>
    <rect x="17" y="56" width="30" height="5" rx="2" fill="#94a3b8" stroke="${O}" stroke-width="2.2"/>
    <path d="M3 16 Q6 12 9 16 Q12 12 15 16" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M50 12 Q53 9 56 12 Q58 10 61 12" fill="none" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round"/>`),
  p('armillary', '천구의', '프리미엄', '#1d4ed8', `
    <path d="M22 59 L42 59 L37 50 L27 50 Z" fill="#b45309" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="30" y="44" width="4" height="7" fill="#a16207" stroke="${O}" stroke-width="2"/>
    <g fill="none" stroke="${O}" stroke-width="6.4">
      <ellipse cx="32" cy="27" rx="24" ry="8.4" transform="rotate(-28 32 27)"/>
      <ellipse cx="32" cy="27" rx="24" ry="8.4" transform="rotate(34 32 27)"/>
      <ellipse cx="32" cy="27" rx="9.4" ry="21" transform="rotate(12 32 27)"/>
    </g>
    <g fill="none" stroke="#facc15" stroke-width="3">
      <ellipse cx="32" cy="27" rx="24" ry="8.4" transform="rotate(-28 32 27)"/>
      <ellipse cx="32" cy="27" rx="24" ry="8.4" transform="rotate(34 32 27)"/>
      <ellipse cx="32" cy="27" rx="9.4" ry="21" transform="rotate(12 32 27)"/>
    </g>
    <circle cx="32" cy="27" r="8.4" fill="#1d4ed8" stroke="${O}" stroke-width="2.4"/>
    <path d="M28 23 Q30 20 34 21" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>
    <circle cx="36" cy="31" r="1.4" fill="#fde047"/><circle cx="29" cy="30" r="1" fill="#bfdbfe"/>
    <path d="M54 13 L55 16 L58 16.4 L55.8 18.2 L56.5 21 L54 19.4 L51.5 21 L52.2 18.2 L50 16.4 L53 16 Z" fill="#fde047"/>
    <circle cx="8" cy="40" r="1.6" fill="#fde047"/><circle cx="58" cy="38" r="1.4" fill="#93c5fd"/>`),
  p('thunderdrum', '천둥북', '프리미엄', '#7c3aed', `
    <path d="M6 7 L25 20 M58 7 L39 20" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M6 7 L25 20 M58 7 L39 20" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <circle cx="6" cy="7" r="3.4" fill="#fde047" stroke="${O}" stroke-width="1.6"/><circle cx="58" cy="7" r="3.4" fill="#fde047" stroke="${O}" stroke-width="1.6"/>
    <path d="M12 24 Q32 16 52 24 L52 46 Q32 54 12 46 Z" fill="#7c3aed" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="23" rx="20" ry="6" fill="#fef3c7" stroke="${O}" stroke-width="2.2"/>
    <path d="M12 42 Q32 50 52 42" fill="none" stroke="#4c1d95" stroke-width="2.8"/>
    <path d="M32 28 L24 37 L30.5 37 L27 47 L40 34 L33.5 34 Z" fill="#fde047" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="16" cy="33" r="1.8" fill="#fde047"/><circle cx="48" cy="33" r="1.8" fill="#fde047"/>
    <path d="M55 26 L60 22 L57 30 L62 30" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M3 30 L8 26 L6 33 L10 33" fill="none" stroke="#fde047" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`),
  p('vine', '덩굴', '프리미엄', '#16a34a', `
    <path d="M30 61 Q18 55 24 45 Q30 36 40 38 Q52 39 49 28 Q46 18 36 15 Q27 12 25 7" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
    <path d="M30 61 Q18 55 24 45 Q30 36 40 38 Q52 39 49 28 Q46 18 36 15 Q27 12 25 7" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>
    <path d="M23 51 Q13 47 9 53 Q16 59 23 55 Z" fill="#4ade80" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M45 43 Q56 40 59 47 Q52 52 45 47 Z" fill="#22c55e" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M39 36 Q47 28 53 33 Q48 41 39 36 Z" fill="#4ade80" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M30 34 Q21 27 15 32 Q20 40 30 34 Z" fill="#22c55e" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M36 15 Q44 9 48 14 Q43 21 36 15 Z" fill="#4ade80" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M53 19 Q60 15 61 21 Q59 27 53 24" fill="none" stroke="#16a34a" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="25" cy="7" r="3.4" fill="#f472b6" stroke="${O}" stroke-width="1.6"/><circle cx="19" cy="10" r="3.2" fill="#f472b6" stroke="${O}" stroke-width="1.6"/><circle cx="30" cy="11" r="3.2" fill="#f472b6" stroke="${O}" stroke-width="1.6"/><circle cx="21.5" cy="15" r="2.8" fill="#f9a8d4" stroke="${O}" stroke-width="1.4"/><circle cx="29" cy="16" r="2.8" fill="#f9a8d4" stroke="${O}" stroke-width="1.4"/><circle cx="25" cy="11" r="2.8" fill="#fde047" stroke="${O}" stroke-width="1.4"/>
    <circle cx="54" cy="52" r="4.2" fill="#fde047" stroke="${O}" stroke-width="1.8"/><path d="M54 48 Q57 44 60 46 Q57 49 54 48 Z" fill="#4ade80" stroke="${O}" stroke-width="1.2"/>
    <path d="M38 46 Q36 50 39 52" fill="none" stroke="#86efac" stroke-width="1.8" stroke-linecap="round"/>`),
  p('jewelbox', '보석함', '프리미엄', '#f43f5e', `
    <path d="M10 34 Q10 12 32 12 Q54 12 54 34 Z" fill="#881337" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M15 32 Q16 17 32 17 Q48 17 49 32 Z" fill="#fb7185"/>
    <path d="M15 32 Q22 27 29 32 M35 32 Q42 27 49 32" fill="none" stroke="#be123c" stroke-width="1.6"/>
    <path d="M32 2 L39 11 L32 20 L25 11 Z" fill="#38bdf8" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M25 11 H39 M32 2 V20" stroke="#fff" stroke-width="1.1" opacity=".7"/>
    <circle cx="19" cy="27" r="3.4" fill="#fde047" stroke="${O}" stroke-width="1.4"/><circle cx="45" cy="27" r="3.4" fill="#f472b6" stroke="${O}" stroke-width="1.4"/>
    <path d="M22 34 L54 34 L50 57 L26 57 Z" fill="#be123c" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 37 L52 37" stroke="#fde047" stroke-width="2.4"/>
    <rect x="35" y="33" width="7" height="7" rx="1.6" fill="#fde047" stroke="${O}" stroke-width="1.6"/><circle cx="38.5" cy="36.5" r="1.4" fill="#7f1d1d"/>
    <path d="M28 47 Q34 51 40 47" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M7 8 L8.4 11.6 L12 12.2 L9.3 14.5 L10.1 18 L7 16 L3.9 18 L4.7 14.5 L2 12.2 L5.6 11.6 Z" fill="#fde047"/>
    <path d="M58 12 L59 14.6 L62 15 L59.7 16.9 L60.4 19.8 L58 18.2 L55.6 19.8 L56.3 16.9 L54 15 L57 14.6 Z" fill="#fde047"/>`),
  // 전설
  p('phoenixwing', '불꽃 날개', '프리미엄', '#ef4444', `
    <path d="M30 33 Q14 9 2 12 Q9 20 7 28 Q14 23 17 33 Q22 27 26 37 Z" fill="#ef4444" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M34 33 Q50 9 62 12 Q55 20 57 28 Q50 23 47 33 Q42 27 38 37 Z" fill="#ef4444" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M27 33 Q16 16 9 18 Q14 23 12 29 Q18 25 22 37 Z" fill="#fb923c"/>
    <path d="M37 33 Q48 16 55 18 Q50 23 52 29 Q46 25 42 37 Z" fill="#fb923c"/>
    <path d="M6 15 Q12 22 16 28 M58 15 Q52 22 48 28" fill="none" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M28 41 Q24 52 32 61 Q40 52 36 41 Z" fill="#fb923c" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M30 44 Q28 51 32 57 Q36 51 34 44 Z" fill="#fde047"/>
    <circle cx="32" cy="35" r="6.4" fill="#fde047" stroke="${O}" stroke-width="2.2"/>
    <circle cx="32" cy="35" r="3" fill="#fff7ed"/>
    <path d="M10 6 L12 10 M54 6 L52 10 M32 2 V6" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="6" cy="40" r="1.6" fill="#fde047"/><circle cx="58" cy="40" r="1.6" fill="#fde047"/>`),
  p('midas', '미다스의 손', '프리미엄', '#eab308', `
    <ellipse cx="26" cy="11" rx="6" ry="3.4" fill="#fde047" stroke="${O}" stroke-width="1.8" transform="rotate(-15 26 11)"/>
    <ellipse cx="26" cy="11" rx="2.4" ry="1.2" fill="#d97706" transform="rotate(-15 26 11)"/>
    <circle cx="39" cy="9" r="4.4" fill="#facc15" stroke="${O}" stroke-width="1.8"/><circle cx="39" cy="9" r="1.6" fill="#d97706"/>
    <circle cx="47" cy="17" r="3.2" fill="#fde047" stroke="${O}" stroke-width="1.6"/>
    <path d="M22 57 L22 44 Q13 40 11 32 Q10 26 15 26 Q19 26 20 33 L22 25 Q23 19 27 20 Q30 21 29 27 L30 21 Q31 16 35 17 Q38 18 36 25 L38 23 Q41 18 44 21 Q46 24 43 30 Q48 32 45 39 Q41 45 36 45 L36 57 Z" fill="#fbbf24" stroke="${O}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M27 20 Q28 26 27 31 M35 17 Q34 23 34 28 M43 21 Q41 26 40 29" fill="none" stroke="#d97706" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M24 38 Q30 42 36 39" fill="none" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
    <rect x="20" y="56" width="18" height="6" rx="2.4" fill="#fde047" stroke="${O}" stroke-width="2.2"/>
    <path d="M24 59 H34" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M54 6 L55.2 9.2 L58.5 9.6 L56 11.6 L56.8 14.8 L54 13 L51.2 14.8 L52 11.6 L49.5 9.6 L52.8 9.2 Z" fill="#fde047"/>
    <circle cx="10" cy="14" r="1.8" fill="#fde047"/><circle cx="58" cy="30" r="1.5" fill="#fbbf24"/>`),
  p('dragonarmor', '용의 갑옷', '프리미엄', '#0d9488', `
    <path d="M24 13 Q20 5 13 4 Q18 9 20 15 Z M40 13 Q44 5 51 4 Q46 9 44 15 Z" fill="#fde047" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8 19 Q3 27 11 32 L16 25 Q12 23 15 17 Z" fill="#14b8a6" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M56 19 Q61 27 53 32 L48 25 Q52 23 49 17 Z" fill="#14b8a6" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 16 L28 12 L32 17 L36 12 L48 16 L52 31 Q52 48 32 59 Q12 48 12 31 Z" fill="#0d9488" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M23 31 Q32 35 41 31 L39 43 Q32 51 25 43 Z" fill="#5eead4" stroke="${O}" stroke-width="1.8"/>
    <path d="M26 37 Q32 41 38 37 M28 43 Q32 46 36 43" fill="none" stroke="#115e59" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M18 20 L26 17 M46 20 L38 17 M17 27 L17 36 M47 27 L47 36" fill="none" stroke="#115e59" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <path d="M32 23 L37 29 L32 35 L27 29 Z" fill="#fde047" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M32 26 L34 29 L32 32 L30 29 Z" fill="#fff"/>
    <circle cx="20" cy="46" r="1.6" fill="#fde047"/><circle cx="44" cy="46" r="1.6" fill="#fde047"/>`),
  p('blackpearl', '블랙펄', '프리미엄', '#1e3a8a', `
    <path d="M8 31 Q14 7 32 7 Q50 7 56 31 Q42 23 32 23 Q22 23 8 31 Z" fill="#a5b4fc" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 23 Q22 12 32 10 M32 23 V10 M46 23 Q42 12 32 10" fill="none" stroke="#6366f1" stroke-width="1.6"/>
    <path d="M6 44 Q10 30 32 30 Q54 30 58 44 Q50 60 32 60 Q14 60 6 44 Z" fill="#c7d2fe" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12 44 Q16 34 32 34 Q48 34 52 44 Q44 54 32 54 Q20 54 12 44 Z" fill="#fbcfe8" stroke="${O}" stroke-width="1.8"/>
    <circle cx="32" cy="38" r="14" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="2.4 3.4" opacity=".85"/>
    <circle cx="32" cy="37" r="10.4" fill="#1e3a8a" stroke="${O}" stroke-width="2.4"/>
    <path d="M24.5 33 Q28 27.5 35 28.5" fill="none" stroke="#93c5fd" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="36" cy="32" r="1.6" fill="#e0f2fe"/>
    <path d="M36 40 Q40 39 42 36" fill="none" stroke="#c084fc" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>
    <path d="M13 47 Q22 55 32 55 Q42 55 51 47 Q42 51 32 51 Q22 51 13 47 Z" fill="#fbcfe8" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M10 45 Q14 36 20 36 M54 45 Q50 36 44 36 M14 50 L20 46 M50 50 L44 46 M32 59 V54" fill="none" stroke="#818cf8" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="12" cy="24" r="1.6" fill="#93c5fd"/><circle cx="52" cy="20" r="1.3" fill="#93c5fd"/><circle cx="46" cy="14" r="1" fill="#e0f2fe"/>
    <path d="M10 12 L11.2 15.2 L14.5 15.6 L12 17.6 L12.8 20.8 L10 19 L7.2 20.8 L8 17.6 L5.5 15.6 L8.8 15.2 Z" fill="#fde047"/>`),
  // 트랄랄레로 트랄랄라 (전설): 파란/짙은 회색 등 + 흰 배 상어, 길쭉한 세 다리 + 파란·흰 스니커즈, 등지느러미·꼬리, 검은 눈·눈썹·아가미 3줄
  p('tralalero', '트랄랄레로 트랄랄라', '프리미엄', '#2f6f9f', `
    <path d="M53 17 Q62 8 62 15 Q59 21 56 24 Q60 30 61 38 Q53 34 52 27 Z" fill="#3b82f6" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M25 8 Q29 1 39 3 Q35 8 37 13 Z" fill="#3b82f6" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M5 22 Q6 10 18 7 Q32 4 44 11 Q52 15 55 23 Q53 31 44 35 Q32 40 18 38 Q7 36 5 22 Z" fill="#f8fafc" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M5 22 Q6 10 18 7 Q32 4 44 11 Q52 15 55 23 Q46 20 36 23 Q20 26 5 22 Z" fill="#2f6f9f" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M9 14 Q14 10 20 9" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round"/>
    <path d="M22 15 Q24 19 22 23 M25.5 14.5 Q27.5 18.5 25.5 22.5 M29 15 Q31 19 29 23" fill="none" stroke="#1e3a5f" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="14" cy="16" r="2.8" fill="#0b1220"/><circle cx="14.8" cy="15.2" r=".9" fill="#fff"/>
    <path d="M9 11.5 Q13.5 10 18.5 13" fill="none" stroke="#0b1220" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M7 23 Q12 26 17 24" fill="none" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12.5 24.8 L14 27.6 L15.6 25 Z" fill="#fff" stroke="${O}" stroke-width=".8"/>
    <path d="M12 34 Q8 38 9 42" fill="none" stroke="#93c5fd" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <path d="M19 36 L17 47" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M19 36 L17 47" stroke="#2f6f9f" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M33 36 L35 47" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M33 36 L35 47" stroke="#2f6f9f" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M47 33 L49 41" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/><path d="M47 33 L49 41" stroke="#2f6f9f" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M8 49 Q8 42.5 15 42.5 Q23 42.5 24 49 L24.5 53 L7.5 53 Z" fill="#2563eb" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M7 51.5 L25 51.5 L24.5 55.5 L7.5 55.5 Z" fill="#f8fafc" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="10.8" cy="49.6" rx="3.4" ry="2.6" fill="#fff" stroke="${O}" stroke-width="1.2"/>
    <path d="M15.5 45.2 L20.5 46.8 M14.8 47.8 L20 49.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M27 50 Q27 43 34 43 Q42 43 43 50 L43.5 54 L26.5 54 Z" fill="#2563eb" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M26 52.5 L44 52.5 L43.5 56.5 L26.5 56.5 Z" fill="#f8fafc" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="29.6" cy="50.6" rx="3.4" ry="2.6" fill="#fff" stroke="${O}" stroke-width="1.2"/>
    <path d="M34.5 46.2 L39.5 47.8 M33.8 48.8 L39 50.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M44 42 Q44 37.5 48.5 37.5 Q54 37.5 54.5 42 L55 45 L43.5 45 Z" fill="#38bdf8" stroke="${O}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M43 43.5 L55.5 43.5 L55 46.5 L43.5 46.5 Z" fill="#f8fafc" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="45.8" cy="41.3" rx="2.2" ry="1.7" fill="#fff" stroke="${O}" stroke-width="1"/>
    <path d="M48 39.2 L51.5 40.2" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M3 61 Q8 59 13 61 M20 62 Q25 60 30 62 M38 61 Q44 59 50 61" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round" opacity=".85"/>`),
  // 초월
  p('sunpalace', '태양궁', '프리미엄', '#f59e0b', `
    <circle cx="32" cy="12" r="8" fill="#fde047" stroke="${O}" stroke-width="2.2"/>
    <path d="M32 2 V1 M22 12 H19 M42 12 H45 M25 5 L23.2 3.2 M39 5 L40.8 3.2 M25 19 L23.2 20.8 M39 19 L40.8 20.8" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M9 30 L32 18 L55 30 Z" fill="#fbbf24" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="32" cy="26" r="2.8" fill="#ef4444" stroke="${O}" stroke-width="1.4"/>
    <rect x="12" y="30" width="6" height="21" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <rect x="24" y="30" width="6" height="21" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <rect x="34" y="30" width="6" height="21" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <rect x="46" y="30" width="6" height="21" fill="#fef3c7" stroke="${O}" stroke-width="2"/>
    <path d="M13.5 33 V48 M25.5 33 V48 M35.5 33 V48 M47.5 33 V48" stroke="#f59e0b" stroke-width="1.3" opacity=".7"/>
    <path d="M10 30 H54 M9 33 H55" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="7" y="51" width="50" height="5" rx="1.5" fill="#f59e0b" stroke="${O}" stroke-width="2.2"/>
    <rect x="4" y="56" width="56" height="5" rx="1.5" fill="#d97706" stroke="${O}" stroke-width="2.2"/>
    <path d="M14 40 H16 M26 40 H28 M36 40 H38 M48 40 H50" stroke="#fbbf24" stroke-width="1.6"/>
    <path d="M58 8 L59.2 11.2 L62.5 11.6 L60 13.6 L60.8 16.8 L58 15 L55.2 16.8 L56 13.6 L53.5 11.6 L56.8 11.2 Z" fill="#fde047"/>
    <circle cx="5" cy="22" r="1.6" fill="#fde047"/>`),
  p('voiddice', '공허 주사위', '프리미엄', '#6d28d9', `
    <ellipse cx="32" cy="36" rx="28" ry="10" fill="none" stroke="#a78bfa" stroke-width="2" stroke-dasharray="5 4" transform="rotate(-18 32 36)" opacity=".85"/>
    <ellipse cx="32" cy="36" rx="24" ry="5" fill="none" stroke="#c4b5fd" stroke-width="1.4" transform="rotate(-18 32 36)" opacity=".6"/>
    <path d="M32 6 L53 17 L32 28 L11 17 Z" fill="#a78bfa" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M11 17 L32 28 L32 53 L11 42 Z" fill="#7c3aed" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M53 17 L32 28 L32 53 L53 42 Z" fill="#4c1d95" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="32" cy="17" r="2.8" fill="#f0abfc" stroke="${O}" stroke-width="1.2"/>
    <circle cx="17" cy="24" r="2.2" fill="#e9d5ff"/><circle cx="26" cy="38" r="2.2" fill="#e9d5ff"/><circle cx="17" cy="35" r="2.2" fill="#e9d5ff"/>
    <circle cx="47" cy="24" r="2.2" fill="#c4b5fd"/><circle cx="38" cy="38" r="2.2" fill="#c4b5fd"/><circle cx="47" cy="35" r="2.2" fill="#c4b5fd"/>
    <path d="M32 6 V4 M11 17 L6 14 M53 17 L58 14" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <path d="M6 8 L7.4 11.6 L11 12.2 L8.3 14.5 L9.1 18 L6 16 L2.9 18 L3.7 14.5 L1 12.2 L4.6 11.6 Z" fill="#e9d5ff"/>
    <circle cx="57" cy="6" r="1.8" fill="#fde047"/><circle cx="60" cy="46" r="1.5" fill="#c4b5fd"/><circle cx="4" cy="52" r="1.5" fill="#c4b5fd"/>
    <path d="M56 56 Q60 52 60 58 Q60 62 56 61" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round"/>`),
  p('archangel', '수호 천사', '프리미엄', '#38bdf8', `
    <ellipse cx="32" cy="9" rx="9" ry="2.8" fill="none" stroke="#fde047" stroke-width="2.6"/>
    <path d="M28 27 Q12 10 2 17 Q10 20 8 29 Q16 25 18 35 Q24 29 28 39 Z" fill="#e0f2fe" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M36 27 Q52 10 62 17 Q54 20 56 29 Q48 25 46 35 Q40 29 36 39 Z" fill="#e0f2fe" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 21 Q16 24 22 30 M54 21 Q48 24 42 30 M14 29 Q20 30 24 35 M50 29 Q44 30 40 35" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M22 26 Q22 22 32 22 Q42 22 42 26 L44 46 Q38 58 32 61 Q26 58 20 46 Z" fill="#f0f9ff" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 44 Q24 34 32 34 Q40 34 40 44 Q36 49 32 51 Q28 49 24 44 Z" fill="#bae6fd" stroke="${O}" stroke-width="1.8"/>
    <path d="M32 37 L33.6 40.6 L37.5 41 L34.6 43.5 L35.5 47.4 L32 45.4 L28.5 47.4 L29.4 43.5 L26.5 41 L30.4 40.6 Z" fill="#fff" stroke="${O}" stroke-width="1"/>
    <circle cx="32" cy="18" r="7.2" fill="#fde9d0" stroke="${O}" stroke-width="2.3"/>
    <path d="M24.8 17 Q25.5 9.5 32 9.5 Q38.5 9.5 39.2 17 Q36 13.5 32 13.5 Q28 13.5 24.8 17 Z" fill="#fbbf24" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M28 18.6 Q29.6 20.4 31 18.6 M33 18.6 Q34.4 20.4 36 18.6" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M30.4 22 Q32 23.2 33.6 22" fill="none" stroke="#b45309" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M12 44 V54 Q22 54 26 48" fill="none" stroke="#e0f2fe" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <path d="M52 44 V54 Q42 54 38 48" fill="none" stroke="#e0f2fe" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <path d="M8 8 L9.4 11.6 L13 12.2 L10.3 14.5 L11.1 18 L8 16 L4.9 18 L5.7 14.5 L3 12.2 L6.6 11.6 Z" fill="#fde047"/>
    <circle cx="57" cy="36" r="1.6" fill="#fde047"/><circle cx="6" cy="38" r="1.4" fill="#7dd3fc"/>`),
  p('starmap', '별자리 지도', '프리미엄', '#4f46e5', `
    <rect x="12" y="11" width="40" height="43" rx="3" fill="#fef3c7" stroke="${O}" stroke-width="2.5"/>
    <rect x="6" y="10" width="9" height="45" rx="4.5" fill="#fde68a" stroke="${O}" stroke-width="2.4"/>
    <rect x="49" y="10" width="9" height="45" rx="4.5" fill="#fde68a" stroke="${O}" stroke-width="2.4"/>
    <path d="M10.5 14 Q8 32 10.5 51 M53.5 14 Q56 32 53.5 51" fill="none" stroke="#d97706" stroke-width="1.5"/>
    <path d="M18 25 L28 20 L35 30 L44 23 L46 35 L36 41 L27 40 L22 34 Z" fill="none" stroke="#4f46e5" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="18" cy="25" r="2" fill="#facc15" stroke="${O}" stroke-width="1"/><circle cx="28" cy="20" r="1.6" fill="#facc15" stroke="${O}" stroke-width="1"/>
    <circle cx="44" cy="23" r="2" fill="#facc15" stroke="${O}" stroke-width="1"/><circle cx="46" cy="35" r="1.6" fill="#facc15" stroke="${O}" stroke-width="1"/>
    <circle cx="36" cy="41" r="1.8" fill="#facc15" stroke="${O}" stroke-width="1"/><circle cx="27" cy="40" r="1.4" fill="#facc15" stroke="${O}" stroke-width="1"/>
    <path d="M35 24 L36.6 28.2 L40.8 28.6 L37.6 31.2 L38.6 35.4 L35 33.2 L31.4 35.4 L32.4 31.2 L29.2 28.6 L33.4 28.2 Z" fill="#facc15" stroke="${O}" stroke-width="1.2"/>
    <path d="M17 49 Q26 45 35 49" fill="none" stroke="#818cf8" stroke-width="1.8" stroke-dasharray="3 2.4" stroke-linecap="round"/>
    <circle cx="43" cy="50" r="3.6" fill="#fff" stroke="#4f46e5" stroke-width="1.4"/>
    <path d="M43 47 V53 M40 50 H46" stroke="#4f46e5" stroke-width="1"/>
    <path d="M5 4 L6.2 7.2 L9.4 7.6 L7 9.6 L7.8 12.8 L5 11 L2.2 12.8 L3 9.6 L0.6 7.6 L3.8 7.2 Z" fill="#fde047"/>
    <path d="M59 3 L60.2 6.2 L63.4 6.6 L61 8.6 L61.8 11.8 L59 10 L56.2 11.8 L57 8.6 L54.6 6.6 L57.8 6.2 Z" fill="#fde047"/>
    <circle cx="59" cy="58" r="1.6" fill="#fde047"/><circle cx="5" cy="59" r="1.4" fill="#a5b4fc"/>`),
  // 퉁퉁퉁퉁퉁퉁퉁 사후르 (초월): 원통형 나무 몸통(켄통안), 커다랗고 동그란 응시하는 눈 + 입, 마른 나무 팔다리·맨발, 나무 야구방망이
  p('tungsahur', '퉁퉁퉁퉁퉁퉁퉁 사후르', '프리미엄', '#c9884a', `
    <ellipse cx="32" cy="62.5" rx="20" ry="1.6" fill="#000" opacity=".18"/>
    <path d="M19 15 Q19 11 23 11 L39 11 Q43 11 43 15 L44 43 Q44 47 31 47 Q18 47 18 43 Z" fill="#c9884a" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M22.5 15 Q22 30 22 44" fill="none" stroke="#e0a96d" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
    <path d="M40 15 Q40 30 40 44" fill="none" stroke="#9a5b24" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
    <path d="M27 14 Q26 30 27 45 M34.5 14 Q35.5 30 34.5 45" fill="none" stroke="#a86a2e" stroke-width="1.2"/>
    <path d="M30.5 16 L30.5 21 M31.5 34 L31.5 38" stroke="#8a5a2b" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M20 13 Q31 9 42 13" fill="none" stroke="#e0a96d" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="26" cy="23.5" rx="5.4" ry="5.8" fill="#fff" stroke="${O}" stroke-width="2"/>
    <ellipse cx="37.5" cy="23.5" rx="5.4" ry="5.8" fill="#fff" stroke="${O}" stroke-width="2"/>
    <circle cx="27" cy="24.4" r="2.6" fill="#3b2314"/><circle cx="38.5" cy="24.4" r="2.6" fill="#3b2314"/>
    <circle cx="26" cy="23.2" r=".9" fill="#fff"/><circle cx="37.5" cy="23.2" r=".9" fill="#fff"/>
    <path d="M19.5 17.2 Q25 14.5 31 17.5 M44.5 17.2 Q39 14.5 33 17.5" fill="none" stroke="#2b1a0e" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M23.5 31 Q31.5 35 39.5 31 Q38 39.5 31.5 39.5 Q25 39.5 23.5 31 Z" fill="#4a1d12" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M25.6 32.4 Q31.5 35.2 37.4 32.4 L36.6 34.4 Q31.5 36.8 26.4 34.4 Z" fill="#fff"/>
    <ellipse cx="31.5" cy="37.4" rx="3.8" ry="1.8" fill="#f87171"/>
    <ellipse cx="21.5" cy="29" rx="2.2" ry="1.4" fill="#fca5a5" opacity=".65"/><ellipse cx="41.5" cy="29" rx="2.2" ry="1.4" fill="#fca5a5" opacity=".65"/>
    <path d="M19 29 Q10 31 9 39 Q8.5 44 12 47" fill="none" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M19 29 Q10 31 9 39 Q8.5 44 12 47" fill="none" stroke="#e0a96d" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="12.5" cy="48" r="3.2" fill="#f0c08a" stroke="${O}" stroke-width="1.8"/>
    <path d="M43 30 Q52 30 54 25" fill="none" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M43 30 Q52 30 54 25" fill="none" stroke="#e0a96d" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M53 6 Q56 3 59 5 Q63 13 61.5 25 Q59.5 38 58.5 46 L58.5 51 L55.5 51 L55.5 46 Q53.5 36 52.5 25 Q51.5 15 53 6 Z" fill="#deb887" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M56.5 9 Q55 20 56 30" fill="none" stroke="#b98a55" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M54.5 43 L59 43 L58.5 50 L55.5 50 Z" fill="#8b5a2b" stroke="${O}" stroke-width="1.4"/>
    <ellipse cx="57" cy="52.5" rx="3" ry="1.8" fill="#deb887" stroke="${O}" stroke-width="1.6"/>
    <circle cx="55" cy="25.5" r="3.4" fill="#f0c08a" stroke="${O}" stroke-width="1.8"/>
    <path d="M25 47 Q24 52 26 54 Q24 57 25 60" fill="none" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M25 47 Q24 52 26 54 Q24 57 25 60" fill="none" stroke="#e0a96d" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M37 47 Q38 52 36 54 Q38 57 37 60" fill="none" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M37 47 Q38 52 36 54 Q38 57 37 60" fill="none" stroke="#e0a96d" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="25.6" cy="54" r="2.2" fill="#e0a96d" stroke="${O}" stroke-width="1.4"/><circle cx="36.4" cy="54" r="2.2" fill="#e0a96d" stroke="${O}" stroke-width="1.4"/>
    <path d="M19.5 60 Q20.5 57 25.5 58 Q30 59 30 62 L18 62 Z" fill="#f0c08a" stroke="${O}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M20 60 L18.5 61 M22.5 59.5 L21.5 61.5" stroke="${O}" stroke-width="1" stroke-linecap="round"/>
    <path d="M33 62 Q33 59 38 58 Q43 57 44.5 60 L44 62 Z" fill="#f0c08a" stroke="${O}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M42 59.5 L44 60.5 M40 59 L41.5 61" stroke="${O}" stroke-width="1" stroke-linecap="round"/>`),
];

/** 동물은 말이 아니라 펫으로만 쓴다 */
export const ANIMAL_IDS = new Set([
  'whale', 'cat', 'dog', 'penguin', 'rabbit', 'fox', 'dragon', 'unicorn', 'dino', 'duck', 'panda', 'giraffe', 'turtle',
  'kimbapsaur', 'fanowl', 'bungeoppang', 'ramenoctopus', 'hamster', 'bee', 'shark', 'kraken', 'thunderbird', 'dragonking', 'starwhale',
  'chick', 'frog', 'parrot', 'hedgehog', 'koala', 'phoenix',
]);

export const PIECES: PieceDef[] = ALL.filter((p) => !ANIMAL_IDS.has(p.id));
/** 펫 그림 (예전에 말이었던 동물 포함) */
export const PET_ART: PieceDef[] = ALL.filter((p) => ANIMAL_IDS.has(p.id));

export const PIECE_IDS = PIECES.map((p) => p.id);

/** 말 그림. 예전 게임에 남아 있는 동물 말도 그림은 보이도록 펫 그림까지 찾아본다 */
export function pieceById(id: string) {
  return PIECES.find((p) => p.id === id) ?? PET_ART.find((p) => p.id === id) ?? PIECES[0];
}
export function petArt(id: string) {
  return PET_ART.find((p) => p.id === id) ?? null;
}
