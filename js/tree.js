import { getPinpointSprite, getSoftSprite } from './sprites.js';

const TREE_PURPLES = [
  '#7c3aed', // deep royal violet
  '#8b5cf6', // vivid violet
  '#a855f7', // luminous purple
  '#c084fc', // radiant lavender
  '#d8b4fe', // soft lilac
  '#e9d5ff', // pale orchid
  '#f5f3ff', // incandescent lavender-white crown
];

const GARLAND_GOLDS = ['#f6d399', '#fde68a', '#e8b4b8', '#fef3c7'];
const TRUNK_COPPERS = ['#9a582e', '#b86f3e', '#78401f', '#cc8652'];
const STAR_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24', '#fffbeb'];

/**
 * Lush organic 3D purple stardust Christmas pine tree:
 * - Sweeping layered evergreen boughs with feathery needle clusters and glowing lavender ridges
 * - Fine golden-rose spiral garlands, pearl fairy bulbs, and delicate particle baubles
 * - Warm copper particle trunk at the base
 * - Crisp golden-yellow faceted 5-pointed particle star crowning the apex
 */
export class ParticleChristmasTree {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.centerX = 0;
    this.baseY = 0;
    this.treeHeight = 0;
    this.baseRadius = 0;
    this.trunkHeight = 0;

    this.boughParticles = [];
    this.garlandParticles = [];
    this.bulbParticles = [];
    this.ornamentParticles = [];
    this.trunkParticles = [];
    this.starParticles = [];
    this.introProgress = 0;

    this.treeAuraSprite = getSoftSprite('#9333ea', 128);
    this.crownAuraSprite = getSoftSprite('#e9d5ff', 96);
    this.starGlowSprite = getSoftSprite('#fde047', 128);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    const isPortrait = height > width && width < 768;
    this.centerX = width * 0.5;
    this.trunkHeight = isPortrait ? height * 0.045 : height * 0.056;
    this.baseY = isPortrait ? height * 0.89 : height * 0.885;
    this.treeHeight = isPortrait
      ? Math.min(height * 0.58, width * 1.25)
      : Math.min(height * 0.72, width * 0.56);
    this.baseRadius = this.treeHeight * 0.36;

    this._buildBoughs();
    this._buildGarland();
    this._buildBulbsAndOrnaments();
    this._buildTrunk();
    this._buildTopStar();
  }

  resetIntro() {
    this.introProgress = 0;
  }

  _buildBoughs() {
    this.boughParticles = [];
    const scale = Math.max(0.8, Math.min(1.15, this.treeHeight / 580));

    // 1. Lush organic pine whorls: sweeping bough arcs + feathery needle sprays
    const whorls = 22;
    for (let w = 0; w < whorls; w++) {
      // Start slightly above 0 (0.065) so drooping bottom boughs curve naturally with NO flat bottom edge
      const hNorm = 0.065 + (w / (whorls - 1)) * 0.925;
      const maxTierR = Math.pow(1 - (hNorm - 0.05) * 0.96, 0.9) * this.baseRadius;
      const branchesInWhorl = Math.max(5, Math.round((1 - hNorm * 0.58) * 14));
      const whorlAngleOffset = w * 1.41;

      for (let b = 0; b < branchesInWhorl; b++) {
        const baseAngle =
          whorlAngleOffset + (b / branchesInWhorl) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
        const branchLen = maxTierR * (0.78 + Math.random() * 0.28);
        const droop = (0.04 + (1 - hNorm) * 0.055) * (0.75 + Math.random() * 0.45);
        const curlDir = (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.28);

        const ptsPerBranch = Math.max(14, Math.floor((20 + (1 - hNorm) * 20) * scale));
        for (let k = 0; k < ptsPerBranch; k++) {
          // Bias particles outward (pow 0.62) so the full breadth of each bough is lush & luminous!
          const u = k / (ptsPerBranch - 1);
          const t = Math.pow(u, 0.62);
          const r = branchLen * t;
          const angle = baseAngle + curlDir * t * t + (Math.random() - 0.5) * (0.1 + 0.16 * t);

          // Organic drooping pine silhouette with gentle feathery flare near outer tips
          const branchDroop = -droop * Math.sin(t * Math.PI * 0.88) + 0.014 * t * t * t;
          const featherY = (Math.random() - 0.5) * (0.024 * (1 - hNorm * 0.42) + 0.008);
          const yNorm = Math.min(1.01, hNorm + branchDroop + featherY);

          // Glowing pearly-lavender upper ridges + rich amethyst-purple throughout the foliage
          const isRidgeHighlight = featherY > 0.004 && t > 0.28 && Math.random() < 0.45;
          const crownBoost = Math.pow(hNorm, 1.35) * 0.42 + (isRidgeHighlight ? 0.34 : 0);
          const colorPos = Math.min(0.999, Math.max(0, Math.random() * 0.65 + crownBoost));
          const color = TREE_PURPLES[Math.floor(colorPos * TREE_PURPLES.length)];

          const isLuminous = isRidgeHighlight || hNorm > 0.72 || Math.random() < 0.24;
          this.boughParticles.push({
            yNorm,
            r: Math.max(0, r + (Math.random() - 0.5) * 7),
            angle,
            size: isLuminous ? 3.0 + Math.random() * 2.8 : 2.0 + Math.random() * 2.1,
            alpha:
              (isLuminous ? 0.64 + Math.random() * 0.32 : 0.42 + Math.random() * 0.42) *
              (0.84 + 0.22 * hNorm),
            twinkleSpeed: 1.1 + Math.random() * 2.6,
            twinklePhase: Math.random() * Math.PI * 2,
            introDelay: Math.max(0, yNorm) * 0.45 + Math.random() * 0.14,
            sprite: getPinpointSprite(color, 20, isLuminous ? 0.34 : 0.26),
          });
        }
      }
    }

    // 2. Sweeping luminous lavender-purple draped foliage ribbons (gives the feathery crystalline texture)
    const ribbonCount = Math.floor(950 * scale);
    for (let i = 0; i < ribbonCount; i++) {
      const yNorm = 0.04 + Math.pow(Math.random(), 0.85) * 0.95;
      const maxR = Math.pow(1 - yNorm * 0.94, 0.9) * this.baseRadius;
      // Concentrate across outer 45%-100% shell for rich sculpted fullness
      const r = maxR * (0.42 + 0.58 * Math.pow(Math.random(), 0.55));
      const angle = yNorm * 28 + Math.random() * Math.PI * 2;
      const colorIdx = Math.min(
        TREE_PURPLES.length - 1,
        Math.floor((0.28 + yNorm * 0.5 + Math.random() * 0.3) * TREE_PURPLES.length)
      );
      const color = TREE_PURPLES[colorIdx];

      this.boughParticles.push({
        yNorm,
        r,
        angle,
        size: 2.3 + Math.random() * 2.6,
        alpha: 0.48 + Math.random() * 0.44,
        twinkleSpeed: 1.4 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        introDelay: yNorm * 0.45 + Math.random() * 0.16,
        sprite: getPinpointSprite(color, 20, 0.3),
      });
    }
  }

  _buildGarland() {
    const count = 380;
    this.garlandParticles = [];
    const turns = 5.4;

    for (let i = 0; i < count; i++) {
      const t = 0.04 + (i / count) * 0.93;
      const arm = i % 2;
      const color = GARLAND_GOLDS[Math.floor(Math.random() * GARLAND_GOLDS.length)];
      this.garlandParticles.push({
        t,
        armOffset: arm * Math.PI,
        turns,
        jitterR: (Math.random() - 0.5) * 6,
        jitterY: (Math.random() - 0.5) * 5,
        speed: 0.018 + Math.random() * 0.008,
        size: 2.4 + Math.random() * 2.2,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 20, 0.34),
      });
    }
  }

  _buildBulbsAndOrnaments() {
    this.bulbParticles = [];
    this.ornamentParticles = [];

    // 1. Bright pearl-white & warm-gold fairy lights with star glints across the boughs
    const bulbCount = 54;
    for (let i = 0; i < bulbCount; i++) {
      const yNorm = 0.08 + Math.random() * 0.85;
      const maxR = Math.pow(1 - yNorm * 0.94, 0.9) * this.baseRadius;
      const r = maxR * (0.62 + Math.random() * 0.4);
      const angle = Math.random() * Math.PI * 2;
      const color = Math.random() < 0.72 ? '#f5f3ff' : '#fde68a';

      this.bulbParticles.push({
        yNorm,
        r,
        angle,
        size: 6.2 + Math.random() * 3.8,
        twinkleSpeed: 1.5 + Math.random() * 2.4,
        twinklePhase: Math.random() * Math.PI * 2,
        introDelay: 0.25 + yNorm * 0.35,
        sprite: getPinpointSprite(color, 24, 0.36),
      });
    }

    // 2. Delicate lacy particle baubles hanging around the outer boughs
    const baubleCount = 16;
    for (let b = 0; b < baubleCount; b++) {
      const yNorm = 0.09 + (b / baubleCount) * 0.68 + (Math.random() - 0.5) * 0.03;
      const maxR = Math.pow(1 - yNorm * 0.93, 0.9) * this.baseRadius;
      const r = maxR * (0.78 + Math.random() * 0.24);
      const angle = b * 2.39996 + Math.random() * 0.35;
      const baubleRadius = 6.5 + Math.random() * 3.5;
      const color = Math.random() < 0.7 ? '#e9d5ff' : '#d8b4fe';
      const sprite = getPinpointSprite(color, 18, 0.36);

      const ringPts = 16;
      for (let k = 0; k < ringPts; k++) {
        const a = (k / ringPts) * Math.PI * 2;
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: Math.cos(a) * baubleRadius,
          dy: Math.sin(a) * baubleRadius,
          size: 2.2 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          introDelay: 0.32 + yNorm * 0.3,
          sprite,
        });
      }
      for (let k = 0; k < 7; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * baubleRadius * 0.65;
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          size: 2.0 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
          introDelay: 0.32 + yNorm * 0.3,
          sprite,
        });
      }
    }
  }

  _buildTrunk() {
    this.trunkParticles = [];
    const trunkR = Math.max(8, this.baseRadius * 0.068);
    const count = 155;

    for (let i = 0; i < count; i++) {
      const hFrac = Math.random();
      const r = trunkR * (0.4 + 0.6 * Math.sqrt(Math.random())) * (1.14 - hFrac * 0.22);
      const angle = Math.random() * Math.PI * 2;
      const color = TRUNK_COPPERS[Math.floor(Math.random() * TRUNK_COPPERS.length)];

      this.trunkParticles.push({
        hFrac,
        r,
        angle,
        size: 2.0 + Math.random() * 1.9,
        alpha: 0.5 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 18, 0.26),
      });
    }
  }

  _buildTopStar() {
    this.starParticles = [];
    const outerR = Math.max(20, Math.min(35, this.treeHeight * 0.057));
    const innerR = outerR * 0.4;
    const points = 5;

    const verts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    for (let i = 0; i < verts.length; i++) {
      const a = verts[i];
      const b = verts[(i + 1) % verts.length];
      const steps = 16;
      for (let s = 0; s < steps; s++) {
        const f = s / steps;
        const x = a.x + (b.x - a.x) * f;
        const y = a.y + (b.y - a.y) * f;
        const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
        this.starParticles.push({
          ox: x + (Math.random() - 0.5) * 0.9,
          oy: y + (Math.random() - 0.5) * 0.9,
          size: 2.8 + Math.random() * 2.2,
          twinkleSpeed: 2.0 + Math.random() * 2.8,
          twinklePhase: Math.random() * Math.PI * 2,
          orbitAmp: 0.25 + Math.random() * 0.45,
          sprite: getPinpointSprite(color, 20, 0.38),
        });
      }
    }

    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      const steps = i % 2 === 0 ? 10 : 5;
      for (let s = 1; s < steps; s++) {
        const f = s / steps;
        const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
        this.starParticles.push({
          ox: v.x * f + (Math.random() - 0.5) * 1.1,
          oy: v.y * f + (Math.random() - 0.5) * 1.1,
          size: 2.1 + Math.random() * 1.8,
          twinkleSpeed: 1.8 + Math.random() * 2.5,
          twinklePhase: Math.random() * Math.PI * 2,
          orbitAmp: 0.35 + Math.random() * 0.5,
          sprite: getPinpointSprite(color, 20, 0.34),
        });
      }
    }

    for (let i = 0; i < 45; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 1.35) * outerR * 0.55;
      const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
      this.starParticles.push({
        ox: Math.cos(a) * dist,
        oy: Math.sin(a) * dist,
        size: 2.3 + Math.random() * 2.8,
        twinkleSpeed: 2.2 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitAmp: 0.45 + Math.random() * 0.8,
        sprite: getPinpointSprite(color, 20, 0.36),
      });
    }
  }

  update(dt) {
    this.introProgress = Math.min(1, this.introProgress + dt * 0.92);

    for (let i = 0; i < this.garlandParticles.length; i++) {
      const g = this.garlandParticles[i];
      g.t += g.speed * dt;
      if (g.t > 0.97) g.t = 0.04;
    }
  }

  draw(ctx, time, pointer) {
    const cx = this.centerX;
    const baseY = this.baseY;
    const treeH = this.treeHeight;
    const focal = 760;
    const rotY = time * 0.28 + (pointer.active ? (pointer.nx - 0.5) * 0.28 : 0);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Rich ambient purple volume halo + luminous pearly-lavender upper crown glow
    const auraW = this.baseRadius * 2.7;
    const auraH = treeH * 1.1;
    ctx.globalAlpha = 0.28 * this.introProgress;
    ctx.drawImage(
      this.treeAuraSprite,
      cx - auraW * 0.5,
      baseY - treeH * 0.52 - auraH * 0.5,
      auraW,
      auraH
    );

    const crownSize = treeH * 0.38;
    ctx.globalAlpha = 0.34 * Math.max(0, (this.introProgress - 0.28) / 0.72);
    ctx.drawImage(
      this.crownAuraSprite,
      cx - crownSize * 0.5,
      baseY - treeH * 0.84 - crownSize * 0.5,
      crownSize,
      crownSize
    );

    // 1. Copper particle trunk
    const trunkEase = Math.min(1, this.introProgress * 1.8);
    for (let i = 0; i < this.trunkParticles.length; i++) {
      const tp = this.trunkParticles[i];
      const theta = tp.angle + rotY;
      const x3d = Math.cos(theta) * tp.r;
      const z3d = Math.sin(theta) * tp.r;
      const scale = focal / (focal + z3d);

      const sx = cx + x3d * scale;
      const sy = baseY + this.trunkHeight * (1 - tp.hFrac) - this.trunkHeight * 0.12;
      const depth = 0.6 + 0.4 * ((z3d + 12) / 24);
      const drawSize = tp.size * scale;

      ctx.globalAlpha = tp.alpha * depth * trunkEase;
      ctx.drawImage(tp.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 2. Lush organic purple pine boughs
    for (let i = 0; i < this.boughParticles.length; i++) {
      const p = this.boughParticles[i];
      const localIntro = Math.max(0, Math.min(1, (this.introProgress - p.introDelay) / 0.45));
      if (localIntro <= 0) continue;
      const ease = 1 - Math.pow(1 - localIntro, 3);

      const theta = p.angle + rotY + (1 - ease) * 1.4;
      const rad = p.r * (0.45 + 0.55 * ease);
      const x3d = Math.cos(theta) * rad;
      const z3d = Math.sin(theta) * rad;
      const scale = focal / (focal + z3d);

      const gentleSway = Math.sin(time * 1.1 + p.twinklePhase) * 0.9;
      const sx = cx + x3d * scale;
      const sy = baseY - p.yNorm * treeH * ease + (1 - ease) * 28 + gentleSway;

      const depthFactor = 0.48 + 0.52 * ((z3d + this.baseRadius) / (2 * this.baseRadius + 1));
      const twinkle = 0.72 + 0.28 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
      const drawSize = p.size * scale;

      ctx.globalAlpha = Math.min(0.98, p.alpha * depthFactor * twinkle * ease);
      ctx.drawImage(p.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 3. Delicate warm-gold spiral garlands
    const garlandEase = Math.max(0, Math.min(1, (this.introProgress - 0.18) / 0.62));
    if (garlandEase > 0) {
      for (let i = 0; i < this.garlandParticles.length; i++) {
        const g = this.garlandParticles[i];
        const yNorm = g.t;
        const maxR = Math.pow(1 - yNorm * 0.93, 0.9) * this.baseRadius * 1.03 + g.jitterR;
        const theta = yNorm * Math.PI * 2 * g.turns + g.armOffset + rotY * 1.05;

        const x3d = Math.cos(theta) * maxR;
        const z3d = Math.sin(theta) * maxR;
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale;
        const sy = baseY - yNorm * treeH + g.jitterY;
        const front = z3d < 0 ? 0.95 : 0.35;
        const endFade = Math.min(1, (yNorm - 0.04) * 8, (0.97 - yNorm) * 7);
        const twinkle = 0.7 + 0.3 * Math.sin(time * 3.0 + g.twinklePhase);
        const drawSize = g.size * scale;

        ctx.globalAlpha = Math.max(0, 0.78 * front * endFade * twinkle * garlandEase);
        ctx.drawImage(g.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }
    }

    // 4. Delicate lacy hanging baubles
    for (let i = 0; i < this.ornamentParticles.length; i++) {
      const o = this.ornamentParticles[i];
      const ease = Math.max(0, Math.min(1, (this.introProgress - o.introDelay) / 0.45));
      if (ease <= 0) continue;

      const theta = o.angle + rotY;
      const x3d = Math.cos(theta) * o.r;
      const z3d = Math.sin(theta) * o.r;
      const scale = focal / (focal + z3d);

      const sx = cx + x3d * scale + o.dx * scale;
      const sy = baseY - o.yNorm * treeH + o.dy * scale;
      const depth = z3d < 0 ? 0.92 : 0.4;
      const twinkle = 0.74 + 0.26 * Math.sin(time * 1.8 + o.phase);
      const drawSize = o.size * scale;

      ctx.globalAlpha = 0.76 * depth * twinkle * ease;
      ctx.drawImage(o.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 5. Sparkling fairy light bulbs with subtle cross flares
    for (let i = 0; i < this.bulbParticles.length; i++) {
      const b = this.bulbParticles[i];
      const ease = Math.max(0, Math.min(1, (this.introProgress - b.introDelay) / 0.45));
      if (ease <= 0) continue;

      const theta = b.angle + rotY;
      const x3d = Math.cos(theta) * b.r;
      const z3d = Math.sin(theta) * b.r;
      const scale = focal / (focal + z3d);

      const sx = cx + x3d * scale;
      const sy = baseY - b.yNorm * treeH;
      const depth = z3d < 0 ? 1.0 : 0.42;
      const twinkle = 0.6 + 0.4 * Math.sin(time * b.twinkleSpeed + b.twinklePhase);
      const drawSize = b.size * scale * (0.88 + 0.24 * twinkle);

      ctx.globalAlpha = 0.94 * depth * twinkle * ease;
      ctx.drawImage(b.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);

      if (z3d < 0 && twinkle > 0.72) {
        const arm = drawSize * 0.78;
        ctx.strokeStyle = `rgba(245, 243, 255, ${0.46 * twinkle * ease})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }

    // 6. Crisp golden-yellow faceted 5-pointed particle star at the apex
    const starEase = Math.max(0, Math.min(1, (this.introProgress - 0.35) / 0.55));
    if (starEase > 0) {
      const starX = cx;
      const starY = baseY - treeH - Math.max(16, treeH * 0.036);
      const pulse = 0.94 + 0.08 * Math.sin(time * 2.2);

      const haloSize = Math.max(78, treeH * 0.165) * pulse * starEase;
      ctx.globalAlpha = 0.44 * starEase;
      ctx.drawImage(
        this.starGlowSprite,
        starX - haloSize * 0.5,
        starY - haloSize * 0.5,
        haloSize,
        haloSize
      );

      for (let i = 0; i < this.starParticles.length; i++) {
        const sp = this.starParticles[i];
        const twinkle = 0.72 + 0.28 * Math.sin(time * sp.twinkleSpeed + sp.twinklePhase);
        const px = starX + sp.ox * starEase + Math.cos(time * 1.8 + sp.twinklePhase) * sp.orbitAmp;
        const py = starY + sp.oy * starEase + Math.sin(time * 2.0 + sp.twinklePhase) * sp.orbitAmp;
        const drawSize = sp.size * (0.9 + 0.2 * twinkle) * starEase;

        ctx.globalAlpha = 0.96 * twinkle * starEase;
        ctx.drawImage(sp.sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
      }
    }

    ctx.restore();
  }
}
