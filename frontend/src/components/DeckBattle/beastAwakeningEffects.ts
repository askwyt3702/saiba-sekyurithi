import type { BattleState } from '../../game/deckbattle/types';

const TAU = Math.PI * 2;

export function didBeastAwaken(before: BattleState, after: BattleState): boolean {
  if (after.status !== 'playing') return false;
  const beast = after.enemies.find((enemy) => enemy.beast);
  if (!beast || beast.hp <= 0 || beast.phase < 3) return false;
  return before.enemies.some((enemy) => enemy.uid === beast.uid && enemy.phase < 3);
}

export const AWAKENING = {
  gather: 1500,
  silence: 3500,
  rupture: 4500,
  reveal: 5500,
  return: 7050,
  end: 8000,
  skip: 850,
} as const;

export function awakeningProgress(time: number, from: number, to: number): number {
  return Math.max(0, Math.min(1, (time - from) / (to - from)));
}

export function createAwakeningEffects(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  const ctx = context;
  const particles = Array.from({ length: 230 }, (_, index) => ({
    angle: Math.random() * TAU,
    phase: Math.random(),
    life: 0.45 + Math.random() * 1.3,
    radius: 0.32 + Math.random() * 0.76,
    speed: 0.4 + Math.random() * 1.35,
    size: 0.7 + Math.random() * 2.7,
    kind: index % 5,
  }));

  function bolt(x: number, y: number, angle: number, length: number, seed: number, width: number, branch = true) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 1; i <= 8; i++) {
      const distance = length * i / 8;
      const offset = Math.sin(seed * 13 + i * 9.13) * length * 0.11 * (i === 8 ? 0.35 : 1);
      ctx.lineTo(x + Math.cos(angle) * distance - Math.sin(angle) * offset,
        y + Math.sin(angle) * distance + Math.cos(angle) * offset);
    }
    ctx.strokeStyle = '#21040c';
    ctx.lineWidth = width * 5;
    ctx.stroke();
    ctx.strokeStyle = '#ff173d';
    ctx.lineWidth = width * 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffb5a7';
    ctx.lineWidth = width * 0.55;
    ctx.stroke();
    if (branch) {
      bolt(x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * 0.5,
        angle + (seed % 2 ? 0.75 : -0.75), length * 0.38, seed + 3, width * 0.55, false);
    }
  }

  return (time: number, x: number, y: number, quietMotion: boolean, lite: boolean) => {
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    if (time >= AWAKENING.silence && time < AWAKENING.rupture) return;
    const t = time / 1000;
    const ruptured = time >= AWAKENING.rupture;
    const blast = awakeningProgress(time, AWAKENING.rupture, AWAKENING.reveal + 400);
    const gather = awakeningProgress(time, AWAKENING.gather, AWAKENING.silence);
    const fade = 1 - awakeningProgress(time, AWAKENING.return, AWAKENING.end);
    const unit = height / 650;
    const count = quietMotion ? 28 : lite ? 82 : particles.length;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(unit, unit);
    for (let index = 0; index < count; index++) {
      const p = particles[index];
      const cycle = (t * p.speed / p.life + p.phase) % 1;
      const incoming = !ruptured && time >= AWAKENING.gather && p.kind !== 3;
      const burst = ruptured && blast < 1 && index % 4 !== 0;
      const radius = incoming ? (1 - cycle) ** 1.55 * 675 * p.radius
        : burst ? blast ** 0.56 * 660 * p.speed : (38 + 106 * cycle) * p.radius;
      const angle = p.angle + (incoming ? cycle * 0.53 : 0);
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius * (incoming || burst ? 0.76 : 0.46) -
        (incoming || burst ? 0 : cycle * 158);
      ctx.globalAlpha = fade * (burst ? (1 - blast) ** 0.7 : Math.sin(cycle * Math.PI)) *
        (incoming || ruptured ? 0.83 : 0.23 + 0.58 * gather);
      if (index >= 48 && !incoming && !ruptured && p.kind !== 3) continue;
      if (p.kind === 3) {
        ctx.save();
        ctx.translate(dx, dy + (burst ? 0 : 105));
        ctx.rotate(p.angle + cycle * 3);
        ctx.fillStyle = '#331520';
        ctx.strokeStyle = '#d45b58';
        ctx.beginPath();
        ctx.moveTo(-p.size * 2, p.size);
        ctx.lineTo(0, -p.size * 1.7);
        ctx.lineTo(p.size * 2.5, -p.size * 0.3);
        ctx.lineTo(p.size, p.size * 1.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const trail = incoming ? 8 + 34 * gather : burst ? 24 * (1 - blast) + 2 : 5 + 12 * p.speed;
        ctx.strokeStyle = index % 3 === 0 ? '#ffcd8f' : '#ff443f';
        ctx.lineWidth = p.size * (p.kind === 0 ? 0.48 : 0.78);
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + Math.cos(angle) * trail * (burst ? -1 : 1),
          dy + (incoming || burst ? Math.sin(angle) * trail * (burst ? -1 : 1) : trail));
        ctx.stroke();
      }
    }

    if (!quietMotion) {
      const discharge = ruptured && blast < 0.65;
      const pulse = Math.floor(time / (discharge ? 114 : 244));
      const arcs = discharge ? 8 : ruptured ? 3 : 1 + Math.floor(gather * 4);
      ctx.globalAlpha = fade * (discharge ? 0.86 * (1 - blast) : 0.42 + gather * 0.25);
      for (let index = 0; index < arcs; index++) {
        const seed = pulse * 11 + index;
        const angle = index * TAU / arcs + pulse * 2.399;
        bolt(Math.cos(angle) * 38, Math.sin(angle) * 58, angle,
          discharge ? 250 + 235 * Math.abs(Math.sin(seed)) : 48 + 94 * gather + index * 9,
          seed, discharge ? 1.6 : 1.05);
      }
      if (discharge) {
        ctx.globalAlpha = fade * Math.max(0, 0.65 - blast);
        for (let index = 0; index < 5; index++) {
          bolt(0, 0, index * TAU / 5 + 0.29, 820, index * 19, 0.75);
        }
      }
    }
    ctx.restore();
  };
}
