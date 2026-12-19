import { GRADES, type Grade, type PetDef } from '@shared/shop';
import { petArt } from '@shared/pieces';

export function GradeBadge({ grade, className = '' }: { grade: Grade; className?: string }) {
  const g = GRADES[grade];
  return (
    <span
      className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-black ${className}`}
      style={{ background: g.color + '33', color: g.color, border: `1px solid ${g.color}88`, boxShadow: g.order >= 4 ? `0 0 10px ${g.color}88` : undefined }}
    >
      {g.name}
    </span>
  );
}

/** 등급 색 테두리 */
export function gradeFrame(grade: Grade) {
  const g = GRADES[grade];
  return {
    borderColor: g.color + (g.order ? 'cc' : '55'),
    background: `linear-gradient(160deg, ${g.color}${g.order ? '30' : '14'}, rgba(18,16,48,.92) 65%)`,
    boxShadow: g.order >= 3 ? `0 0 18px ${g.color}55` : undefined,
  };
}

export function PetView({ pet, size = 40 }: { pet: PetDef; size?: number }) {
  const g = GRADES[pet.grade];
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, fontSize: size * 0.6, background: `radial-gradient(circle, ${g.color}55, ${g.color}11 70%)`, border: `2px solid ${g.color}aa` }}
    >
      {petArt(pet.id) ? (
        <svg viewBox="0 0 64 64" width={size * 0.82} height={size * 0.82} style={{ overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: petArt(pet.id)!.svg }} />
      ) : (
        pet.emoji
      )}
    </div>
  );
}
