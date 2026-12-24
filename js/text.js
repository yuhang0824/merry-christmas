import { getGlowSprite, getSoftSprite } from './sprites.js';

const TEXT_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24', '#fff8c5'];

/**
 * Yellow particle subtitle reading "Merry Christmas" on the right side of the scene.
 */
export class ParticleGreeting {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];
    this.elapsed = 0;
    this.centerX = 0;
    this.centerY = 0;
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
    let lineGap;

    if (isPortrait) {
      // On narrow mobile screens, position in the upper-right sky so it remains on the right & clear of the tree
      fontSize = Math.max(28, Math.min(42, Math.floor(w * 0.1)));
      regionCenterX = w * 0.64;
      regionCenterY = h * 0.2;
      lineGap = fontSize * 1.18;
    } else {
      // Desktop / tablet / landscape: cleanly centered in the open starry purple sky on the right
      const rightZoneWidth = w * 0.34;
      fontSize = Math.max(32, Math.min(68, Math.floor(rightZoneWidth / 5.1)));
      regionCenterX = w * 0.785;
      regionCenterY = h * 0.5;
      lineGap = fontSize * 1.22;
    }

    this.centerX = regionCenterX;
    this.centerY = regionCenterY;

    const offW = Math.ceil(fontSize * 9.8);
    const offH = Math.ceil(fontSize * 3.6);
    const off = document.createElement('canvas');
    off.width = offW;
    off.height = offH;
    const octx = off.getContext('2d', { willReadFrequently: true });

    octx.clearRect(0, 0, offW, offH);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `italic 600 ${fontSize}px "Playfair Display", Georgia, "Times New Roman", serif`;

    const midX = offW * 0.5;
    const line1Y = offH * 0.5 - lineGap * 0.5;
    const line2Y = offH * 0.5 + lineGap * 0.5;

    octx.fillText('Merry', midX, line1Y);
    octx.fillText('Christmas', midX, line2Y);

    const imgData = octx.getImageData(0, 0, offW, offH).data;
    const step = fontSize >= 52 ? 3 : 2;
    const rawTargets = [];
    let minX = Infinity;
    let maxX = -Infinity;

    for (let y = 0; y < offH; y += step) {
      for (let x = 0; x < offW; x += step) {
        const alpha = imgData[(y * offW + x) * 4 + 3];
        if (alpha > 110) {
          const tx = regionCenterX + (x - midX);
          const ty = regionCenterY + (y - offH * 0.5);
          if (tx < minX) minX = tx;
          if (tx > maxX) maxX = tx;
          rawTargets.push({ tx, ty });
        }
      }
    }

    const rightMargin = Math.max(16, w * 0.035);
    const shiftX = maxX > w - rightMargin ? w - rightMargin - maxX : 0;
    this.centerX = regionCenterX + shiftX;

    const maxParticles = 1650;
    const stride = rawTargets.length > maxParticles ? rawTargets.length / maxParticles : 1;

    this.particles = [];
    const spanX = Math.max(1, maxX - minX);

    for (let idx = 0; idx < rawTargets.length; idx += stride) {
      const sample = rawTargets[Math.floor(idx)];
      const tx = sample.tx + shiftX;
      const ty = sample.ty;
      const xProgress = (sample.tx - minX) / spanX;

      const scatterAngle = Math.random() * Math.PI * 2;
      const scatterDist = 36 + Math.random() * 95;
      const startDx = Math.cos(scatterAngle) * scatterDist + 22;
      const startDy = Math.sin(scatterAngle) * scatterDist - 10;

      const color = TEXT_YELLOWS[Math.floor(Math.random() * TEXT_YELLOWS.length)];
      const baseSize = fontSize >= 48 ? 4.4 + Math.random() * 2.5 : 3.4 + Math.random() * 2.0;

      this.particles.push({
        tx,
        ty,
        startDx,
        startDy,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        delay: 0.1 + xProgress * 0.42 + Math.random() * 0.12,
        duration: 0.72 + Math.random() * 0.28,
        size: baseSize,
        twinkleSpeed: 1.6 + Math.random() * 2.5,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitRadius: 0.35 + Math.random() * 0.55,
        sprite: getGlowSprite(color, 24, 0.4),
      });
    }
  }

  update(dt, pointer) {
    this.elapsed += dt;
    const stepDt = Math.min(dt, 0.05);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (this.elapsed < p.delay) continue;

      // Return pointer-displaced offset smoothly back to 0
      p.vx += -p.ox * 24 * stepDt;
      p.vy += -p.oy * 24 * stepDt;

      if (pointer.active) {
        const curX = p.tx + p.ox;
        const curY = p.ty + p.oy;
        const pdx = curX - pointer.x;
        const pdy = curY - pointer.y;
        const distSq = pdx * pdx + pdy * pdy;
        const radius = 68;
        if (distSq > 0.1 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / radius) * 320 * stepDt;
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

    const glowFade = Math.max(0, Math.min(1, (this.elapsed - 0.25) / 0.9));
    if (glowFade > 0) {
      const glowW = Math.min(this.width * 0.38, 390);
      const glowH = glowW * 0.55;
      ctx.globalAlpha = 0.16 * glowFade;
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

      const twinkle = 0.76 + 0.24 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
      const jx = Math.cos(time * 1.6 + p.twinklePhase) * p.orbitRadius;
      const jy = Math.sin(time * 1.9 + p.twinklePhase) * p.orbitRadius;
      const drawSize = p.size * (0.92 + 0.18 * twinkle);

      ctx.globalAlpha = 0.96 * Math.min(1, t * 1.6) * twinkle;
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
