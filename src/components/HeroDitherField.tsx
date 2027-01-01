import { useEffect, useRef } from 'react';
import BezierEasing from 'bezier-easing';

// Normalized 4x4 Ordered Bayer Dither Matrix (uncommon-web recipe)
const BAYER_4X4 = [
  [0, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

// Matches CSS --ease-out-quint (ui-motion-arsenal §6)
const easeOutQuint = BezierEasing(0.22, 1, 0.36, 1);

export function HeroDitherField({ theme }: { theme: 'light' | 'dark' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cell = 6;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let startTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(260, Math.floor(rect.height));
      canvas.width = Math.floor(width / cell);
      canvas.height = Math.floor(height / cell);
    };

    const draw = (now: number) => {
      const elapsed = (now - startTs) / 1000;
      const intro = easeOutQuint(Math.min(1, elapsed / 1.4));
      const t = reduced ? 1.2 : elapsed * 0.42;

      const cols = canvas.width;
      const rows = canvas.height;
      ctx.clearRect(0, 0, cols, rows);

      const fg = theme === 'light' ? 'rgba(154, 111, 11, 0.45)' : 'rgba(212, 175, 55, 0.52)';
      const fgAlt = theme === 'light' ? 'rgba(12, 14, 20, 0.14)' : 'rgba(248, 250, 252, 0.16)';

      for (let y = 0; y < rows; y += 1) {
        const ny = y / Math.max(1, rows);
        const bayerRow = BAYER_4X4[y & 3];
        for (let x = 0; x < cols; x += 1) {
          const nx = x / Math.max(1, cols);
          const dx = nx - 0.5;
          const dy = ny - 0.34;
          const dist = Math.hypot(dx * 1.25, dy);
          const wave =
            0.5 +
            0.28 * Math.sin(dist * 14 - t * 1.8) * Math.exp(-dist * 1.8) +
            0.18 * Math.cos(nx * 7 + ny * 4 - t * 0.9);
          const lum = Math.max(0, Math.min(1, wave * (1 - dist * 0.92) * intro));
          const threshold = bayerRow[x & 3];

          if (lum > threshold + 0.24) {
            ctx.fillStyle = fg;
            ctx.fillRect(x, y, 1, 1);
          } else if (lum > threshold + 0.08) {
            ctx.fillStyle = fgAlt;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    startTs = performance.now();
    draw(startTs);
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="hero-dither-canvas"
      aria-hidden="true"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
