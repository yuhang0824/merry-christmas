import { getGlowSprite, getSoftSprite } from './sprites.js';

const AURORA_GREENS = ['#2aff8f', '#3dff9e', '#14e078', '#70ffb6', '#18f084'];

/**
 * Green particle aurora borealis drifting slowly to the left across the sky.
 */
export class ParticleAurora {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];
    this.ribbons = [
      {
        yBase: 0.27,
        amp1: 0.062,
        amp2: 0.028,
        freq1: 3.9,
        freq2: 8.6,
        driftSpeed: 0.022, // slow leftward drift (viewport widths per second)
        curtainHeight: 0.22,
        alphaScale: 1.0,
        phaseOffset: 0.2,
      },
      {
        yBase: 0.37,
        amp1: 0.052,
        amp2: 0.024,
        freq1: 5.1,
        freq2: 10.7,
        driftSpeed: 0.016,
        curtainHeight: 0.17,
        alphaScale: 0.85,
        phaseOffset: 2.3,
      },
      {
        yBase: 0.19,
        amp1: 0.044,
        amp2: 0.02,
        freq1: 3.2,
        freq2: 7.4,
        driftSpeed: 0.028,
        curtainHeight: 0.15,
        alphaScale: 0.72,
        phaseOffset: 4.5,
      },
    ];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._buildParticles();
  }

  _buildParticles() {
    const density = Math.max(1200, Math.min(2200, Math.floor(this.width * 1.45)));
    this.particles = [];

    for (let i = 0; i < density; i++) {
      const rPick = Math.random();
      const ribbonIndex = rPick < 0.46 ? 0 : rPick < 0.8 ? 1 : 2;
      const color = AURORA_GREENS[Math.floor(Math.random() * AURORA_GREENS.length)];

      // Concentrate particles along the luminous lower curtain edge and stretching upward into rays
      const vBias = Math.pow(Math.random(), 1.75);
      const isSpark = Math.random() < 0.56;

      this.particles.push({
        ribbonIndex,
        u: Math.random() * 1.24 - 0.12, // normalized horizontal coordinate [-0.12, 1.12]
        v: vBias,
        speedJitter: 0.84 + Math.random() * 0.32,
        size: isSpark ? 3.0 + Math.random() * 4.4 : 18 + Math.random() * 26,
        isSpark,
        shimmerSpeed: 0.85 + Math.random() * 2.0,
        shimmerPhase: Math.random() * Math.PI * 2,
        verticalDriftPhase: Math.random() * Math.PI * 2,
        sprite: isSpark ? getGlowSprite(color, 28, 0.3) : getSoftSprite(color, 48),
      });
    }
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const ribbon = this.ribbons[p.ribbonIndex];
      // Continuously drift slowly to the left
      p.u -= ribbon.driftSpeed * p.speedJitter * dt;
      if (p.u < -0.12) {
        p.u += 1.24;
      }
    }
  }

  draw(ctx, time) {
    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const r = this.ribbons[p.ribbonIndex];

      // Wave ridges also glide gently to the left
      const wavePhase = p.u * r.freq1 + time * 0.24 + r.phaseOffset;
      const wavePhase2 = p.u * r.freq2 + time * 0.36 + r.phaseOffset * 1.5;

      const spineY =
        r.yBase +
        Math.sin(wavePhase) * r.amp1 +
        Math.cos(wavePhase2) * r.amp2 +
        Math.sin(p.u * 2.1 + r.phaseOffset) * 0.025;

      const breathe = 0.86 + 0.14 * Math.sin(time * 0.65 + p.u * 5.8 + r.phaseOffset);
      const curtainH = r.curtainHeight * breathe;
      const swayX = Math.sin(time * 0.55 + p.verticalDriftPhase) * 3.5;

      const x = p.u * w + swayX;
      const y = (spineY - p.v * curtainH) * h;

      // Vertical aurora ray modulation
      const rayBand =
        0.5 +
        0.5 * Math.pow(0.5 + 0.5 * Math.sin(p.u * 22 + time * 0.58 + r.phaseOffset), 1.4);
      const shimmer = 0.68 + 0.32 * Math.sin(time * p.shimmerSpeed + p.shimmerPhase);

      // Bright luminous lower edge fading softly upward into the night sky
      const verticalFade = Math.pow(1 - p.v, 1.15) * (p.v < 0.06 ? 0.45 + (p.v / 0.06) * 0.55 : 1);
      const edgeFade = Math.min(1, Math.min((p.u + 0.12) / 0.14, (1.12 - p.u) / 0.14));

      const baseAlpha = p.isSpark ? 0.82 : 0.26;
      const alpha = Math.min(
        0.95,
        baseAlpha * r.alphaScale * rayBand * shimmer * verticalFade * Math.max(0, edgeFade)
      );

      if (alpha < 0.012) continue;

      ctx.globalAlpha = alpha;
      const drawW = p.size;
      const drawH = p.isSpark ? p.size * 1.45 : p.size * 2.45;
      ctx.drawImage(p.sprite, x - drawW * 0.5, y - drawH * 0.5, drawW, drawH);
    }

    ctx.restore();
  }
}
