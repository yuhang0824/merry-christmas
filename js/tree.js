import { getPinpointSprite, getSoftSprite } from './sprites.js?v=6';

// Synchronized opening choreography timeline (seconds)
export const TIMELINE = {
  SEEDS_END: 1.1,
  GATHER_END: 2.5,
  SPIRAL_END: 5.6,
  STAR_START: 5.6,
  STAR_END: 6.2,
  TREE_START: 6.05,
  TREE_END: 8.15,
  TRUNK_START: 8.05,
  TRUNK_END: 8.7,
  RIPPLE_START: 8.75,
  RIPPLE_END: 10.65,
  WORLD_START: 9.1,
  WORLD_END: 11.1,
  TEXT_START: 10.15,
  TEXT_END: 12.8,
  COMPLETE: 13.05,
};

const DEEP_PURPLES = ['#5b21b6', '#6d28d9', '#7c3aed'];
const MID_PURPLES = ['#7c3aed', '#8b5cf6', '#9333ea', '#a855f7'];
const LIGHT_PURPLES = ['#c084fc', '#d8b4fe', '#e9d5ff', '#f5f3ff'];

const GARLAND_GOLDS = ['#fde68a', '#f6d399', '#f3e8ff', '#fef08a'];
const BAUBLE_COLORS = ['#fde68a', '#facc15', '#f3e8ff', '#f0abfc', '#fda4af', '#e9d5ff'];
const ICICLE_COLORS = ['#e9d5ff', '#f5f3ff', '#fef08a'];
const TRUNK_RIDGES = ['#b87344', '#c98856', '#9a582e', '#a86438'];
const TRUNK_GROOVES = ['#4a2814', '#5e3319', '#3b1f10', '#6d3c1e'];
const STAR_YELLOWS = ['#fde047', '#facc15', '#fef08a', '#fbbf24', '#fffbeb'];
const SWIRL_COLORS = ['#c084fc', '#e9d5ff', '#a855f7', '#fde047', '#f5f3ff'];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Multi-tiered realistic 3D purple particle Christmas tree with:
 * - Choreographed intro: seed particles -> gather -> 2.5-turn ascending spiral to center apex
 *   -> top-down generation (Star -> 8 layered pine tiers -> realistic root-flared bark trunk)
 *   -> expanding golden-yellow ripple from the top star
 * - Clearly visible layered spruce tiers with top-ridge lavender frost & shaded violet undersides
 * - Abundant ornaments: 3D baubles with hooks, crystal icicles, mini gift boxes, hanging stars,
 *   scalloped draped garlands, and twinkling fairy bulbs
 * - Realistic furrowed copper-brown trunk with flared roots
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
    this.starY = 0;

    this.introParticles = [];
    this.scanRingParticles = [];
    this.rippleSparks = [];
    this.boughParticles = [];
    this.innerSpineParticles = [];
    this.garlandParticles = [];
    this.bulbParticles = [];
    this.ornamentParticles = [];
    this.trunkParticles = [];
    this.starParticles = [];

    this.treeAuraSprite = getSoftSprite('#9333ea', 128);
    this.crownAuraSprite = getSoftSprite('#e9d5ff', 96);
    this.starGlowSprite = getSoftSprite('#fde047', 128);
    this.vortexGlowSprite = getSoftSprite('#c084fc', 128);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    const isPortrait = height > width && width < 768;
    this.centerX = width * 0.5;
    this.treeHeight = isPortrait
      ? Math.min(height * 0.52, width * 1.15)
      : Math.min(height * 0.71, width * 0.54);
    this.trunkHeight = Math.max(36, this.treeHeight * 0.11);
    this.baseY = isPortrait ? height * 0.88 : height * 0.855;
    this.baseRadius = this.treeHeight * 0.37;
    this.starY = this.baseY - this.treeHeight - Math.max(16, this.treeHeight * 0.036);

    this._buildIntroSwirl();
    this._buildScanRing();
    this._buildRippleSparks();
    this._buildLayeredBoughs();
    this._buildInnerTrunkSpine();
    this._buildDrapedGarlands();
    this._buildRichOrnaments();
    this._buildRealisticTrunk();
    this._buildTopStar();
  }

  /**
   * Returns a launch point on the right-facing & upper boughs of the tree so the
   * right-side "Merry Christmas" particle greeting radiates directly from the tree.
   */
  sampleEmitPoint(indexBias = Math.random()) {
    // Concentrate launches from upper-mid to lower-right boughs facing the subtitle
    const yNorm = 0.18 + Math.pow(indexBias, 0.9) * 0.74;
    const maxR = Math.pow(1 - yNorm * 0.9, 0.88) * this.baseRadius;
    const xOffset = (0.15 + Math.random() * 0.85) * maxR;
    return {
      x: this.centerX + xOffset,
      y: this.baseY - yNorm * this.treeHeight + (Math.random() - 0.5) * 18,
    };
  }

  /**
   * Returns current expanding yellow ripple geometry so the purple starry sky blooms radially behind it.
   */
  getRippleState(introTime) {
    if (introTime < TIMELINE.RIPPLE_START) {
      return { active: false, x: this.centerX, y: this.starY, radius: 0, progress: 0 };
    }
    const p = Math.min(1, (introTime - TIMELINE.RIPPLE_START) / (TIMELINE.RIPPLE_END - TIMELINE.RIPPLE_START));
    const ease = 1 - Math.pow(1 - p, 2.2);
    const maxRadius = Math.hypot(this.width, this.height) * 0.92;
    return {
      active: introTime <= TIMELINE.RIPPLE_END,
      x: this.centerX,
      y: this.starY,
      radius: 14 + ease * maxRadius,
      progress: p,
    };
  }

  _buildIntroSwirl() {
    this.introParticles = [];
    const total = 360;
    const w = this.width;
    const h = this.height;

    for (let i = 0; i < total; i++) {
      const isSeed = i < 10; // First 10 lonely particles appear widely scattered across the pure black canvas

      // Spread particles generously across the ENTIRE screen instead of clustering near the center!
      const spawnX = isSeed
        ? w * (0.14 + Math.random() * 0.72)
        : w * (0.03 + Math.random() * 0.94);
      const spawnY = isSeed
        ? h * (0.16 + Math.random() * 0.68)
        : h * (0.04 + Math.random() * 0.92);

      const color = isSeed
        ? (i % 3 === 0 ? '#fde047' : '#e9d5ff')
        : SWIRL_COLORS[Math.floor(Math.random() * SWIRL_COLORS.length)];

      // Wider trail lag & much airier radial/vertical dispersion so the opening vortex feels dreamy & expansive
      const trailFrac = i / total;

      this.introParticles.push({
        isSeed,
        spawnX,
        spawnY,
        driftAmpX: 10 + Math.random() * 18,
        driftAmpY: 8 + Math.random() * 16,
        gatherAngle: Math.random() * Math.PI * 2,
        gatherRadius: 12 + Math.pow(Math.random(), 0.85) * 82, // much looser, airier gathering cloud!
        gatherDelay: isSeed ? i * 0.065 : Math.random() * 0.72,
        trailLag: trailFrac * 0.34, // longer, more dispersed starry comet tail during the 2.5 turns
        ribbonSpreadR: (Math.random() - 0.5) * 68 * (0.45 + trailFrac),
        ribbonSpreadY: (Math.random() - 0.5) * 58 * (0.45 + trailFrac),
        looseOrbitAmp: 6 + Math.random() * 18,
        size: isSeed ? 3.2 + Math.random() * 1.8 : 1.65 + Math.random() * 2.1,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, isSeed ? 0.48 : 0.44),
      });
    }
  }

  _buildScanRing() {
    // 260 luminous particles forming the descending 3D horizontal particle light-ring (粒子光圈)
    // that sweeps top-to-bottom while weaving the Christmas tree directly behind it
    this.scanRingParticles = [];
    const count = 260;
    const ringColors = ['#ffffff', '#f5f3ff', '#e9d5ff', '#d8b4fe', '#fde68a', '#c084fc'];

    for (let i = 0; i < count; i++) {
      const isTrailingSpark = i >= 190;
      const color = ringColors[Math.floor(Math.random() * ringColors.length)];
      this.scanRingParticles.push({
        baseAngle: (i / 190) * Math.PI * 2 + (Math.random() - 0.5) * 0.16,
        orbitSpeed: 1.6 + Math.random() * 1.1,
        radiusJitter: isTrailingSpark ? 0.72 + Math.random() * 0.36 : 0.94 + Math.random() * 0.14,
        yLag: isTrailingSpark ? 0.012 + Math.random() * 0.055 : (Math.random() - 0.5) * 0.012,
        size: isTrailingSpark ? 1.45 + Math.random() * 1.6 : 2.3 + Math.random() * 2.3,
        isTrailingSpark,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, isTrailingSpark ? 0.42 : 0.5),
      });
    }
  }

  _buildRippleSparks() {
    this.rippleSparks = [];
    const count = 110;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
      this.rippleSparks.push({
        angle,
        speedMul: 0.92 + Math.random() * 0.16,
        radialJitter: (Math.random() - 0.5) * 14,
        size: 1.8 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, 0.48),
      });
    }
  }

  _buildLayeredBoughs() {
    this.boughParticles = [];
    const scale = Math.max(0.8, Math.min(1.15, this.treeHeight / 580));

    // 8 sculpted, organically overlapping evergreen spruce tiers (clearly layered like a real pine tree, with no empty air gaps)
    const tierCount = 8;
    for (let tier = 0; tier < tierCount; tier++) {
      const tierFrac = tier / (tierCount - 1); // 0 = widest bottom skirt, 1 = top spire tier
      // Overlapping botanical tier heights: upper tier skirt overhangs the narrow waist of the tier below
      const tierTopY = 0.165 + tierFrac * 0.765;
      const tierDrop = 0.145 * (1 - tierFrac * 0.36);
      const tierOuterR = Math.pow(1 - tierFrac * 0.85, 0.92) * this.baseRadius;
      const limbCount = Math.max(7, Math.round(14 - tierFrac * 6.5));
      const tierAngleOffset = tier * 1.18;

      for (let limb = 0; limb < limbCount; limb++) {
        const limbAngle =
          tierAngleOffset + (limb / limbCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const limbLen = tierOuterR * (0.85 + Math.random() * 0.2);
        const limbCurvature = (Math.random() < 0.5 ? -1 : 1) * (0.09 + Math.random() * 0.15);

        // Main pine bough arm + lateral feathery needle sub-twigs
        const segments = Math.max(13, Math.floor((22 - tierFrac * 8) * scale));
        for (let seg = 0; seg < segments; seg++) {
          const u = seg / (segments - 1);
          const t = Math.pow(u, 0.64);
          const baseR = limbLen * t;
          // Graceful sweeping spruce bough: slopes down steeply enough to overlap the next tier's waist
          const boughY =
            tierTopY - tierDrop * Math.pow(t, 1.18) + 0.018 * Math.pow(t, 3.0);
          const angle = limbAngle + limbCurvature * t * t;

          // 3 needles per segment: frosted upper bough rim + rich feathery purple foliage + shaded under-layer
          const needleCount = t > 0.2 ? 3 : 2;
          for (let n = 0; n < needleCount; n++) {
            const isTopRim = n === 0;
            const sideSign = n === 1 ? -1 : n === 2 ? 1 : 0;
            const lateralSpread =
              sideSign * (0.09 + 0.16 * Math.sin(t * Math.PI)) * (0.6 + Math.random() * 0.7);
            const radialFan = (Math.random() - 0.4) * (10 + 16 * t);

            let yOffset;
            let palette;
            let alpha;
            let size;

            if (isTopRim) {
              // Bright frosted lavender/lilac top edge makes every tier skirt stand out cleanly!
              yOffset = 0.008 + Math.random() * 0.014;
              palette = t > 0.3 || tierFrac > 0.6 ? LIGHT_PURPLES : MID_PURPLES;
              alpha = 0.78 + Math.random() * 0.2;
              size = 1.9 + Math.random() * 1.7;
            } else {
              const isUnderShadow = Math.random() < 0.44;
              yOffset = isUnderShadow
                ? -(0.008 + Math.random() * 0.022)
                : (Math.random() - 0.5) * 0.018;
              palette = isUnderShadow ? DEEP_PURPLES : MID_PURPLES;
              alpha = isUnderShadow ? 0.42 + Math.random() * 0.28 : 0.58 + Math.random() * 0.34;
              size = isUnderShadow ? 1.4 + Math.random() * 1.3 : 1.6 + Math.random() * 1.5;
            }

            const yNorm = Math.min(1.0, boughY + yOffset);
            const color = palette[Math.floor(Math.random() * palette.length)];

            this.boughParticles.push({
              yNorm,
              tierIndex: tier,
              r: Math.max(0, baseR + radialFan),
              angle: angle + lateralSpread,
              size,
              alpha,
              twinkleSpeed: 1.1 + Math.random() * 2.5,
              twinklePhase: Math.random() * Math.PI * 2,
              sprite: getPinpointSprite(color, 40, isTopRim ? 0.48 : 0.44),
            });
          }
        }
      }

      // Luminous frosted rim tracing the scalloped lower skirt of each tier so layers remain unmistakably readable
      const skirtRimCount = Math.floor((76 - tierFrac * 34) * scale);
      for (let s = 0; s < skirtRimCount; s++) {
        const a = (s / skirtRimCount) * Math.PI * 2;
        const scallop = 0.87 + 0.15 * Math.cos(a * limbCount - tierAngleOffset * limbCount);
        const r = tierOuterR * scallop * (0.93 + Math.random() * 0.09);
        const yNorm = tierTopY - tierDrop * 0.84 + (Math.random() - 0.5) * 0.016;
        const color = LIGHT_PURPLES[Math.floor(Math.random() * LIGHT_PURPLES.length)];

        this.boughParticles.push({
          yNorm,
          tierIndex: tier,
          r,
          angle: a,
          size: 1.8 + Math.random() * 1.6,
          alpha: 0.76 + Math.random() * 0.22,
          twinkleSpeed: 1.5 + Math.random() * 2.6,
          twinklePhase: Math.random() * Math.PI * 2,
          sprite: getPinpointSprite(color, 40, 0.48),
        });
      }
    }

    // Continuous deep-violet inner foliage core binding all 8 tiers organically (no hollow gaps!)
    const innerCoreCount = Math.floor(640 * scale);
    for (let i = 0; i < innerCoreCount; i++) {
      const yNorm = 0.06 + Math.pow(Math.random(), 0.88) * 0.88;
      const coreMaxR = Math.pow(1 - yNorm * 0.9, 0.92) * this.baseRadius * 0.56;
      const r = coreMaxR * Math.pow(Math.random(), 0.75);
      const angle = Math.random() * Math.PI * 2;
      const pal = Math.random() < 0.6 ? DEEP_PURPLES : MID_PURPLES;
      const color = pal[Math.floor(Math.random() * pal.length)];

      this.boughParticles.push({
        yNorm,
        tierIndex: 0,
        r,
        angle,
        size: 1.5 + Math.random() * 1.4,
        alpha: 0.36 + Math.random() * 0.3,
        twinkleSpeed: 1.2 + Math.random() * 2.4,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, 0.42),
      });
    }

    // Top luminous spire crown (yNorm 0.90 -> 1.0) tapering cleanly right into the yellow star
    const crownCount = Math.floor(240 * scale);
    for (let i = 0; i < crownCount; i++) {
      const f = Math.random(); // 0 = base of spire, 1 = tip
      const yNorm = 0.89 + f * 0.11;
      const r = (1 - f) * this.baseRadius * 0.14 * Math.pow(Math.random(), 0.5);
      const angle = Math.random() * Math.PI * 2;
      const color = LIGHT_PURPLES[Math.floor(Math.random() * LIGHT_PURPLES.length)];

      this.boughParticles.push({
        yNorm,
        tierIndex: tierCount,
        r,
        angle,
        size: 1.7 + Math.random() * 1.6,
        alpha: 0.78 + Math.random() * 0.22,
        twinkleSpeed: 1.8 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, 0.48),
      });
    }
  }

  /**
   * Dense central woody & glowing purple-core "trunk" column running straight up through
   * the middle axis of the Christmas tree from base to crown, giving rich structural fullness.
   */
  _buildInnerTrunkSpine() {
    this.innerSpineParticles = [];
    const baseTrunkR = Math.max(11, this.baseRadius * 0.082);
    const spineCount = 780;
    const warmLowerSpine = ['#b87344', '#9a582e', '#c98856', '#7c4b5e'];
    const purpleSpine = ['#7c3aed', '#8b5cf6', '#a855f7', '#c084fc', '#d8b4fe'];

    for (let i = 0; i < spineCount; i++) {
      const yNorm = Math.pow(Math.random(), 0.92) * 0.92; // denser in lower & mid trunk, tapering to spire
      const colRadius = Math.max(2.2, baseTrunkR * (0.78 - yNorm * 0.62));
      const angle = Math.random() * Math.PI * 2;
      // Concentrate heavily on the outer bark cylinder + solid interior fill
      const radialBias = Math.random() < 0.7 ? 0.75 + Math.random() * 0.3 : Math.random() * 0.75;
      const r = colRadius * radialBias;

      // Lower section shows warm woody copper-bark peeking through; transitions gracefully into luminous purple trunk core upward
      const useWoody = yNorm < 0.38 && Math.random() < (1 - yNorm / 0.42);
      const pal = useWoody ? warmLowerSpine : purpleSpine;
      const color = pal[Math.floor(Math.random() * pal.length)];

      this.innerSpineParticles.push({
        yNorm,
        r,
        angle,
        size: 1.55 + Math.random() * 1.45,
        alpha: useWoody ? 0.56 + Math.random() * 0.34 : 0.48 + Math.random() * 0.38,
        twinkleSpeed: 1.1 + Math.random() * 2.2,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, 0.46),
      });
    }
  }

  _buildDrapedGarlands() {
    this.garlandParticles = [];
    // Graceful scalloped catenary garlands draping from bough tip to bough tip on tiers 0..6
    const tierCount = 7;
    for (let tier = 0; tier < tierCount; tier++) {
      const tierFrac = tier / 7;
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius * 0.98;
      const swagCount = Math.max(5, Math.round(9 - tierFrac * 4));
      const dotsPerTier = Math.max(46, Math.round(96 - tierFrac * 44));

      for (let i = 0; i < dotsPerTier; i++) {
        const u = i / dotsPerTier;
        const angle = u * Math.PI * 2 + tier * 0.7;
        // Catenary U-shaped dip between consecutive bough attachment points
        const swagPhase = (u * swagCount) % 1;
        const catenaryDip = Math.sin(swagPhase * Math.PI) * (0.032 - tierFrac * 0.012);
        const yNorm = tierTopY - tierDrop * 0.58 - catenaryDip;
        const color = GARLAND_GOLDS[Math.floor(Math.random() * GARLAND_GOLDS.length)];

        this.garlandParticles.push({
          yNorm,
          r: tierOuterR + (Math.random() - 0.5) * 4,
          angle,
          size: 1.65 + Math.random() * 1.4,
          twinklePhase: Math.random() * Math.PI * 2,
          sprite: getPinpointSprite(color, 40, 0.48),
        });
      }
    }
  }

  _buildRichOrnaments() {
    this.ornamentParticles = [];
    this.bulbParticles = [];

    const tierCount = 8;

    // 1. 28 Shaded Hanging Bauble Spheres (with tiny hook, spherical highlight & festive colors)
    const baubleCount = 28;
    for (let b = 0; b < baubleCount; b++) {
      const tier = Math.floor((b / baubleCount) * 7); // tiers 0..6
      const tierFrac = tier / (tierCount - 1);
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius;

      const yNorm = tierTopY - tierDrop * (0.62 + Math.random() * 0.24);
      const r = tierOuterR * (0.76 + Math.random() * 0.24);
      const angle = b * 2.39996 + tier * 0.9;
      const radius = 6.8 + Math.random() * 3.8 * (1 - tierFrac * 0.3);
      const color = BAUBLE_COLORS[b % BAUBLE_COLORS.length];
      const sprite = getPinpointSprite(color, 40, 0.5);
      const glintSprite = getPinpointSprite('#ffffff', 40, 0.52);

      // Tiny hanging thread + cap at top of bauble
      for (let h = 1; h <= 3; h++) {
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: 0,
          dy: -radius - h * 2.1,
          size: 1.25,
          phase: b,
          sprite: getPinpointSprite('#fde68a', 32, 0.48),
        });
      }

      // Crisp sphere outline
      const ringPts = 16;
      for (let k = 0; k < ringPts; k++) {
        const a = (k / ringPts) * Math.PI * 2;
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: Math.cos(a) * radius,
          dy: Math.sin(a) * radius,
          size: 1.85 + Math.random() * 0.7,
          phase: b + k * 0.2,
          sprite,
        });
      }

      // Shaded interior sheen dots + bright upper-left specular highlight
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * radius * 0.64;
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          size: 1.65 + Math.random() * 0.85,
          phase: b + k,
          sprite,
        });
      }
      this.ornamentParticles.push({
        yNorm,
        r,
        angle,
        dx: -radius * 0.34,
        dy: -radius * 0.34,
        size: 3.1,
        phase: b * 1.3,
        sprite: glintSprite,
      });
    }

    // 2. 14 Slender Crystal Icicle / Teardrop Pendants hanging off outer bough tips
    const icicleCount = 14;
    for (let c = 0; c < icicleCount; c++) {
      const tier = c % 6;
      const tierFrac = tier / (tierCount - 1);
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius;

      const yNorm = tierTopY - tierDrop * 0.92;
      const r = tierOuterR * (0.9 + Math.random() * 0.12);
      const angle = c * 2.75 + 0.55;
      const len = 13 + Math.random() * 7;
      const color = ICICLE_COLORS[c % ICICLE_COLORS.length];
      const sprite = getPinpointSprite(color, 40, 0.48);

      for (let k = 0; k < 8; k++) {
        const f = k / 7;
        const spread = Math.sin(f * Math.PI) * 2.4;
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: (k % 2 === 0 ? -1 : 1) * spread * 0.5,
          dy: f * len,
          size: 1.9 - f * 0.7,
          phase: c + f * 2,
          sprite,
        });
      }
    }

    // 3. 8 Miniature Gift Box Ornaments (crisp box outline + ribbon cross + bow!)
    const giftCount = 8;
    for (let g = 0; g < giftCount; g++) {
      const tier = Math.floor((g / giftCount) * 5);
      const tierFrac = tier / (tierCount - 1);
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius;

      const yNorm = tierTopY - tierDrop * 0.55;
      const r = tierOuterR * (0.68 + Math.random() * 0.25);
      const angle = g * 2.15 + 1.1;
      const half = 6.4;
      const boxSprite = getPinpointSprite('#e9d5ff', 36, 0.48);
      const ribbonSprite = getPinpointSprite('#fde047', 36, 0.52);

      // Perimeter square
      for (let s = 0; s < 4; s++) {
        const f = (s / 3) * 2 - 1;
        this.ornamentParticles.push(
          { yNorm, r, angle, dx: f * half, dy: -half, size: 1.65, phase: g, sprite: boxSprite },
          { yNorm, r, angle, dx: f * half, dy: half, size: 1.65, phase: g, sprite: boxSprite },
          { yNorm, r, angle, dx: -half, dy: f * half, size: 1.65, phase: g, sprite: boxSprite },
          { yNorm, r, angle, dx: half, dy: f * half, size: 1.65, phase: g, sprite: boxSprite }
        );
      }
      // Golden ribbon cross & bow loops on top
      for (let s = -1; s <= 1; s++) {
        this.ornamentParticles.push(
          { yNorm, r, angle, dx: 0, dy: s * half * 0.65, size: 1.75, phase: g, sprite: ribbonSprite },
          { yNorm, r, angle, dx: s * half * 0.65, dy: 0, size: 1.75, phase: g, sprite: ribbonSprite }
        );
      }
      this.ornamentParticles.push(
        { yNorm, r, angle, dx: -3.0, dy: -half - 2.6, size: 2.0, phase: g, sprite: ribbonSprite },
        { yNorm, r, angle, dx: 3.0, dy: -half - 2.6, size: 2.0, phase: g, sprite: ribbonSprite }
      );
    }

    // 4. 12 Miniature Hanging 4-Point Sparkle Stars along outer boughs
    for (let st = 0; st < 12; st++) {
      const tier = st % 7;
      const tierFrac = tier / (tierCount - 1);
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius;

      const yNorm = tierTopY - tierDrop * 0.82;
      const r = tierOuterR * (0.85 + Math.random() * 0.15);
      const angle = st * 2.58 + 0.3;
      const arm = 5.5;
      const starSprite = getPinpointSprite('#fef08a', 36, 0.5);

      const offsets = [
        [0, 0],
        [0, -arm],
        [0, -arm * 0.5],
        [0, arm],
        [0, arm * 0.5],
        [-arm, 0],
        [-arm * 0.5, 0],
        [arm, 0],
        [arm * 0.5, 0],
      ];
      for (let k = 0; k < offsets.length; k++) {
        this.ornamentParticles.push({
          yNorm,
          r,
          angle,
          dx: offsets[k][0],
          dy: offsets[k][1],
          size: k === 0 ? 2.4 : 1.35,
          phase: st + k * 0.3,
          sprite: starSprite,
        });
      }
    }

    // 5. 68 Twinkling Fairy Bulbs nestled across every tier
    const bulbCount = 68;
    for (let i = 0; i < bulbCount; i++) {
      const tier = i % tierCount;
      const tierFrac = tier / (tierCount - 1);
      const tierTopY = 0.145 + tierFrac * 0.785;
      const tierDrop = 0.085 * (1 - tierFrac * 0.42);
      const tierOuterR = Math.pow(1 - tierFrac * 0.86, 0.94) * this.baseRadius;

      const yNorm = tierTopY - tierDrop * (0.2 + Math.random() * 0.75);
      const r = tierOuterR * (0.48 + Math.random() * 0.52);
      const angle = Math.random() * Math.PI * 2;
      const color = i % 3 === 0 ? '#fde68a' : '#f5f3ff';

      this.bulbParticles.push({
        yNorm,
        r,
        angle,
        size: 3.8 + Math.random() * 2.5,
        twinkleSpeed: 1.5 + Math.random() * 2.6,
        twinklePhase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 44, 0.48),
      });
    }
  }

  _buildRealisticTrunk() {
    this.trunkParticles = [];
    const baseTrunkR = Math.max(11, this.baseRadius * 0.082);
    const furrowCount = 14;
    const count = 780;

    // 1. Dense crisp 3D bark body (vertical ridges + deep walnut crevices + flared root buttresses)
    for (let i = 0; i < count; i++) {
      const hFrac = Math.random(); // 0 = flared ground roots, 1 = top beneath Tier 0
      const angle = Math.random() * Math.PI * 2;

      const rootButtress =
        1 + 0.68 * Math.pow(1 - hFrac, 2.4) * (0.68 + 0.32 * Math.cos(angle * 4 + 0.4));
      const taper = 1.0 - hFrac * 0.26;
      const barkWave = Math.sin(angle * furrowCount + hFrac * 3.2);
      const isRidge = barkWave > -0.1;

      const surfaceR =
        baseTrunkR *
        taper *
        rootButtress *
        (isRidge ? 0.96 + Math.random() * 0.1 : 0.8 + Math.random() * 0.1);
      const r = Math.random() < 0.82 ? surfaceR : surfaceR * (0.35 + Math.random() * 0.55);

      let color;
      if (hFrac > 0.8 && Math.random() < 0.25) {
        color = '#8b5e8d';
      } else {
        const pal = isRidge ? TRUNK_RIDGES : TRUNK_GROOVES;
        color = pal[Math.floor(Math.random() * pal.length)];
      }

      this.trunkParticles.push({
        hFrac,
        r,
        angle,
        isRim: false,
        size: isRidge ? 1.65 + Math.random() * 1.4 : 1.35 + Math.random() * 1.1,
        alpha: isRidge ? 0.68 + Math.random() * 0.3 : 0.45 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 36, 0.46),
      });
    }

    // 2. Reinforced crisp outer bark shell particles so left/right trunk edges & root contours read boldly!
    const rimCount = 340;
    const rimColors = ['#e0a168', '#d48d52', '#c98249', '#f0bc88'];
    for (let i = 0; i < rimCount; i++) {
      const hFrac = i / (rimCount - 1);
      const angle = (i % 2 === 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.9;
      const rootButtress =
        1 + 0.68 * Math.pow(1 - hFrac, 2.4) * (0.68 + 0.32 * Math.cos(angle * 4 + 0.4));
      const taper = 1.0 - hFrac * 0.26;
      const r = baseTrunkR * taper * rootButtress * (1.02 + (Math.random() - 0.5) * 0.05);
      const color = rimColors[Math.floor(Math.random() * rimColors.length)];

      this.trunkParticles.push({
        hFrac,
        r,
        angle,
        isRim: true,
        size: 1.95 + Math.random() * 1.35,
        alpha: 0.82 + Math.random() * 0.18,
        phase: Math.random() * Math.PI * 2,
        sprite: getPinpointSprite(color, 40, 0.5),
      });
    }

    // 3. Flared root tendrils anchoring solidly into the dark ground
    for (let root = 0; root < 4; root++) {
      const rootAngle = (root / 4) * Math.PI * 2 + 0.4;
      for (let k = 0; k < 22; k++) {
        const t = k / 21;
        const r = baseTrunkR * (1.22 + t * 1.25);
        const color = t < 0.55 ? TRUNK_RIDGES[k % TRUNK_RIDGES.length] : TRUNK_GROOVES[k % TRUNK_GROOVES.length];
        this.trunkParticles.push({
          hFrac: Math.max(0, 0.09 * (1 - t)),
          r,
          angle: rootAngle + (Math.random() - 0.5) * 0.26,
          isRim: t < 0.45,
          size: 1.7 - t * 0.45,
          alpha: 0.72 - t * 0.42,
          phase: root + k,
          sprite: getPinpointSprite(color, 36, 0.46),
        });
      }
    }
  }

  _buildTopStar() {
    this.starParticles = [];
    const outerR = Math.max(20, Math.min(35, this.treeHeight * 0.058));
    const innerR = outerR * 0.4;
    const points = 5;

    const verts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    // Crisp outer golden-yellow contour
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
          ox: x + (Math.random() - 0.5) * 0.75,
          oy: y + (Math.random() - 0.5) * 0.75,
          size: 2.1 + Math.random() * 1.6,
          twinkleSpeed: 2.0 + Math.random() * 2.8,
          twinklePhase: Math.random() * Math.PI * 2,
          orbitAmp: 0.2 + Math.random() * 0.35,
          sprite: getPinpointSprite(color, 40, 0.52),
        });
      }
    }

    // Inner faceted ridges
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      const steps = i % 2 === 0 ? 10 : 5;
      for (let s = 1; s < steps; s++) {
        const f = s / steps;
        const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
        this.starParticles.push({
          ox: v.x * f + (Math.random() - 0.5) * 0.9,
          oy: v.y * f + (Math.random() - 0.5) * 0.9,
          size: 1.6 + Math.random() * 1.35,
          twinkleSpeed: 1.8 + Math.random() * 2.5,
          twinklePhase: Math.random() * Math.PI * 2,
          orbitAmp: 0.25 + Math.random() * 0.4,
          sprite: getPinpointSprite(color, 40, 0.5),
        });
      }
    }

    // Warm golden inner core dust
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 1.35) * outerR * 0.55;
      const color = STAR_YELLOWS[Math.floor(Math.random() * STAR_YELLOWS.length)];
      this.starParticles.push({
        ox: Math.cos(a) * dist,
        oy: Math.sin(a) * dist,
        size: 1.75 + Math.random() * 2.0,
        twinkleSpeed: 2.2 + Math.random() * 2.8,
        twinklePhase: Math.random() * Math.PI * 2,
        orbitAmp: 0.3 + Math.random() * 0.55,
        sprite: getPinpointSprite(color, 40, 0.5),
      });
    }
  }

  /**
   * Renders Phases 1–3 of the opening animation:
   * - 0.0s..1.1s: a few quiet seed particles appear
   * - 1.1s..2.5s: many particles awaken & gather together at the lower center
   * - 2.5s..5.6s: spiral upward 2 full turns; on turn 2.5 sweep cleanly into the center apex (starY)
   */
  _drawIntroSwirl(ctx, introTime, time) {
    if (introTime >= TIMELINE.STAR_END + 0.15) return;

    const cx = this.centerX;
    const gatherY = this.baseY - this.treeHeight * 0.06;
    const starY = this.starY;
    const focal = 760;

    // Fade the spiral vortex smoothly into the igniting star
    const vortexFadeOut = 1 - smoothstep(TIMELINE.SPIRAL_END - 0.12, TIMELINE.STAR_END, introTime);
    if (vortexFadeOut <= 0.005) return;

    // Subtle pulsing core halo once particles gather
    const gatherIntensity = smoothstep(TIMELINE.SEEDS_END + 0.3, TIMELINE.GATHER_END, introTime);
    if (gatherIntensity > 0) {
      const spiralS = Math.max(0, Math.min(1, (introTime - TIMELINE.GATHER_END) / (TIMELINE.SPIRAL_END - TIMELINE.GATHER_END)));
      // Head position of the ascending 2.5-turn spiral
      const headTheta = spiralS * Math.PI * 5; // 2.5 full revolutions!
      const headRadius =
        spiralS < 0.8
          ? this.baseRadius * (0.48 - spiralS * 0.24)
          : this.baseRadius * 0.288 * (1 - smoothstep(0.8, 1.0, spiralS));
      const headX3d = Math.cos(headTheta) * headRadius;
      const headZ3d = Math.sin(headTheta) * headRadius;
      const headScale = focal / (focal + headZ3d);
      const headX = cx + headX3d * headScale;
      const headY = gatherY + (starY - gatherY) * smoothstep(0, 1, spiralS);

      const orbSize = (46 + 34 * Math.sin(time * 4)) * gatherIntensity * vortexFadeOut;
      ctx.globalAlpha = 0.42 * gatherIntensity * vortexFadeOut;
      ctx.drawImage(this.vortexGlowSprite, headX - orbSize * 0.5, headY - orbSize * 0.5, orbSize, orbSize);
    }

    for (let i = 0; i < this.introParticles.length; i++) {
      const p = this.introParticles[i];
      let x;
      let y;
      let alpha;
      let size = p.size;

      if (introTime < TIMELINE.SEEDS_END) {
        // Phase 1: a few lonely stardust particles float widely scattered across the pure black sky
        if (!p.isSeed) continue;
        const fadeIn = smoothstep(p.gatherDelay, p.gatherDelay + 0.45, introTime);
        x = p.spawnX + Math.sin(time * 0.9 + p.twinklePhase) * p.driftAmpX;
        y = p.spawnY + Math.cos(time * 0.8 + p.twinklePhase) * p.driftAmpY;
        alpha = fadeIn * (0.68 + 0.32 * Math.sin(time * 2.4 + p.twinklePhase));
      } else if (introTime < TIMELINE.GATHER_END) {
        // Phase 2: hundreds of widely dispersed particles awaken across the whole black screen & flow inward
        const localT = smoothstep(
          TIMELINE.SEEDS_END + (p.isSeed ? 0 : p.gatherDelay),
          TIMELINE.GATHER_END,
          introTime
        );
        if (localT <= 0.005) continue;

        const swirlAngle = p.gatherAngle + (1 - localT) * 2.2 + time * 1.45;
        const targetX = cx + Math.cos(swirlAngle) * p.gatherRadius * (1.28 - 0.45 * localT);
        const targetY = gatherY + Math.sin(swirlAngle) * p.gatherRadius * 0.62 * (1.28 - 0.45 * localT);

        // Sweeping wide arc as particles converge from far corners of the screen
        const arcLift = Math.sin(localT * Math.PI) * (32 + p.looseOrbitAmp * 1.4);
        x = p.spawnX + (targetX - p.spawnX) * localT + Math.cos(time * 1.8 + p.twinklePhase) * p.looseOrbitAmp * (1 - localT);
        y = p.spawnY + (targetY - p.spawnY) * localT - arcLift;
        alpha = Math.min(1, localT * 1.9) * (0.65 + 0.35 * Math.sin(time * 2.8 + p.twinklePhase));
      } else {
        // Phase 3: Airy, widely dispersed 3D spiral rising 2 full revolutions (0..4π),
        // then converging smoothly to the center apex on turn 2.5 (4π..5π)!
        const rawS = (introTime - TIMELINE.GATHER_END) / (TIMELINE.SPIRAL_END - TIMELINE.GATHER_END);
        const s = Math.max(0, Math.min(1, rawS * 1.32 - p.trailLag));
        const theta = s * Math.PI * 5 + p.gatherAngle * 0.28; // 5π = 2.5 turns

        let radius;
        if (s < 0.8) {
          const turnT = s / 0.8;
          const rampIn = smoothstep(0, 0.14, turnT);
          radius =
            p.gatherRadius * (1 - rampIn) +
            (this.baseRadius * (0.62 - turnT * 0.24) + p.ribbonSpreadR) * rampIn;
        } else {
          // Turn 2.0 -> 2.5: gracefully pull all dispersed stardust right into the center apex!
          const collapse = 1 - smoothstep(0.8, 1.0, s);
          radius = (this.baseRadius * 0.38 + p.ribbonSpreadR * 0.85) * collapse;
        }

        const x3d = Math.cos(theta) * radius;
        const z3d = Math.sin(theta) * radius;
        const scale = focal / (focal + z3d);

        const rise = smoothstep(0, 1, s);
        const spreadFade = 1 - smoothstep(0.82, 1.0, s);
        const floatX = Math.cos(time * 2.1 + p.twinklePhase) * p.looseOrbitAmp * 0.55 * spreadFade;
        const floatY = Math.sin(time * 1.9 + p.twinklePhase) * p.looseOrbitAmp * 0.55 * spreadFade;

        x = cx + x3d * scale + floatX;
        y = gatherY + (starY - gatherY) * rise + p.ribbonSpreadY * spreadFade + floatY;

        const depthAlpha = z3d < 0 ? 1.0 : 0.42;
        const tailFade = 1 - p.trailLag * 1.45;
        size = p.size * scale * (0.9 + 0.35 * (1 - p.trailLag * 2.2));
        alpha = Math.max(0.16, depthAlpha * tailFade) * vortexFadeOut;
      }

      if (alpha <= 0.01) continue;
      ctx.globalAlpha = Math.min(0.98, alpha);
      ctx.drawImage(p.sprite, x - size * 0.5, y - size * 0.5, size, size);
    }
  }

  /**
   * Renders Phase 5: Expanding golden-yellow ripple radiating outward from the top star.
   */
  _drawStarRipple(ctx, introTime, time) {
    if (introTime < TIMELINE.RIPPLE_START || introTime > TIMELINE.RIPPLE_END) return;

    const p = (introTime - TIMELINE.RIPPLE_START) / (TIMELINE.RIPPLE_END - TIMELINE.RIPPLE_START);
    const ease = 1 - Math.pow(1 - p, 2.2);
    const maxRadius = Math.hypot(this.width, this.height) * 0.92;
    const radius = 14 + ease * maxRadius;
    const fade = Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.9) * Math.pow(1 - p, 0.75);

    const sx = this.centerX;
    const sy = this.starY;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Luminous yellow expanding shockwave ring (soft wide halo + sharp inner golden wave)
    const outerBand = Math.max(24, 95 * (1 - p * 0.45));
    const innerR = Math.max(0, radius - outerBand * 0.65);
    const outerR = radius + outerBand * 0.35;
    const ringGrad = ctx.createRadialGradient(sx, sy, innerR, sx, sy, outerR);
    ringGrad.addColorStop(0, 'rgba(253, 224, 71, 0)');
    ringGrad.addColorStop(0.55, `rgba(250, 204, 21, ${0.28 * fade})`);
    ringGrad.addColorStop(0.76, `rgba(254, 240, 138, ${0.72 * fade})`);
    ringGrad.addColorStop(0.88, `rgba(253, 224, 71, ${0.32 * fade})`);
    ringGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');

    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright yellow filament circle
    ctx.strokeStyle = `rgba(254, 249, 195, ${0.85 * fade})`;
    ctx.lineWidth = Math.max(1.0, 2.6 * (1 - p * 0.6));
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary delicate inner echo ripple
    if (p > 0.08) {
      const echoR = Math.max(8, radius * 0.78);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.36 * fade})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, echoR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Golden ripple stardust particles riding the expanding wave crest
    for (let i = 0; i < this.rippleSparks.length; i++) {
      const sp = this.rippleSparks[i];
      const r = radius * sp.speedMul + sp.radialJitter;
      const px = sx + Math.cos(sp.angle) * r;
      const py = sy + Math.sin(sp.angle) * r;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 6 + sp.phase);
      const sz = sp.size * (1.15 - p * 0.35);

      ctx.globalAlpha = 0.92 * fade * twinkle;
      ctx.drawImage(sp.sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
    }

    ctx.restore();
  }

  /**
   * Computes the exact vertical scan height (1.02 = top apex -> -0.02 = below bottom boughs)
   * of the descending 3D particle light-ring (粒子光圈).
   */
  _getScanRingY(introTime) {
    const p = Math.max(0, Math.min(1, (introTime - TIMELINE.TREE_START) / (TIMELINE.TREE_END - TIMELINE.TREE_START)));
    // Smooth graceful descent so the ring slows slightly over the wide lower tiers
    const ease = p < 0.15 ? p * 0.9 : 0.135 + (p - 0.15) * (0.865 / 0.85);
    return 1.02 - ease * 1.06;
  }

  /**
   * Renders the glowing 3D horizontal particle light-ring (粒子光圈) sweeping from top to bottom
   * as the Christmas tree crystallizes directly behind it.
   */
  _drawDescendingLightRing(ctx, introTime, time) {
    if (introTime < TIMELINE.TREE_START || introTime > TIMELINE.TREE_END + 0.28) return;

    const p = Math.max(0, Math.min(1, (introTime - TIMELINE.TREE_START) / (TIMELINE.TREE_END - TIMELINE.TREE_START)));
    const fadeIn = smoothstep(TIMELINE.TREE_START, TIMELINE.TREE_START + 0.18, introTime);
    const fadeOut = 1 - smoothstep(TIMELINE.TREE_END - 0.12, TIMELINE.TREE_END + 0.26, introTime);
    const intensity = fadeIn * fadeOut;
    if (intensity <= 0.01) return;

    const scanYNorm = this._getScanRingY(introTime);
    const clampedY = Math.max(0, Math.min(1, scanYNorm));
    // Ring expands smoothly to trace the outer conical silhouette of the Christmas tree as it descends
    const ringRadius = Math.max(16, Math.pow(1 - clampedY * 0.88, 0.92) * this.baseRadius * 1.08);
    const ringScreenY = this.baseY - clampedY * this.treeHeight;
    const cx = this.centerX;
    const focal = 760;
    const tiltY = 0.22; // subtle 3D perspective ellipse flatness so it clearly reads as a 3D ring wrapping the tree

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Subtle soft atmospheric ring halo + delicate inner shimmer behind the 260 orbiting ring particles
    ctx.strokeStyle = `rgba(233, 213, 255, ${0.24 * intensity})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx, ringScreenY, ringRadius, ringRadius * tiltY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(254, 243, 199, ${0.52 * intensity})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(cx, ringScreenY, ringRadius, ringRadius * tiltY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 190 orbiting stardust ring particles + rising sparkles trailing behind the descending ring
    for (let i = 0; i < this.scanRingParticles.length; i++) {
      const rp = this.scanRingParticles[i];
      const theta = rp.baseAngle + time * rp.orbitSpeed;
      const r = ringRadius * rp.radiusJitter;
      const x3d = Math.cos(theta) * r;
      const z3d = Math.sin(theta) * r;
      const scale = focal / (focal + z3d);

      const px = cx + x3d * scale;
      const py = ringScreenY + z3d * tiltY * scale - rp.yLag * this.treeHeight;
      const frontBoost = z3d < 0 ? 1.0 : 0.45;
      const twinkle = 0.7 + 0.3 * Math.sin(time * 6.5 + rp.twinklePhase);
      const sz = rp.size * scale * (0.9 + 0.25 * (1 - p * 0.3));

      ctx.globalAlpha = (rp.isTrailingSpark ? 0.68 : 0.96) * frontBoost * twinkle * intensity;
      ctx.drawImage(rp.sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
    }

    ctx.restore();
  }

  /**
   * Computes the top-down cascade reveal (0..1) directly synchronized with the descending particle light-ring!
   */
  _topDownReveal(introTime, yNorm, extraLag = 0) {
    if (introTime < TIMELINE.TREE_START) return 0;
    const ringY = this._getScanRingY(introTime - extraLag);
    // Particles materialize immediately right behind (above) the descending light-ring!
    return smoothstep(ringY - 0.04, ringY + 0.075, yNorm);
  }

  draw(ctx, time, introTime, pointer) {
    const cx = this.centerX;
    const baseY = this.baseY;
    const treeH = this.treeHeight;
    const focal = 760;
    const rotY = time * 0.26 + (pointer.active ? (pointer.nx - 0.5) * 0.26 : 0);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Phases 1–3: Seed particles -> gather -> ascending 2.5-turn spiral into apex
    this._drawIntroSwirl(ctx, introTime, time);

    const overallTreeFade = smoothstep(TIMELINE.TREE_START, TIMELINE.TREE_END, introTime);

    // Very restrained ambient aura so crisp particles never look washed out or foggy on phones
    if (overallTreeFade > 0.01) {
      const auraW = this.baseRadius * 2.3;
      const auraH = treeH * 1.02;
      ctx.globalAlpha = 0.12 * overallTreeFade;
      ctx.drawImage(
        this.treeAuraSprite,
        cx - auraW * 0.5,
        baseY - treeH * 0.52 - auraH * 0.5,
        auraW,
        auraH
      );

      const crownSize = treeH * 0.28;
      const crownFade = smoothstep(TIMELINE.TREE_START, TIMELINE.TREE_START + 0.9, introTime);
      ctx.globalAlpha = 0.14 * crownFade;
      ctx.drawImage(
        this.crownAuraSprite,
        cx - crownSize * 0.5,
        baseY - treeH * 0.86 - crownSize * 0.5,
        crownSize,
        crownSize
      );
    }

    // 1. Realistic furrowed copper-brown trunk with BOLD silhouette edges, growing strictly BOTTOM-TO-TOP!
    if (introTime >= TIMELINE.TRUNK_START) {
      const trunkProgress = Math.max(
        0,
        Math.min(1, (introTime - TIMELINE.TRUNK_START) / (TIMELINE.TRUNK_END - TIMELINE.TRUNK_START))
      );
      // Growth wave sweeps strictly UPWARD from hFrac = 0.0 (ground roots) -> 1.0 (beneath lowest boughs)!
      const trunkGrowthTop = trunkProgress * 1.16;

      // Subtle rising golden-copper growth shimmer band while the trunk is growing upward
      if (trunkProgress > 0.02 && trunkProgress < 0.98) {
        const frontY = baseY + this.trunkHeight * (0.88 - Math.min(1, trunkProgress) * 1.22);
        const rimW = Math.max(18, this.baseRadius * 0.19) * (1.2 - trunkProgress * 0.35);
        ctx.strokeStyle = `rgba(253, 211, 138, ${0.65 * Math.sin(trunkProgress * Math.PI)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, frontY, rimW, rimW * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw reinforced crisp outer silhouette contour lines along the left & right trunk edges
      const trunkDoneEase = smoothstep(TIMELINE.TRUNK_START, TIMELINE.TRUNK_END, introTime);
      const visibleMaxH = Math.min(1, trunkProgress * 1.08);
      if (visibleMaxH > 0.04) {
        const baseTrunkR = Math.max(11, this.baseRadius * 0.082);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          const steps = 14;
          for (let s = 0; s <= steps; s++) {
            const hf = (s / steps) * visibleMaxH;
            const rootButtress = 1 + 0.68 * Math.pow(1 - hf, 2.4);
            const taper = 1.0 - hf * 0.26;
            const edgeX = cx + side * baseTrunkR * taper * rootButtress * 1.03;
            const edgeY = baseY + this.trunkHeight * (0.88 - hf * 1.22);
            if (s === 0) ctx.moveTo(edgeX, edgeY);
            else ctx.lineTo(edgeX, edgeY);
          }
          ctx.strokeStyle = `rgba(228, 160, 102, ${0.58 * (0.5 + 0.5 * trunkDoneEase)})`;
          ctx.lineWidth = 1.85;
          ctx.stroke();
        }
      }

      for (let i = 0; i < this.trunkParticles.length; i++) {
        const tp = this.trunkParticles[i];
        // Bottom-to-top reveal: particles near hFrac = 0 appear first, rising smoothly up to hFrac = 1!
        const ease = smoothstep(tp.hFrac - 0.14, tp.hFrac + 0.08, trunkGrowthTop);
        if (ease <= 0.01) continue;

        const theta = tp.angle + rotY;
        const x3d = Math.cos(theta) * tp.r * (0.72 + 0.28 * ease);
        const z3d = Math.sin(theta) * tp.r * (0.72 + 0.28 * ease);
        const scale = focal / (focal + z3d);

        // Rising settle upward from the earth as the trunk grows bottom-to-top
        const riseSettle = (1 - ease) * 14;
        const sx = cx + x3d * scale;
        const sy = baseY + this.trunkHeight * (0.88 - tp.hFrac * 1.22) + riseSettle;

        // Emphasize left & right outer silhouette edges (|cos(theta)| -> 1) so the trunk reads boldly & solidly!
        const edgeBoost = 0.55 + 0.65 * Math.pow(Math.abs(Math.cos(theta)), 1.5);
        const depth = 0.52 + 0.48 * ((z3d + 18) / 36);
        const drawSize = tp.size * scale * (tp.isRim ? 1.15 : 1.0);

        ctx.globalAlpha = Math.min(0.98, tp.alpha * depth * edgeBoost * ease);
        ctx.drawImage(tp.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }
    }

    // 2. Layered 8-tier realistic purple pine boughs + dense central trunk spine (woven by descending light-ring!)
    if (introTime >= TIMELINE.TREE_START) {
      // 2a. Dense central woody/purple trunk column running vertically through the middle of the tree
      for (let i = 0; i < this.innerSpineParticles.length; i++) {
        const sp = this.innerSpineParticles[i];
        const ease = this._topDownReveal(introTime, sp.yNorm, 0);
        if (ease <= 0.01) continue;

        const theta = sp.angle + rotY;
        const x3d = Math.cos(theta) * sp.r;
        const z3d = Math.sin(theta) * sp.r;
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale;
        const sy = baseY - sp.yNorm * treeH;
        const depth = 0.5 + 0.5 * ((z3d + 16) / 32);
        const twinkle = 0.78 + 0.22 * Math.sin(time * sp.twinkleSpeed + sp.twinklePhase);
        const drawSize = sp.size * scale;

        ctx.globalAlpha = Math.min(0.95, sp.alpha * depth * twinkle * ease);
        ctx.drawImage(sp.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }

      // 2b. 8 sculpted purple spruce tiers
      for (let i = 0; i < this.boughParticles.length; i++) {
        const p = this.boughParticles[i];
        const ease = this._topDownReveal(introTime, p.yNorm, 0);
        if (ease <= 0.01) continue;

        const theta = p.angle + rotY + (1 - ease) * 0.7;
        const rad = p.r * (0.28 + 0.72 * ease);
        const x3d = Math.cos(theta) * rad;
        const z3d = Math.sin(theta) * rad;
        const scale = focal / (focal + z3d);

        const gentleSway = Math.sin(time * 1.1 + p.twinklePhase) * 0.8;
        // Slight waterfall settle downward from above as each layer crystallizes
        const dropSettle = -(1 - ease) * 18;
        const sx = cx + x3d * scale;
        const sy = baseY - p.yNorm * treeH + dropSettle + gentleSway;

        const depthFactor = 0.45 + 0.55 * ((z3d + this.baseRadius) / (2 * this.baseRadius + 1));
        const twinkle = 0.72 + 0.28 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
        const drawSize = p.size * scale;

        ctx.globalAlpha = Math.min(0.98, p.alpha * depthFactor * twinkle * ease);
        ctx.drawImage(p.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }

      // 3. Scalloped draped golden-pearl garlands
      for (let i = 0; i < this.garlandParticles.length; i++) {
        const g = this.garlandParticles[i];
        const ease = this._topDownReveal(introTime, g.yNorm, 0.14);
        if (ease <= 0.01) continue;

        const theta = g.angle + rotY;
        const x3d = Math.cos(theta) * g.r * (0.5 + 0.5 * ease);
        const z3d = Math.sin(theta) * g.r * (0.5 + 0.5 * ease);
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale;
        const sy = baseY - g.yNorm * treeH;
        const front = z3d < 0 ? 0.94 : 0.3;
        const twinkle = 0.72 + 0.28 * Math.sin(time * 2.8 + g.twinklePhase);
        const drawSize = g.size * scale;

        ctx.globalAlpha = 0.78 * front * twinkle * ease;
        ctx.drawImage(g.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }

      // 4. Abundant hanging ornaments (baubles, icicles, mini gift boxes, hanging stars)
      for (let i = 0; i < this.ornamentParticles.length; i++) {
        const o = this.ornamentParticles[i];
        const ease = this._topDownReveal(introTime, o.yNorm, 0.18);
        if (ease <= 0.01) continue;

        const theta = o.angle + rotY;
        const x3d = Math.cos(theta) * o.r;
        const z3d = Math.sin(theta) * o.r;
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale + o.dx * scale * ease;
        const sy = baseY - o.yNorm * treeH + o.dy * scale * ease;
        const depth = z3d < 0 ? 0.96 : 0.36;
        const twinkle = 0.76 + 0.24 * Math.sin(time * 2.0 + o.phase);
        const drawSize = o.size * scale;

        ctx.globalAlpha = 0.84 * depth * twinkle * ease;
        ctx.drawImage(o.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
      }

      // 5. Twinkling fairy bulbs with subtle cross flares
      for (let i = 0; i < this.bulbParticles.length; i++) {
        const b = this.bulbParticles[i];
        const ease = this._topDownReveal(introTime, b.yNorm, 0.12);
        if (ease <= 0.01) continue;

        const theta = b.angle + rotY;
        const x3d = Math.cos(theta) * b.r;
        const z3d = Math.sin(theta) * b.r;
        const scale = focal / (focal + z3d);

        const sx = cx + x3d * scale;
        const sy = baseY - b.yNorm * treeH;
        const depth = z3d < 0 ? 1.0 : 0.4;
        const twinkle = 0.58 + 0.42 * Math.sin(time * b.twinkleSpeed + b.twinklePhase);
        const drawSize = b.size * scale * (0.86 + 0.24 * twinkle);

        ctx.globalAlpha = 0.94 * depth * twinkle * ease;
        ctx.drawImage(b.sprite, sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);

        if (z3d < 0 && twinkle > 0.73) {
          const arm = drawSize * 0.78;
          ctx.strokeStyle = `rgba(255, 251, 235, ${0.44 * twinkle * ease})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }
    }

    // 6. Top golden-yellow 5-pointed particle star (ignites first at apex right after 2.5th spiral!)
    const starEase = smoothstep(TIMELINE.STAR_START, TIMELINE.STAR_END, introTime);
    if (starEase > 0.005) {
      const starX = cx;
      const starY = this.starY;
      // Extra radiant flare right as the star emits its golden ripple!
      const rippleFlare =
        introTime >= TIMELINE.RIPPLE_START && introTime <= TIMELINE.RIPPLE_START + 0.7
          ? Math.sin(((introTime - TIMELINE.RIPPLE_START) / 0.7) * Math.PI) * 0.85
          : 0;
      const pulse = 0.94 + 0.08 * Math.sin(time * 2.2) + rippleFlare * 0.45;

      const haloSize = Math.max(58, treeH * 0.125) * pulse * starEase;
      ctx.globalAlpha = Math.min(0.85, (0.28 + rippleFlare * 0.45) * starEase);
      ctx.drawImage(
        this.starGlowSprite,
        starX - haloSize * 0.5,
        starY - haloSize * 0.5,
        haloSize,
        haloSize
      );

      for (let i = 0; i < this.starParticles.length; i++) {
        const sp = this.starParticles[i];
        const twinkle = 0.74 + 0.26 * Math.sin(time * sp.twinkleSpeed + sp.twinklePhase);
        const px = starX + sp.ox * starEase + Math.cos(time * 1.8 + sp.twinklePhase) * sp.orbitAmp;
        const py = starY + sp.oy * starEase + Math.sin(time * 2.0 + sp.twinklePhase) * sp.orbitAmp;
        const drawSize = sp.size * (0.9 + 0.2 * twinkle + rippleFlare * 0.25) * starEase;

        ctx.globalAlpha = 0.97 * twinkle * starEase;
        ctx.drawImage(sp.sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
      }
    }

    // Descending 3D luminous particle light-ring (粒子光圈) weaving the tree top-to-bottom!
    this._drawDescendingLightRing(ctx, introTime, time);

    // Phase 5: Expanding golden-yellow ripple from the star!
    this._drawStarRipple(ctx, introTime, time);

    ctx.restore();
  }
}
