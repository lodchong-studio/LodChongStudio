// Glowing particle loader forming "LC" that dissolves into a luminous swirl and reassembles in a loop.
// Automatically pauses when hidden or detached from the DOM (zero idle CPU/GPU usage).

const WIDTH = 220;
const HEIGHT = 108;
const CYCLE_MS = 5400; // 1.4s hold -> 1.4s dissolve/swirl -> 1.1s vortex -> 1.5s reassemble

const PALETTE = [
  [94, 242, 160],   // pandan emerald
  [140, 255, 198],  // bright mint
  [126, 232, 250],  // luminous cyan
  [235, 255, 244],  // coconut cream glow
  [167, 139, 250],  // soft studio violet accent
];

let cachedTargets = null;

function sampleLC() {
  if (cachedTargets) return cachedTargets;
  const off = document.createElement('canvas');
  off.width = WIDTH;
  off.height = HEIGHT;
  const ctx = off.getContext('2d');
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 76px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('LC', WIDTH / 2, HEIGHT / 2 + 3);

  const img = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
  const pts = [];
  const step = 4;
  for (let y = 2; y < HEIGHT - 2; y += step) {
    for (let x = 2; x < WIDTH - 2; x += step) {
      if (img[(y * WIDTH + x) * 4 + 3] > 140) {
        pts.push({ x, y });
      }
    }
  }
  cachedTargets = pts;
  return pts;
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Returns { el: HTMLCanvasElement, setActive(on: boolean) }.
 * Call setActive(true) when visible and setActive(false) when hidden.
 */
export function lcParticleLoader() {
  const canvas = document.createElement('canvas');
  canvas.className = 'lc-loader-canvas';
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  canvas.setAttribute('aria-hidden', 'true');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(WIDTH * dpr);
  canvas.height = Math.round(HEIGHT * dpr);
  const ctx = canvas.getContext('2d');

  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const targets = sampleLC();

  const particles = targets.map((pt, i) => {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const baseAngle = Math.atan2(dy, dx);
    const baseDist = Math.hypot(dx, dy);
    const orbitRadius = 18 + (i * 37 % 42) + baseDist * 0.35;
    const orbitSpeed = (i % 2 === 0 ? 1 : -1) * (1.8 + ((i * 19) % 10) * 0.14);
    const color = PALETTE[i % PALETTE.length];
    return {
      tx: pt.x,
      ty: pt.y,
      baseAngle,
      orbitRadius,
      orbitSpeed,
      phase: (i * 0.37) % (Math.PI * 2),
      delay: ((pt.x / WIDTH) * 0.22) + (((i * 13) % 10) * 0.012),
      size: 1.5 + ((i * 7) % 10) * 0.14,
      color,
    };
  });

  let raf = 0;
  let active = false;
  let startTime = 0;

  function draw(now) {
    if (!active || !canvas.isConnected) {
      raf = 0;
      return;
    }
    if (!startTime) startTime = now;
    const elapsed = (now - startTime) % CYCLE_MS;
    const tSec = (now - startTime) * 0.001;

    // 4 phases:
    // 0.00..0.26 -> assembled "LC" with gentle shimmer
    // 0.26..0.52 -> dissolve outward into swirling vortex
    // 0.52..0.72 -> swirl smoothly in luminous orbits
    // 0.72..1.00 -> reassemble back into crisp "LC"
    const norm = elapsed / CYCLE_MS;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      let scatter = 0;
      let swirlAngle = 0;

      if (norm < 0.26) {
        scatter = 0;
      } else if (norm < 0.52) {
        const local = clamp01((norm - 0.26 - p.delay * 0.45) / (0.26 - p.delay * 0.45 + 0.01));
        scatter = easeOutCubic(local);
        swirlAngle = local * p.orbitSpeed * 1.4;
      } else if (norm < 0.72) {
        const local = (norm - 0.52) / 0.20;
        scatter = 1;
        swirlAngle = p.orbitSpeed * (1.4 + local * 1.9);
      } else {
        const local = clamp01((norm - 0.72 - p.delay * 0.35) / (0.28 - p.delay * 0.35 + 0.01));
        const back = easeInOutCubic(local);
        scatter = 1 - back;
        swirlAngle = p.orbitSpeed * (3.3 + local * 1.1) * (1 - back * 0.7);
      }

      const angle = p.baseAngle + swirlAngle;
      const sx = cx + Math.cos(angle) * p.orbitRadius * (1 + 0.14 * Math.sin(tSec * 2.4 + p.phase));
      const sy = cy + Math.sin(angle) * (p.orbitRadius * 0.62) * (1 + 0.14 * Math.cos(tSec * 2.1 + p.phase));

      // Gentle breathing while assembled
      const breatheX = (1 - scatter) * Math.cos(tSec * 2.6 + p.phase) * 0.7;
      const breatheY = (1 - scatter) * Math.sin(tSec * 2.2 + p.phase) * 0.7;

      const x = p.tx + (sx - p.tx) * scatter + breatheX;
      const y = p.ty + (sy - p.ty) * scatter + breatheY;

      const twinkle = 0.72 + 0.28 * Math.sin(tSec * 5.2 + p.phase);
      const alpha = (0.55 + 0.45 * (1 - scatter * 0.35)) * twinkle;
      const r = p.size * (1 + scatter * 0.25);
      const [cr, cg, cb] = p.color;

      // Soft outer halo
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.28).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.7, 0, Math.PI * 2);
      ctx.fill();

      // Bright glowing core
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    raf = requestAnimationFrame(draw);
  }

  function setActive(on) {
    const next = !!on;
    if (next === active) return;
    active = next;
    if (active) {
      startTime = 0;
      if (!raf) raf = requestAnimationFrame(draw);
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  return { el: canvas, setActive };
}
