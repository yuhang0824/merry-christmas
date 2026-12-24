/**
 * High-resolution crisp particle sprites with sharp jewel-like cores and minimal haze,
 * tuned for ultra-sharp clarity on both desktop and 3x HiDPI mobile screens.
 */
const spriteCache = new Map();

export function getPinpointSprite(color, size = 48, coreRatio = 0.44) {
  const key = `crisp|${color}|${size}|${coreRatio}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  // Crisp bright core + tight saturated edge -> sharp, sparkling particles instead of milky haze
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(Math.min(0.32, coreRatio * 0.62), '#ffffff');
  grad.addColorStop(Math.min(0.56, coreRatio * 1.15), color);
  grad.addColorStop(0.7, hexToRgba(color, 0.48));
  grad.addColorStop(0.84, hexToRgba(color, 0.08));
  grad.addColorStop(1.0, hexToRgba(color, 0));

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
  grad.addColorStop(0.0, hexToRgba(color, 0.68));
  grad.addColorStop(0.32, hexToRgba(color, 0.26));
  grad.addColorStop(0.68, hexToRgba(color, 0.06));
  grad.addColorStop(1.0, hexToRgba(color, 0));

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
