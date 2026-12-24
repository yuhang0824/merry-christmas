import { getPinpointSprite, getSoftSprite } from './sprites.js';

const AURORA_GREENS = ['#28ff96', '#18e882', '#5effb2', '#0fd176', '#8effc9'];

/**
 * Folded sweeping green particle aurora curtains rising behind the mountain silhouettes
 * and gliding smoothly and slowly to the left.
 */
export class ParticleAurora {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];
    this.curtains = [
      {
        // Primary bold sweeping emerald ribbon emerging right behind the mountain peaks
        yBase: 0.35,
        amp1: 0.088,
        amp2: 0.038,
        freq1: 4.4,
        freq2: 9.2,
        driftSpeed: 0.017, // slow leftward drift
        curtainHeight: 0.36,
        tiltX: 0.06,
        alphaScale: 1.0,
        phaseOffset: 0.4,
      },
      {
        // Secondary overlapping folded curtain
        yBase: 0.27,
        amp1: 0.07,
        amp2: 0.032,
        freq1: 5.6,
        freq2: 11.8,
        driftSpeed: 0.012,
        curtainHeight: 0.3,
        tiltX: 0.048,
        alphaScale: 0.85,
        phaseOffset: 2.6,
      },
      {
        // Upper atmospheric green veil
        yBase: 0.2,
        amp1: 0.05,
        amp2: 0.022,
        freq1: 3.5,
        freq2: 7.6,
        driftSpeed: 0.022,
        curtainHeight: 0.24,
        tiltX: 0.068,
        alphaScale: 0.65,
        phaseOffset: 4.7,
      },
    ];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._buildParticles();
  }

  _buildParticles() {
    const count = Math.max(2400, Math.min(3900, Math.floor(this.width * 2.65)));
    this.particles = [];

    for (let i = 0; i < count; i++) {
      const rPick = Math.random();
      const curtainIndex = rPick < 0.5 ? 0 : rPick < 0.84 ? 1 : 2;
      const color = AURORA_GREENS[Math.floor(Math.random() * AURORA_GREENS.length)];

      const kindRoll = Math.random();
      let kind; // 0 = dense bright lower ribbon stardust, 1 = stippled ray dust, 2 = luminous vertical curtain shaft
      let v;
      let size;

      if (kindRoll < 0.34) {
        kind = 0;
        v = Math.pow(Math.random(), 4.2) * 0.24;
        size = 2.3 + Math.random() * 2.8;
      } else if (kindRoll < 0.72) {
        kind = 1;
        v = Math.pow(Math.random(), 1.5);
        size = 1.8 + Math.random() * 2.4;
      } else {
        kind = 2;
        v = Math.pow(Math.random(), 1.55);
        size = 18 + Math.random() * 28;
      }

      this.particles.push({
        curtainIndex,
        kind,
        u: Math.random() * 1.28 - 0.14,
        v,
        speedJitter: 0.86 + Math.random() * 0.28,
        size,
        shimmerSpeed: 0.75 + Math.random() * 1.8,
        shimmerPhase: Math.random() * Math.PI * 2,
        raySeed: Math.random() * Math.PI * 2,
        sprite: kind === 2 ? getSoftSprite(color, 56) : getPinpointSprite(color, 20, 0.3),
      });
    }
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const c = this.curtains[p.curtainIndex];
      // Continuously drift slowly to the left
      p.u -= c.driftSpeed * p.speedJitter * dt;
      if (p.u < -0.14) {
        p.u += 1.28;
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
      const c = this.curtains[p.curtainIndex];

      // Undulating folded aurora wave drifting gently leftward
      const phase1 = p.u * c.freq1 + time * 0.18 + c.phaseOffset;
      const phase2 = p.u * c.freq2 + time * 0.28 + c.phaseOffset * 1.4;
      const fold = Math.sin(phase1) * c.amp1 + Math.cos(phase2) * c.amp2;

      const spineY = c.yBase + fold + Math.sin(p.u * 2.3 + c.phaseOffset) * 0.03;
      const rayLean = Math.sin(phase1 * 0.75) * c.tiltX * p.v;
      const breathe = 0.88 + 0.12 * Math.sin(time * 0.55 + p.u * 5.6 + c.phaseOffset);

      const x = (p.u + rayLean) * w + Math.sin(time * 0.45 + p.raySeed) * 2.5;
      const y = (spineY - p.v * c.curtainHeight * breathe) * h;

      // Prominent vertical curtain striations
      const striation =
        0.38 +
        0.62 * Math.pow(0.5 + 0.5 * Math.sin(p.u * 30 + time * 0.4 + c.phaseOffset), 1.5);
      const shimmer = 0.7 + 0.3 * Math.sin(time * p.shimmerSpeed + p.shimmerPhase);

      const verticalFade = Math.pow(1 - p.v, 1.2);
      const edgeFade = Math.min(1, Math.min((p.u + 0.14) / 0.14, (1.14 - p.u) / 0.14));

      const baseAlpha = p.kind === 0 ? 0.94 : p.kind === 1 ? 0.65 : 0.28;
      const alpha = Math.min(
        0.96,
        baseAlpha * c.alphaScale * striation * shimmer * verticalFade * Math.max(0, edgeFade)
      );

      if (alpha < 0.012) continue;

      ctx.globalAlpha = alpha;
      if (p.kind === 2) {
        const drawW = p.size * 0.72;
        const drawH = p.size * 3.4;
        ctx.drawImage(p.sprite, x - drawW * 0.5, y - drawH * 0.5, drawW, drawH);
      } else {
        ctx.drawImage(p.sprite, x - p.size * 0.5, y - p.size * 0.5, p.size, p.size);
      }
    }

    ctx.restore();
  }
}
