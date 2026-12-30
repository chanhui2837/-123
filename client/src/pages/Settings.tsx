import { useEffect, useRef, useState } from 'react';
import { api, emit, type Me, type UserSettings } from '../api';
import { COLOR_CHOICES } from '@shared/colors';
import { useApp } from '../store';
import { PageShell, Toggle, useToast } from '../components/ui';
import { sound } from '../sound';

export function SettingsForm({ compact }: { compact?: boolean }) {
  const { me, setMe } = useApp();
  const toast = useToast();
  const [s, setS] = useState<UserSettings>(me!.settings);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    sound.apply(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      api<{ user: Me }>('/api/me', { method: 'PATCH', body: { settings: s } })
        .then((r) => {
          setMe(r.user);
          emit('party:refresh').catch(() => {});
        })
        .catch((e) => toast({ kind: 'error', text: `설정 저장 실패: ${e.message}` }));
    }, 500);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const slider = (key: 'master' | 'sfx' | 'bgm', label: string, disabled?: boolean) => (
    <div className={disabled ? 'opacity-40' : ''}>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-white/50">{Math.round(s[key] * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={s[key]}
        disabled={disabled}
        onChange={(e) => setS({ ...s, [key]: Number(e.target.value) })}
        onPointerUp={() => key !== 'bgm' && sound.play('coin')}
        className="w-full"
      />
    </div>
  );

  return (
    <div className={compact ? 'space-y-4' : 'grid gap-5 md:grid-cols-2'}>
      <div className="panel space-y-4 p-5">
        <div className="font-display text-xl text-gold-300">🔊 사운드</div>
        {slider('master', '전체 음량')}
        <Toggle label="효과음" value={s.sfxOn} onChange={(v) => setS({ ...s, sfxOn: v })} />
        {slider('sfx', '효과음 음량', !s.sfxOn)}
        <Toggle label="배경음악" value={s.bgmOn} onChange={(v) => setS({ ...s, bgmOn: v })} />
        {slider('bgm', '배경음악 음량', !s.bgmOn)}
      </div>
      <div className="panel space-y-4 p-5">
        <div className="font-display text-xl text-gold-300">🎮 게임</div>
        <div>
          <div className="mb-1.5 text-sm font-medium">애니메이션 속도</div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0.75, 1, 1.5, 2].map((v) => (
              <button key={v} className={`rounded-lg py-2 text-sm font-bold ${s.animSpeed === v ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`} onClick={() => setS({ ...s, animSpeed: v })}>
                {v === 0.75 ? '느리게' : v === 1 ? '보통' : v === 1.5 ? '빠르게' : '매우 빠르게'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-sm font-medium">내 색</div>
          <div className="flex flex-wrap gap-2">
            <button
              className={`h-9 rounded-full px-3 text-xs font-bold ${!s.color ? 'bg-gold-500 text-ink-950' : 'bg-white/5'}`}
              onClick={() => setS({ ...s, color: null })}
            >
              자동
            </button>
            {COLOR_CHOICES.map((c) => (
              <button
                key={c.id}
                title={c.name}
                onClick={() => {
                  sound.play('click');
                  setS({ ...s, color: c.id });
                }}
                className={`grid h-9 w-9 place-items-center rounded-full border-2 text-xs font-black text-ink-950 transition ${s.color === c.id ? 'scale-110 border-white' : 'border-transparent'}`}
                style={{ background: c.hex, boxShadow: s.color === c.id ? `0 0 12px ${c.hex}` : undefined }}
              >
                {s.color === c.id ? '✔' : ''}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-white/40">
            게임에서 내 말 그림자·내 땅·프로필 테두리에 쓰이는 색이에요. 같은 색을 고른 사람끼리 만나면 <b>나중에 들어온 사람</b>이 남는 다른 색으로 바뀌어요. 새 게임부터 적용돼요.
          </p>
        </div>
        <Toggle label="게임판 연출 효과" value={s.boardFx !== false} onChange={(v) => setS({ ...s, boardFx: v })} />
        <p className="text-xs text-white/40">구름·비행기·파도·반짝임·지나간 길 빛 자국·카메라 확대를 켜고 끕니다. 화면이 정신없거나 기기가 느리면 꺼 보세요.</p>
        <Toggle label="다른 플레이어가 그린 말 표시" value={s.showCustomPieces} onChange={(v) => setS({ ...s, showCustomPieces: v })} />
        <p className="text-xs text-white/40">끄면 다른 사람이 직접 그린 말 대신 기본 말(신사 모자)로 보입니다. 불쾌한 그림을 보고 싶지 않을 때 사용하세요.</p>
      </div>
    </div>
  );
}

export default function Settings() {
  const { go } = useApp();
  return (
    <PageShell title="설정" onBack={() => go({ name: 'lobby' })}>
      <SettingsForm />
      <p className="mt-4 text-center text-xs text-white/40">설정은 계정에 자동 저장되어 다른 기기에서도 그대로 적용됩니다.</p>
    </PageShell>
  );
}
