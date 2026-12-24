import { getPinpointSprite, getSoftSprite } from './sprites.js';

const TEXT_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24', '#fff8cc'];

/**
 * Reference-inspired single-line cursive calligraphy "Merry Christmas"
 * rendered in ultra-fine glittering golden-yellow particles on the right side.
 */
export class ParticleGreeting {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];
    this.elapsed = 0;
    this.centerX = 0;
    this.centerY = 0;
    this.textWidth = 0;
    this.glowSprite = getSoftSprite('#facc15', 96);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._sampleTextParticles();
  }

  resetIntro() {
    this.elapsed = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.ox = 0;
      p.oy = 0;
      p.vx = 0;
      p.vy = 0;
    }
  }

  _sampleTextParticles() {
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w && w < 768;

    let fontSize;
    let regionCenterX;
    let regionCenterY;
    let twoLines = false;

    if (isPortrait) {
      // On narrow mobile screens, keep graceful script neatly in upper-right clear of the tree
      twoLines = true;
      fontSize = Math.max(36, Math.min(54, Math.floor(w * 0.13)));
      regionCenterX = w * 0.68;
      regionCenterY = h * 0.22;
    } else {
      // Desktop / landscape: single sweeping calligraphic line on the right over the dark mountain silhouette
      const rightZoneW = w * 0.36;
      fontSize = Math.max(38, Math.min(78, Math.floor(rightZoneW / 5.9)));
      regionCenterX = w * 0.79;
      regionCenterY = h * 0.44;
    }

    this.centerX = regionCenterX;
    this.centerY = regionCenterY;

    const offW = Math.ceil(twoLines ? fontSize * 7.5 : fontSize * 11.5);
    const offH = Math.ceil(twoLines ? fontSize * 3.2 : fontSize * 2.1);
    const off = document.createElement('canvas');
    off.width = offW;
    off.height = offH;
    const octx = off.getContext('2d', { willReadFrequently: true });

    octx.clearRect(0, 0, offW, offH);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `400 ${fontSize}px "Great Vibes", "Brush Script MT", "Segoe Script", "Playfair Display", Georgia, cursive`;

    const midX = offW * 0.5;
    const midY = offH * 0.52;

    if (twoLines) {
      const gap = fontSize * 0.92;
      octx.fillText('Merry', midX, midY - gap * 0.5);
      octx.fillText('Christmas', midX, midY + gap * 0.5);
    } else {
      octx.fillText('Merry Christmas', midX, midY);
    }

    const imgData = octx.getImageData(0, 0, offW, offH).data;
    const step = fontSize >= 56 ? 2 : 1;
    const rawTargets = [];
    let minX = Infinity;
    let maxX = -Infinity;

    for (let y = 0; y < offH; y += step) {
      for (let x = 0; x < offW; x += step) {
        const alpha = imgData[(y * offW + x) * 4 + 3];
        if (alpha > 85) {
          const tx = regionCenterX + (x - midX);
          const ty = regionCenterY + (y - midY);
          if (tx < minX) minX = tx;
          if (tx > maxX) maxX = tx;
          rawTargets.push({ tx, ty, alpha });
        }
      }
    }

    // Ensure the cursive text stays cleanly inside the right edge without crowding the tree
    const rightMargin = Math.max(20, w * 0.038);
    const minLeftX = isPortrait ? w * 0.25 : w * 0.61;
    let shiftX = 0;
    if (maxX > w - rightMargin) {
      shiftX = w - rightMargin - maxX;
    }
    if (minX + shiftX < minLeftX) {
      shiftX = minLeftX - minX;
    }

    this.centerX = (minX + maxX) * 0.5 + shiftX;
    this.textWidth = Math.max(120, maxX - minX);

    const maxParticles = 2100;
    const stride = rawTargets.length > maxParticles ? rawTargets.length / maxParticles : 1;

    this.particles = [];
    const spanX = Math.max(1, maxX - minX);

    for (let idx = 0; idx < rawTargets.length; idx += stride) {
      const sample = rawTargets[Math.floor(idx)];
      // Slight stardust micro-jitter gives that glittering handwritten-dust texture
      const tx = sample.tx + shiftX + (Math.random() - 0.5) * 1.1;
      const ty = sample.ty + (Math.random() - 0.5) * 1.1;
      const xProgress = (sample.tx - minX) / spanX;

      const scatterAngle = Math.random() * Math.PI * 2;
      const scatterDist = 28 + Math.random() * 82;
      const startDx = Math.cos(scatterAngle) * scatterDist + 24;
      const startDy = Math.sin(scatterAngle) * scatterDist - 8;

      const color = TEXT_YELLOWS[Math.floor(Math.random() * TEXT_YELLOWS.length)];
      const isSparkle = Math.random() < 0.14;
      const baseSize = isSparkle
        ? 3.4 + Math.random() * 2.2
        : 1.7 + Math.random() * 1.7;

      this.particles.push({
        tx,
        ty,
        startDx,
        startDy,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        delay: 0.14 + xProgress * 0.5 + Math.random() * 0.12,
        duration: 0.68 + Math.random() * 0.28,
        size: baseSize,
        twinkleSpeed: 1.4 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitRadius: 0.22 + Math.random() * 0.45,
        sprite: getPinpointSprite(color, 20, isSparkle ? 0.36 : 0.28),
      });
    }
  }

  update(dt, pointer) {
    this.elapsed += dt;
    const stepDt = Math.min(dt, 0.05);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (this.elapsed < p.delay) continue;

      p.vx += -p.ox * 24 * stepDt;
      p.vy += -p.oy * 24 * stepDt;

      if (pointer.active) {
        const curX = p.tx + p.ox;
        const curY = p.ty + p.oy;
        const pdx = curX - pointer.x;
        const pdy = curY - pointer.y;
        const distSq = pdx * pdx + pdy * pdy;
        const radius = 64;
        if (distSq > 0.1 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / radius) * 300 * stepDt;
          p.vx += (pdx / dist) * force;
          p.vy += (pdy / dist) * force;
        }
      }

      const damp = Math.pow(0.025, stepDt);
      p.vx *= damp;
      p.vy *= damp;
      p.ox += p.vx * stepDt;
      p.oy += p.vy * stepDt;
    }
  }

  draw(ctx, time) {
    if (this.particles.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const glowFade = Math.max(0, Math.min(1, (this.elapsed - 0.3) / 0.85));
    if (glowFade > 0) {
      const glowW = this.textWidth * 1.18;
      const glowH = Math.min(130, glowW * 0.32);
      ctx.globalAlpha = 0.12 * glowFade;
      ctx.drawImage(
        this.glowSprite,
        this.centerX - glowW * 0.5,
        this.centerY - glowH * 0.5,
        glowW,
        glowH
      );
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (this.elapsed < p.delay) continue;

      const t = Math.min(1, (this.elapsed - p.delay) / p.duration);
      const ease = 1 - Math.pow(1 - t, 3);

      const x = p.tx + p.startDx * (1 - ease) + p.ox;
      const y = p.ty + p.startDy * (1 - ease) + p.oy;

      const twinkle = 0.72 + 0.28 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
      const jx = Math.cos(time * 1.5 + p.twinklePhase) * p.orbitRadius;
      const jy = Math.sin(time * 1.8 + p.twinklePhase) * p.orbitRadius;
      const drawSize = p.size * (0.92 + 0.18 * twinkle);

      ctx.globalAlpha = 0.95 * Math.min(1, t * 1.6) * twinkle;
      ctx.drawImage(
        p.sprite,
        x + jx - drawSize * 0.5,
        y + jy - drawSize * 0.5,
        drawSize,
        drawSize
      );
    }

    ctx.restore();
  }
}
