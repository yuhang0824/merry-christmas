import { getPinpointSprite, getSoftSprite } from './sprites.js?v=6';
import { TIMELINE } from './tree.js?v=6';

const TEXT_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24', '#fff8cc'];
const LAUNCH_PURPLES = ['#e9d5ff', '#d8b4fe', '#fde68a'];

/**
 * Right-side golden-yellow calligraphic particle greeting "Merry Christmas".
 * During the opening animation (Phase 7), every particle radiates directly FROM
 * the Christmas tree along sweeping curved stardust arcs, transitioning from
 * luminous tree stardust into glittering yellow calligraphy on the right.
 */
export class ParticleGreeting {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];
    this.centerX = 0;
    this.centerY = 0;
    this.textWidth = 0;
    this.glowSprite = getSoftSprite('#facc15', 96);
    this.emitSampler = null;
  }

  resize(width, height, emitSampler) {
    this.width = width;
    this.height = height;
    if (emitSampler) this.emitSampler = emitSampler;
    this._sampleTextParticles();
  }

  resetPointerOffsets() {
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
      twoLines = true;
      fontSize = Math.max(28, Math.min(40, Math.floor(w * 0.095)));
      regionCenterX = w * 0.72;
      regionCenterY = h * 0.165;
    } else {
      const rightZoneW = w * 0.36;
      fontSize = Math.max(38, Math.min(78, Math.floor(rightZoneW / 5.9)));
      regionCenterX = w * 0.79;
      regionCenterY = h * 0.46;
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
          rawTargets.push({ tx, ty });
        }
      }
    }

    const rightMargin = Math.max(18, w * 0.04);
    const minLeftX = isPortrait ? 16 : w * 0.62;
    let shiftX = 0;
    if (maxX > w - rightMargin) {
      shiftX = w - rightMargin - maxX;
    }
    if (minX + shiftX < minLeftX) {
      shiftX = minLeftX - minX;
    }
    // Never let text clip past the right edge on narrow phones
    if (maxX + shiftX > w - rightMargin) {
      shiftX = w - rightMargin - maxX;
    }

    this.centerX = (minX + maxX) * 0.5 + shiftX;
    this.textWidth = Math.max(120, maxX - minX);

    const maxParticles = 2100;
    const stride = rawTargets.length > maxParticles ? rawTargets.length / maxParticles : 1;

    this.particles = [];
    const spanX = Math.max(1, maxX - minX);

    for (let idx = 0; idx < rawTargets.length; idx += stride) {
      const sample = rawTargets[Math.floor(idx)];
      const tx = sample.tx + shiftX + (Math.random() - 0.5) * 1.1;
      const ty = sample.ty + (Math.random() - 0.5) * 1.1;
      const xProgress = (sample.tx - minX) / spanX; // 0 (left 'M') -> 1 (right 's')

      // Sample launch position directly ON the Christmas tree!
      const origin = this.emitSampler
        ? this.emitSampler(Math.random())
        : { x: w * 0.5, y: h * 0.5 };

      // Graceful upward/outward quadratic Bézier control point creating sweeping glowing arcs from the tree
      const arcLift = -(45 + Math.random() * 115) * (Math.random() < 0.78 ? 1 : -0.45);
      const ctrlX = origin.x + (tx - origin.x) * (0.42 + Math.random() * 0.22);
      const ctrlY = (origin.y + ty) * 0.5 + arcLift;

      const color = TEXT_YELLOWS[Math.floor(Math.random() * TEXT_YELLOWS.length)];
      const launchColor = LAUNCH_PURPLES[Math.floor(Math.random() * LAUNCH_PURPLES.length)];
      const isSparkle = Math.random() < 0.14;
      const baseSize = isSparkle ? 2.5 + Math.random() * 1.5 : 1.35 + Math.random() * 1.15;

      this.particles.push({
        tx,
        ty,
        originX: origin.x,
        originY: origin.y,
        ctrlX,
        ctrlY,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        // Stagger launch from the tree so streams of particles peel off the tree & write left-to-right
        launchDelay: xProgress * 1.05 + Math.random() * 0.28,
        flightDuration: 1.05 + Math.random() * 0.35,
        size: baseSize,
        twinkleSpeed: 1.4 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitRadius: 0.18 + Math.random() * 0.35,
        sprite: getPinpointSprite(color, 40, isSparkle ? 0.5 : 0.46),
        launchSprite: getPinpointSprite(launchColor, 40, 0.46),
      });
    }
  }

  update(dt, introTime, pointer) {
    if (introTime < TIMELINE.TEXT_START) return;
    const stepDt = Math.min(dt, 0.05);
    const textElapsed = introTime - TIMELINE.TEXT_START;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (textElapsed < p.launchDelay + p.flightDuration * 0.7) continue;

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

  draw(ctx, time, introTime) {
    if (this.particles.length === 0 || introTime < TIMELINE.TEXT_START) return;

    const textElapsed = introTime - TIMELINE.TEXT_START;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Keep backlight super subtle so golden letter particles stay razor-sharp with zero fog
    const glowFade = Math.max(0, Math.min(1, (textElapsed - 0.85) / 1.1));
    if (glowFade > 0) {
      const glowW = this.textWidth * 1.1;
      const glowH = Math.min(100, glowW * 0.26);
      ctx.globalAlpha = 0.06 * glowFade;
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
      if (textElapsed < p.launchDelay) continue;

      const rawT = Math.min(1, (textElapsed - p.launchDelay) / p.flightDuration);
      // Smooth cubic-in-out flight from tree boughs to target letter coordinates
      const u = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const inv = 1 - u;

      // Quadratic Bézier trajectory: Tree -> Sweeping Arc -> Golden Calligraphy Letter
      const bx = inv * inv * p.originX + 2 * inv * u * p.ctrlX + u * u * p.tx;
      const by = inv * inv * p.originY + 2 * inv * u * p.ctrlY + u * u * p.ty;

      const x = bx + p.ox;
      const y = by + p.oy;

      const twinkle = 0.72 + 0.28 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
      const jx = Math.cos(time * 1.5 + p.twinklePhase) * p.orbitRadius * u;
      const jy = Math.sin(time * 1.8 + p.twinklePhase) * p.orbitRadius * u;

      // Slightly brighter glowing comet spark while flying out from the tree!
      const inFlightBoost = Math.sin(rawT * Math.PI) * 0.75;
      const drawSize = p.size * (0.92 + 0.18 * twinkle + inFlightBoost * 0.55);
      const sprite = rawT < 0.32 ? p.launchSprite : p.sprite;

      ctx.globalAlpha = Math.min(0.98, (0.94 * twinkle + inFlightBoost * 0.12) * Math.min(1, rawT * 4));
      ctx.drawImage(
        sprite,
        x + jx - drawSize * 0.5,
        y + jy - drawSize * 0.5,
        drawSize,
        drawSize
      );
    }

    ctx.restore();
  }
}
