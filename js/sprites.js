/**
 * Pre-rendered crisp pinpoint and soft glow sprites for ultra-fine stardust rendering.
 */
const spriteCache = new Map();

export function getPinpointSprite(color, size = 24, coreRatio = 0.22) {
  const key = `pin|${color}|${size}|${coreRatio}`;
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
  grad.addColorStop(0.52, hexToRgba(color, 0.28));
  grad.addColorStop(1, hexToRgba(color, 0));

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  spriteCache.set(key, canvas);
  return canvas;
}

export function getSoftSprite(color, size = 64) {
  const key = `soft|${color}|${size}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, hexToRgba(color, 0.78));
  grad.addColorStop(0.32, hexToRgba(color, 0.32));
  grad.addColorStop(0.68, hexToRgba(color, 0.08));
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
