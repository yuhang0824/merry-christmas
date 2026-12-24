import { getGlowSprite, getSoftSprite } from './sprites.js';

const TREE_PURPLES = [
  '#7c3aed', // deep violet
  '#8b5cf6', // royal purple
  '#9333ea', // rich amethyst
  '#a855f7', // luminous purple
  '#c084fc', // radiant lavender
  '#d8b4fe', // soft lilac
  '#e9d5ff', // pale highlight
];

const GARLAND_PURPLES = ['#e9d5ff', '#f3e8ff', '#d8b4fe', '#c084fc'];
const STAR_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24'];

/**
 * Center 3D animated purple particle Christmas tree crowned with a yellow particle star.
 */
export class ParticleChristmasTree {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.centerX = 0;
    this.baseY = 0;
    this.treeHeight = 0;
    this.baseRadius = 0;
    this.bodyParticles = [];
    this.garlandParticles = [];
    this.emberParticles = [];
    this.starParticles = [];
    this.snowParticles = [];
    this.introProgress = 0;
    this.starGlowSprite = getSoftSprite('#fde047', 128);
    this.treeAuraSprite = getSoftSprite('#9333ea', 128);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    const isPortrait = height > width && width < 768;
    // Tree is always centered horizontally
    this.centerX = width * 0.5;
    this.baseY = isPortrait ? height * 0.89 : height * 0.895;
    this.treeHeight = isPortrait
      ? Math.min(height * 0.52, width * 1.18)
      : Math.min(height * 0.64, width * 0.54);
    this.baseRadius = this.treeHeight * 0.34;

    this._buildTree();
    this._buildTopStar();
    this._buildAmbientSnow();
  }

  resetIntro() {
    this.introProgress = 0;
  }

  _buildTree() {
    const scaleFactor = Math.max(0.7, Math.min(1.15, this.treeHeight / 520));
    const bodyCount = Math.floor(1450 * scaleFactor);
    const garlandCount = Math.floor(420 * scaleFactor);
    const emberCount = Math.floor(70 * scaleFactor);

    this.bodyParticles = [];
    this.garlandParticles = [];
    this.emberParticles = [];

    // 1. Main conical/tiered purple evergreen body
    const tiers = 6;
    for (let i = 0; i < bodyCount; i++) {
      // Slightly denser near outer silhouette and lower half where circumference is larger
      const hNorm = 1 - Math.sqrt(Math.random()); // 0 = base, 1 = tip
      const tierPhase = (hNorm * tiers) % 1;
      // Scalloped bough profile gives recognizable layered Christmas tree branches
      const tierFlare = 0.8 + 0.25 * (1 - tierPhase);
      const maxR = (1 - hNorm * 0.94) * this.baseRadius * tierFlare;

      // Bias toward the outer shell (0.55..1.0) so silhouette is crisp, with some inner depth
      const radialShell = 0.28 + 0.72 * Math.pow(Math.random(), 0.42);
      const r = maxR * radialShell;
      const angle = Math.random() * Math.PI * 2;

      const colorIdx = Math.min(
        TREE_PURPLES.length - 1,
        Math.floor(Math.pow(Math.random(), 0.85) * TREE_PURPLES.length)
      );
      const color = TREE_PURPLES[colorIdx];
      const isHighlight = colorIdx >= 5 && Math.random() < 0.45;

      this.bodyParticles.push({
        hNorm,
        r,
        angle,
        size: isHighlight ? 5.2 + Math.random() * 4.0 : 3.2 + Math.random() * 3.8,
        alpha: isHighlight ? 0.92 : 0.48 + Math.random() * 0.42,
        twinkleSpeed: 1.4 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        bobAmp: 1.2 + Math.random() * 2.4,
        introDelay: hNorm * 0.45 + Math.random() * 0.15,
        sprite: getGlowSprite(color, 28, isHighlight ? 0.34 : 0.26),
      });
    }

    // 2. Swirling luminous purple-lavender spiral garlands ascending the tree
    const spiralArms = 2;
    const turns = 5.4;
    for (let i = 0; i < garlandCount; i++) {
      const arm = i % spiralArms;
      const t = i / garlandCount; // 0 -> 1 from bottom to top
      const color = GARLAND_PURPLES[Math.floor(Math.random() * GARLAND_PURPLES.length)];

      this.garlandParticles.push({
        t,
        armOffset: (arm * Math.PI * 2) / spiralArms,
        turns,
        jitterR: (Math.random() - 0.5) * 8,
        jitterY: (Math.random() - 0.5) * 6,
        speed: 0.032 + Math.random() * 0.012,
        size: 4.5 + Math.random() * 3.8,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getGlowSprite(color, 28, 0.36),
      });
    }

    // 3. Gently rising purple stardust embers drifting off the tree
    for (let i = 0; i < emberCount; i++) {
      const color = TREE_PURPLES[3 + Math.floor(Math.random() * 4)];
      this.emberParticles.push({
        hNorm: Math.random(),
        angle: Math.random() * Math.PI * 2,
        radialOffset: 10 + Math.random() * 42,
        riseSpeed: 0.045 + Math.random() * 0.055,
        swirlSpeed: 0.3 + Math.random() * 0.5,
        size: 2.6 + Math.random() * 3.0,
        phase: Math.random() * Math.PI * 2,
        sprite: getGlowSprite(color, 24, 0.3),
      });
    }
  }

  _buildTopStar() {
    this.starParticles = [];
    const outerR = Math.max(17, Math.min(31, this.treeHeight * 0.055));
    const innerR = outerR * 0.42;
    const points = 5;

    // Precompute the 10 vertices of a crisp 5-pointed star
    const verts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    // Outline edge particles
    for (let i = 0; i < verts.length; i++) {
      const a = verts[i];
      const b = verts[(i + 1) % verts.length];
      const steps = 11;
      for (let s = 0; s < steps; s++) {
        const f = s / steps;
        const x = a.x + (b.x - a.x) * f;
        const y = a.y + (b.y - a.y) * f;
        const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
        this.starParticles.push({
          ox: x + (Math.random() - 0.5) * 1.6,
          oy: y + (Math.random() - 0.5) * 1.6,
          size: 4.4 + Math.random() * 3.4,
          twinkleSpeed: 2.2 + Math.random() * 3.0,
          twinklePhase: Math.random() * Math.PI * 2,
          orbitAmp: 0.5 + Math.random() * 1.0,
          sprite: getGlowSprite(color, 28, 0.4),
        });
      }
    }

    // Luminous inner golden core & radiating sparkles
    for (let i = 0; i < 75; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 1.45) * innerR * 1.15;
      const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
      this.starParticles.push({
        ox: Math.cos(angle) * dist,
        oy: Math.sin(angle) * dist,
        size: 4.0 + Math.random() * 4.8,
        twinkleSpeed: 1.8 + Math.random() * 2.6,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitAmp: 0.8 + Math.random() * 1.4,
        sprite: getGlowSprite(color, 28, 0.42),
      });
    }
  }

  _buildAmbientSnow() {
    const count = Math.max(28, Math.min(60, Math.floor(this.width / 26)));
    this.snowParticles = [];
    const snowSprite = getGlowSprite('#f3e8ff', 16, 0.35);

    for (let i = 0; i < count; i++) {
      this.snowParticles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: -8 - Math.random() * 10,
        vy: 14 + Math.random() * 22,
        size: 2.4 + Math.random() * 3.2,
        alpha: 0.14 + Math.random() * 0.28,
        swayPhase: Math.random() * Math.PI * 2,
        sprite: snowSprite,
      });
    }
  }

  update(dt) {
    this.introProgress = Math.min(1, this.introProgress + dt * 0.92);

    // Move garland particles gently upward along the spiral
    for (let i = 0; i < this.garlandParticles.length; i++) {
      const g = this.garlandParticles[i];
      g.t += g.speed * dt;
      if (g.t > 1) g.t -= 1;
    }

    // Rise embers
    for (let i = 0; i < this.emberParticles.length; i++) {
      const e = this.emberParticles[i];
      e.hNorm += e.riseSpeed * dt;
      e.angle += e.swirlSpeed * dt;
      if (e.hNorm > 1.08) {
        e.hNorm = 0.02 + Math.random() * 0.15;
        e.angle = Math.random() * Math.PI * 2;
      }
    }

    // Drift subtle foreground stardust snow
    for (let i = 0; i < this.snowParticles.length; i++) {
      const s = this.snowParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y > this.height + 10) {
        s.y = -10;
        s.x = Math.random() * this.width;
      }
      if (s.x < -10) s.x = this.width + 10;
    }
  }

  draw(ctx, time, pointer) {
    const cx = this.centerX;
    const baseY = this.baseY;
    const treeH = this.treeHeight;
    const focal = 680;
    const rotY = time * 0.42 + (pointer.active ? (pointer.nx - 0.5) * 0.35 : 0);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Soft ambient purple aura behind the tree so it glows cohesively
    const auraW = this.baseRadius * 2.9;
    const auraH = treeH * 1.15;
    ctx.globalAlpha = 0.24 * this.introProgress;
    ctx.drawImage(
      this.treeAuraSprite,
      cx - auraW * 0.5,
      baseY - treeH * 0.52 - auraH * 0.5,
      auraW,
      auraH
    );

    // 1. Purple Christmas tree body particles
    for (let i = 0; i < this.bodyParticles.length; i++) {
      const p = this.bodyParticles[i];
      const localIntro = Math.max(0, Math.min(1, (this.introProgress - p.introDelay) / 0.48));
      if (localIntro <= 0) continue;
      const ease = 1 - Math.pow(1 - localIntro, 3);

      const theta = p.angle + rotY + (1 - ease) * 2.2;
      const rad = p.r * (0.35 + 0.65 * ease);
      const x3d = Math.cos(theta) * rad;
      const z3d = Math.sin(theta) * rad;
      const scale = focal / (focal + z3d);

      const yOffset = (1 - ease) * 45 + Math.sin(time * 1.5 + p.twinklePhase) * p.bobAmp;
      const sx = cx + x3d * scale;
      const sy = baseY - p.hNorm * treeH * ease + yOffset;

      const depthFactor = 0.55 + 0.45 * ((z3d + this.baseRadius) / (2 * this.baseRadius + 1));
      const twinkle = 0.62 + 0.38 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
      const drawSize = p.size * scale * (0.85 + 0.25 * twinkle);

      ctx.globalAlpha = p.alpha * depthFactor * twinkle * ease;
      ctx.drawImage(p.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 2. Swirling spiral garland particles
    const garlandEase = Math.max(0, Math.min(1, (this.introProgress - 0.15) / 0.7));
    if (garlandEase > 0) {
      for (let i = 0; i < this.garlandParticles.length; i++) {
        const g = this.garlandParticles[i];
        const hNorm = g.t;
        const maxR = (1 - hNorm * 0.94) * this.baseRadius * 1.03 + g.jitterR;
        const theta = hNorm * Math.PI * 2 * g.turns + g.armOffset + rotY * 1.15;

        const x3d = Math.cos(theta) * maxR;
        const z3d = Math.sin(theta) * maxR;
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale;
        const sy = baseY - hNorm * treeH + g.jitterY;
        const frontBoost = z3d < 0 ? 1.0 : 0.48;
        const fadeEnds = Math.min(1, hNorm * 8, (1 - hNorm) * 7);
        const twinkle = 0.72 + 0.28 * Math.sin(time * 3.1 + g.twinklePhase);
        const drawSize = g.size * scale;

        ctx.globalAlpha = 0.85 * frontBoost * fadeEnds * twinkle * garlandEase;
        ctx.drawImage(g.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }
    }

    // 3. Rising purple stardust embers
    for (let i = 0; i < this.emberParticles.length; i++) {
      const e = this.emberParticles[i];
      const maxR = (1 - Math.min(0.95, e.hNorm) * 0.85) * this.baseRadius + e.radialOffset;
      const sx = cx + Math.cos(e.angle + rotY * 0.5) * maxR;
      const sy = baseY - e.hNorm * treeH;
      const fade = Math.sin(Math.min(1, e.hNorm) * Math.PI);

      ctx.globalAlpha = 0.55 * fade * this.introProgress;
      ctx.drawImage(e.sprite, sx - e.size * 0.5, sy - e.size * 0.5, e.size, e.size);
    }

    // 4. Golden yellow particle star at the top of the tree
    const starEase = Math.max(0, Math.min(1, (this.introProgress - 0.35) / 0.55));
    if (starEase > 0) {
      const starX = cx;
      const starY = baseY - treeH - Math.max(8, treeH * 0.016);
      const pulse = 0.92 + 0.1 * Math.sin(time * 2.4);

      // Warm golden radial halo
      const haloSize = Math.max(76, treeH * 0.19) * pulse * starEase;
      ctx.globalAlpha = 0.48 * starEase;
      ctx.drawImage(
        this.starGlowSprite,
        starX - haloSize * 0.5,
        starY - haloSize * 0.5,
        haloSize,
        haloSize
      );

      // Subtle 4-point starburst lens glint behind the yellow particle star
      const rayLen = Math.max(30, treeH * 0.085) * pulse * starEase;
      const rayGradH = ctx.createLinearGradient(starX - rayLen, starY, starX + rayLen, starY);
      rayGradH.addColorStop(0, 'rgba(253, 224, 71, 0)');
      rayGradH.addColorStop(0.5, `rgba(254, 240, 138, ${0.65 * starEase})`);
      rayGradH.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.strokeStyle = rayGradH;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(starX - rayLen, starY);
      ctx.lineTo(starX + rayLen, starY);
      ctx.stroke();

      const rayGradV = ctx.createLinearGradient(starX, starY - rayLen * 0.85, starX, starY + rayLen * 0.85);
      rayGradV.addColorStop(0, 'rgba(253, 224, 71, 0)');
      rayGradV.addColorStop(0.5, `rgba(254, 240, 138, ${0.65 * starEase})`);
      rayGradV.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.strokeStyle = rayGradV;
      ctx.beginPath();
      ctx.moveTo(starX, starY - rayLen * 0.85);
      ctx.lineTo(starX, starY + rayLen * 0.85);
      ctx.stroke();

      // Yellow star particles
      for (let i = 0; i < this.starParticles.length; i++) {
        const sp = this.starParticles[i];
        const twinkle = 0.68 + 0.32 * Math.sin(time * sp.twinkleSpeed + sp.twinklePhase);
        const px = starX + sp.ox * starEase + Math.cos(time * 2.0 + sp.twinklePhase) * sp.orbitAmp;
        const py = starY + sp.oy * starEase + Math.sin(time * 2.2 + sp.twinklePhase) * sp.orbitAmp;
        const drawSize = sp.size * (0.85 + 0.25 * twinkle) * starEase;

        ctx.globalAlpha = 0.95 * twinkle * starEase;
        ctx.drawImage(sp.sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
      }
    }

    // 5. Delicate foreground snowfall sparkle
    for (let i = 0; i < this.snowParticles.length; i++) {
      const s = this.snowParticles[i];
      const sx = s.x + Math.sin(time * 1.1 + s.swayPhase) * 10;
      ctx.globalAlpha = s.alpha;
      ctx.drawImage(s.sprite, sx - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
    }

    ctx.restore();
  }
}
