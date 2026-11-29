import { motion } from 'framer-motion';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

// 각 눈이 정면을 향하도록 하는 큐브 회전값
const FACE_ROT: Record<number, [number, number]> = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [90, 0],
  6: [0, 180],
};

function Face({ n, transform }: { n: number; transform: string }) {
  return (
    <div className="dice-face" style={{ transform }}>
      {PIPS[n].map(([x, y], i) => (
        <span key={i} className={`pip ${n === 1 ? 'red' : ''}`} style={{ left: `${x}%`, top: `${y}%`, width: n === 1 ? '26%' : undefined, height: n === 1 ? '26%' : undefined }} />
      ))}
    </div>
  );
}

export function Die({ value, rolling, size = 56, seed = 0, speed = 1 }: { value: number; rolling: boolean; size?: number; seed?: number; speed?: number }) {
  const half = size / 2;
  const [rx, ry] = FACE_ROT[value] ?? [0, 0];
  const spins = 2 + (seed % 2);
  return (
    <div className="dice-scene" style={{ width: size, height: size }}>
      <motion.div
        className="dice-cube"
        style={{ width: size, height: size }}
        animate={
          rolling
            ? { rotateX: [0, 360 * spins + 45, 720 * spins], rotateY: [0, 540 + seed * 30, 1080], y: [0, -size * 0.9, 0, -size * 0.3, 0] }
            : { rotateX: rx - 12, rotateY: ry + 18, y: 0 }
        }
        transition={rolling ? { duration: 0.9 / speed, ease: 'easeOut', repeat: Infinity } : { type: 'spring', stiffness: 180, damping: 14 }}
      >
        <Face n={1} transform={`translateZ(${half}px)`} />
        <Face n={6} transform={`rotateY(180deg) translateZ(${half}px)`} />
        <Face n={3} transform={`rotateY(90deg) translateZ(${half}px)`} />
        <Face n={4} transform={`rotateY(-90deg) translateZ(${half}px)`} />
        <Face n={2} transform={`rotateX(90deg) translateZ(${half}px)`} />
        <Face n={5} transform={`rotateX(-90deg) translateZ(${half}px)`} />
      </motion.div>
    </div>
  );
}

export function DicePair({ values, rolling, size = 56, speed = 1 }: { values: [number, number]; rolling: boolean; size?: number; speed?: number }) {
  return (
    <div className="flex items-end gap-4">
      <Die value={values[0]} rolling={rolling} size={size} seed={1} speed={speed} />
      <Die value={values[1]} rolling={rolling} size={size} seed={2} speed={speed} />
    </div>
  );
}
