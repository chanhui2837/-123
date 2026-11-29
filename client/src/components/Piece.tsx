import { pieceById } from '@shared/pieces';
import type { PieceRef } from '@shared/types';
import { useApp } from '../store';

export function PresetSvg({ id, size = 48 }: { id: string; size?: number }) {
  const p = pieceById(id);
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: p.svg }} />
  );
}

/** 게임 말 하나를 렌더링 (기본 말 SVG 또는 사용자가 그린 PNG) */
export function PieceView({ piece, size = 48, color }: { piece: PieceRef | { kind: 'custom-local'; src: string }; size?: number; color?: string }) {
  const { me } = useApp();
  const showCustom = me?.settings.showCustomPieces !== false;
  let inner;
  if (piece.kind === 'preset') inner = <PresetSvg id={piece.id} size={size} />;
  else if (piece.kind === 'custom-local') inner = <img src={piece.src} width={size} height={size} alt="" draggable={false} className="object-contain" />;
  else if (!showCustom) inner = <PresetSvg id="tophat" size={size} />;
  else inner = <img src={`/api/pieces/${piece.userId}?r=${piece.rev}`} width={size} height={size} alt="" draggable={false} className="object-contain" onError={(e) => ((e.target as HTMLImageElement).style.opacity = '0.3')} />;
  return (
    <div className="relative flex flex-col items-center" style={{ width: size, height: size }}>
      <div className="relative z-10 drop-shadow-[0_3px_2px_rgba(0,0,0,.55)]" style={{ width: size, height: size }}>
        {inner}
      </div>
      {color && (
        <div
          className="absolute -bottom-[10%] left-1/2 z-0 -translate-x-1/2 rounded-[50%]"
          style={{ width: size * 0.9, height: size * 0.3, background: `radial-gradient(ellipse at center, ${color} 0%, ${color}aa 55%, transparent 72%)` }}
        />
      )}
    </div>
  );
}
