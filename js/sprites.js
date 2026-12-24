/**
 * Pre-rendered radial glow sprites for high-FPS particle rendering.
 */
const spriteCache = new Map();

export function getGlowSprite(color, size = 32, coreRatio = 0.28) {
  const key = `${color}|${size}|${coreRatio}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(coreRatio, color);
  grad.addColorStop(0.6, hexToRgba(color, 0.35));
  grad.addColorStop(1, hexToRgba(color, 0));

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  spriteCache.set(key, canvas);
  return canvas;
}

export function getSoftSprite(color, size = 48) {
  const key = `soft|${color}|${size}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, hexToRgba(color, 0.9));
  grad.addColorStop(0.35, hexToRgba(color, 0.45));
  grad.addColorStop(0.7, hexToRgba(color, 0.12));
  grad.addColorStop(1, hexToRgba(color, 0));

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  spriteCache.set(key, canvas);
  return canvas;
}

export function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
