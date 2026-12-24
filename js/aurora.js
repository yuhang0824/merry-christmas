import { getPinpointSprite, getSoftSprite } from './sprites.js?v=6';

const LOWER_GREENS = ['#4dffaa', '#28ff96', '#7cffc0', '#1ae884', '#a8ffd9'];
const UPPER_GREENS = ['#14d97a', '#0fbf6f', '#10b981', '#22e58e', '#0d9488'];

/**
 * Realistic serpentine, 3D-folded green particle aurora borealis.
 *
 * Models real polar aurora ribbons snaking in 3D sky space with tight S-bends,
 * hairpin perspective folds (where light naturally concentrates along fold tangents),
 * razor-bright emerald lower curtains, tall slanted magnetic-field particle pillars,
 * and slow continuous drift to the left.
 */
export class ParticleAurora {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.particles = [];

    // 3 overlapping 3D-folded serpentine ribbons meandering through the sky dome
    this.ribbons = [
      {
        // Primary dramatic serpentine ribbon with tight S-folds & hairpin curves
        yBase: 0.36,
        xSwayAmp1: 0.088, // horizontal loop-back creates authentic 3D folds & overlaps!
        xSwayAmp2: 0.044,
        ySwayAmp1: 0.095,
        ySwayAmp2: 0.045,
        freq1: 6.2,
        freq2: 13.8,
        driftSpeed: 0.015, // slow continuous leftward drift
        curtainHeight: 0.34,
        rayTilt: 0.075,
        alphaScale: 1.0,
        phase: 0.3,
      },
      {
        // Secondary twisting emerald curtain weaving in and out behind the main arc
        yBase: 0.28,
        xSwayAmp1: 0.074,
        xSwayAmp2: 0.038,
        ySwayAmp1: 0.082,
        ySwayAmp2: 0.038,
        freq1: 7.4,
        freq2: 16.2,
        driftSpeed: 0.011,
        curtainHeight: 0.29,
        rayTilt: -0.055,
        alphaScale: 0.84,
        phase: 2.4,
      },
      {
        // High sinuous veil arching across the zenith
        yBase: 0.21,
        xSwayAmp1: 0.062,
        xSwayAmp2: 0.028,
        ySwayAmp1: 0.064,
        ySwayAmp2: 0.03,
        freq1: 5.0,
        freq2: 11.4,
        driftSpeed: 0.019,
        curtainHeight: 0.23,
        rayTilt: 0.065,
        alphaScale: 0.62,
        phase: 4.5,
      },
    ];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._buildParticles();
  }

  _buildParticles() {
    const count = Math.max(2800, Math.min(4400, Math.floor(this.width * 3.0)));
    this.particles = [];

    for (let i = 0; i < count; i++) {
      const rRoll = Math.random();
      const ribbonIndex = rRoll < 0.5 ? 0 : rRoll < 0.84 ? 1 : 2;

      const kindRoll = Math.random();
      let kind; // 0 = crisp luminous lower curtain rim dust, 1 = vertical magnetic ray particles, 2 = silky vertical curtain glow
      let v;
      let size;
      let palette;

      if (kindRoll < 0.42) {
        kind = 0;
        v = Math.pow(Math.random(), 4.6) * 0.2;
        size = 1.65 + Math.random() * 1.9;
        palette = LOWER_GREENS;
      } else if (kindRoll < 0.78) {
        kind = 1;
        v = Math.pow(Math.random(), 1.45);
        size = 1.3 + Math.random() * 1.65;
        palette = v < 0.35 ? LOWER_GREENS : UPPER_GREENS;
      } else {
        kind = 2;
        v = Math.pow(Math.random(), 1.5);
        size = 14 + Math.random() * 22;
        palette = v < 0.3 ? LOWER_GREENS : UPPER_GREENS;
      }

      const color = palette[Math.floor(Math.random() * palette.length)];

      this.particles.push({
        ribbonIndex,
        kind,
        // Parametric arc coordinate s spanning wider than viewport for seamless leftward wrap
        s: Math.random() * 1.6 - 0.3,
        v,
        speedJitter: 0.9 + Math.random() * 0.2,
        size,
        shimmerSpeed: 0.8 + Math.random() * 1.9,
        shimmerPhase: Math.random() * Math.PI * 2,
        raySeed: Math.random() * Math.PI * 2,
        sprite: kind === 2 ? getSoftSprite(color, 52) : getPinpointSprite(color, 40, 0.44),
      });
    }
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const r = this.ribbons[p.ribbonIndex];
      // Continuously glide slowly to the left
      p.s -= r.driftSpeed * p.speedJitter * dt;
      if (p.s < -0.3) {
        p.s += 1.6;
      }
    }
  }

  /**
   * Evaluates a 3D serpentine ribbon point (nx, ny) plus optical fold-brightening factor.
   * Because x(s) itself curves back and forth with sin/cos harmonics, the ribbon genuinely
   * folds over itself in S-curves and hairpin bends just like real Arctic aurora curtains.
   */
  _evalRibbon(r, s, time) {
    const tShift1 = time * 0.17;
    const tShift2 = time * 0.27;
    const a1 = s * r.freq1 + tShift1 + r.phase;
    const a2 = s * r.freq2 - tShift2 * 0.6 + r.phase * 1.45;
    const a3 = s * (r.freq1 * 0.45) + time * 0.11 + r.phase * 0.7;

    // Horizontal serpentine folding (creates genuine curved S-bends and hairpin loops!)
    const xFold =
      Math.sin(a1) * r.xSwayAmp1 +
      Math.cos(a2) * r.xSwayAmp2 +
      Math.sin(a3 * 1.8) * 0.032;

    // Vertical undulation dipping & soaring dramatically in perspective
    const yFold =
      Math.cos(a1 * 0.95 + 0.5) * r.ySwayAmp1 +
      Math.sin(a2 * 0.9 - 0.4) * r.ySwayAmp2 +
      Math.cos(a3) * 0.04;

    // Optical depth derivative dx/ds: where the ribbon turns back on itself (|dx/ds| small),
    // the viewer looks lengthwise through the curtain wall -> real aurora limb-brightening!
    const dxds =
      1 +
      Math.cos(a1) * r.freq1 * r.xSwayAmp1 -
      Math.sin(a2) * r.freq2 * r.xSwayAmp2;
    const foldBright = Math.min(1.65, 0.78 + 0.55 / (Math.abs(dxds) + 0.42));

    // Perspective vertical ray tilt tilts softly with the local curve of the curtain
    const localTilt = r.rayTilt * Math.cos(a1 * 0.8);

    return {
      nx: s + xFold,
      ny: r.yBase + yFold,
      foldBright,
      localTilt,
    };
  }

  draw(ctx, time, reveal = 1) {
    if (reveal <= 0.005) return;

    const w = this.width;
    const h = this.height;
    const revealEase = 1 - Math.pow(1 - Math.min(1, reveal), 2.4);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const r = this.ribbons[p.ribbonIndex];

      // During reveal, unfurl gracefully from center outward as the golden star ripple passes
      const { nx, ny, foldBright, localTilt } = this._evalRibbon(r, p.s, time);
      if (nx < -0.15 || nx > 1.15) continue;

      const distFromCenter = Math.abs(nx - 0.5) * 2;
      const localReveal = Math.max(0, Math.min(1, (revealEase * 1.45 - distFromCenter * 0.55)));
      if (localReveal <= 0.01) continue;

      const breathe = 0.86 + 0.14 * Math.sin(time * 0.62 + p.s * 7.2 + r.phase);
      const pillarH = r.curtainHeight * breathe * (0.72 + 0.28 * foldBright);

      // Particles extend upward along slightly curved, converging geomagnetic field rays
      const x = (nx + localTilt * p.v + Math.sin(time * 0.5 + p.raySeed) * 0.002) * w;
      const y = (ny - p.v * pillarH) * h;

      // Fine vertical aurora curtain striations (rapid rippling rays)
      const rayStriation =
        0.34 +
        0.66 * Math.pow(0.5 + 0.5 * Math.sin(p.s * 42 + time * 0.52 + r.phase), 1.6);
      const shimmer = 0.68 + 0.32 * Math.sin(time * p.shimmerSpeed + p.shimmerPhase);

      // Sharp luminous emerald lower border tapering delicately upward into the night sky
      const verticalFade = Math.pow(1 - p.v, 1.32);
      const edgeFade = Math.min(1, Math.min((nx + 0.12) / 0.16, (1.12 - nx) / 0.16));

      const baseAlpha = p.kind === 0 ? 0.96 : p.kind === 1 ? 0.68 : 0.24;
      const alpha = Math.min(
        0.98,
        baseAlpha *
          r.alphaScale *
          foldBright *
          rayStriation *
          shimmer *
          verticalFade *
          Math.max(0, edgeFade) *
          localReveal
      );

      if (alpha < 0.012) continue;

      ctx.globalAlpha = alpha;
      if (p.kind === 2) {
        // Tall slender silky aurora curtain pillars
        const drawW = p.size * 0.72;
        const drawH = p.size * 3.85;
        ctx.drawImage(p.sprite, x - drawW * 0.5, y - drawH * 0.5, drawW, drawH);
      } else {
        ctx.drawImage(p.sprite, x - p.size * 0.5, y - p.size * 0.5, p.size, p.size);
      }
    }

    ctx.restore();
  }
}
