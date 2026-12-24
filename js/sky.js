import { getGlowSprite } from './sprites.js';

const STAR_COLORS = ['#ffffff', '#f3e8ff', '#e0e7ff', '#fef9c3'];

/**
 * Renders the subtle purple-gradient starry night sky and layered mountain silhouettes.
 */
export class SkyAndMountains {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.stars = [];
    this.shootingStar = null;
    this.nextShootDelay = 4.5;
    this.mountainLayers = [];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._buildStars();
    this._buildMountains();
  }

  _buildStars() {
    // Keep the sky tastefully starry ("一点星星"), not overcrowded
    const area = this.width * this.height;
    const count = Math.max(75, Math.min(165, Math.floor(area / 9500)));
    this.stars = [];

    for (let i = 0; i < count; i++) {
      // Concentrate stars mostly in the upper 76% of the sky
      const yBias = Math.pow(Math.random(), 1.25) * 0.78;
      const color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
      const isBright = Math.random() < 0.14;

      this.stars.push({
        x: Math.random() * this.width,
        y: yBias * this.height,
        radius: isBright ? 1.5 + Math.random() * 1.1 : 0.6 + Math.random() * 1.0,
        baseAlpha: isBright ? 0.65 + Math.random() * 0.3 : 0.25 + Math.random() * 0.5,
        twinkleSpeed: 0.7 + Math.random() * 2.1,
        twinklePhase: Math.random() * Math.PI * 2,
        sparkle: isBright,
        sprite: getGlowSprite(color, 24, 0.3),
      });
    }
  }

  _buildMountains() {
    const w = this.width;
    const h = this.height;

    // 3 layered mountain ranges: distant misty purple-black -> mid dark -> foreground black silhouette
    // Shaped with a gentle alpine valley in the center so the tree rises cleanly from the foreground
    const configs = [
      {
        baseY: h * 0.78,
        amplitude: h * 0.14,
        colorTop: '#130b24',
        colorBottom: '#090514',
        rimColor: 'rgba(139, 92, 246, 0.14)',
        points: [
          [0.0, 0.42],
          [0.07, 0.68],
          [0.14, 0.55],
          [0.21, 0.88],
          [0.29, 0.6],
          [0.37, 0.36],
          [0.45, 0.2],
          [0.52, 0.18],
          [0.6, 0.32],
          [0.68, 0.62],
          [0.75, 0.92],
          [0.83, 0.64],
          [0.91, 0.76],
          [1.0, 0.48],
        ],
      },
      {
        baseY: h * 0.85,
        amplitude: h * 0.135,
        colorTop: '#0b0716',
        colorBottom: '#05030b',
        rimColor: 'rgba(94, 234, 212, 0.06)',
        points: [
          [0.0, 0.66],
          [0.08, 0.86],
          [0.16, 0.52],
          [0.25, 0.74],
          [0.33, 0.42],
          [0.41, 0.24],
          [0.5, 0.12],
          [0.59, 0.25],
          [0.67, 0.45],
          [0.77, 0.72],
          [0.86, 0.88],
          [0.94, 0.6],
          [1.0, 0.72],
        ],
      },
      {
        baseY: h * 0.93,
        amplitude: h * 0.105,
        colorTop: '#05030a',
        colorBottom: '#020105',
        rimColor: 'rgba(168, 85, 247, 0.08)',
        points: [
          [0.0, 0.78],
          [0.09, 0.58],
          [0.18, 0.84],
          [0.28, 0.45],
          [0.37, 0.22],
          [0.46, 0.09],
          [0.54, 0.09],
          [0.63, 0.22],
          [0.72, 0.48],
          [0.82, 0.8],
          [0.91, 0.62],
          [1.0, 0.82],
        ],
      },
    ];

    this.mountainLayers = configs.map((cfg) => {
      const vertices = [];
      const raw = cfg.points;
      for (let i = 0; i < raw.length - 1; i++) {
        const [x0, y0] = raw[i];
        const [x1, y1] = raw[i + 1];
        const segs = 5;
        for (let s = 0; s < segs; s++) {
          const t = s / segs;
          const x = (x0 + (x1 - x0) * t) * w;
          const linearY = y0 + (y1 - y0) * t;
          // Subtle deterministic ridge crag so mountains feel organic and crisp
          const ridge =
            Math.sin((x0 + (x1 - x0) * t) * 47 + cfg.baseY * 0.05) * 0.045 +
            Math.cos((x0 + (x1 - x0) * t) * 93) * 0.025;
          const y = cfg.baseY - Math.max(0, linearY + ridge) * cfg.amplitude;
          vertices.push({ x, y });
        }
      }
      const last = raw[raw.length - 1];
      vertices.push({ x: last[0] * w, y: cfg.baseY - last[1] * cfg.amplitude });
      return { ...cfg, vertices };
    });
  }

  update(dt) {
    this.nextShootDelay -= dt;
    if (!this.shootingStar && this.nextShootDelay <= 0) {
      this.shootingStar = {
        x: this.width * (0.25 + Math.random() * 0.6),
        y: this.height * (0.06 + Math.random() * 0.22),
        vx: -(240 + Math.random() * 140),
        vy: 75 + Math.random() * 55,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
      };
      this.nextShootDelay = 7 + Math.random() * 9;
    }

    if (this.shootingStar) {
      this.shootingStar.x += this.shootingStar.vx * dt;
      this.shootingStar.y += this.shootingStar.vy * dt;
      this.shootingStar.life += dt;
      if (this.shootingStar.life >= this.shootingStar.maxLife) {
        this.shootingStar = null;
      }
    }
  }

  drawSky(ctx, time) {
    const w = this.width;
    const h = this.height;

    // Deep starry night sky with a soft purple gradient toward the horizon
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0.0, '#04020b');
    skyGrad.addColorStop(0.32, '#0a0619');
    skyGrad.addColorStop(0.62, '#160c2d');
    skyGrad.addColorStop(0.84, '#241342');
    skyGrad.addColorStop(1.0, '#120821');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric purple nebula glow in upper-mid sky
    const nebula = ctx.createRadialGradient(
      w * 0.5,
      h * 0.55,
      h * 0.04,
      w * 0.5,
      h * 0.55,
      Math.max(w, h) * 0.58
    );
    nebula.addColorStop(0, 'rgba(139, 92, 246, 0.13)');
    nebula.addColorStop(0.45, 'rgba(88, 28, 135, 0.07)');
    nebula.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
      const alpha = s.baseAlpha * twinkle;
      const drawSize = s.radius * 5.2;

      ctx.globalAlpha = alpha;
      ctx.drawImage(s.sprite, s.x - drawSize * 0.5, s.y - drawSize * 0.5, drawSize, drawSize);

      if (s.sparkle && twinkle > 0.78) {
        const arm = s.radius * 3.1 * twinkle;
        ctx.strokeStyle = `rgba(243, 232, 255, ${alpha * 0.55})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y);
        ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm);
        ctx.lineTo(s.x, s.y + arm);
        ctx.stroke();
      }
    }

    // Occasional delicate shooting star
    if (this.shootingStar) {
      const st = this.shootingStar;
      const p = st.life / st.maxLife;
      const alpha = Math.sin(p * Math.PI) * 0.75;
      const tailLen = 58;
      const speed = Math.hypot(st.vx, st.vy);
      const dx = (st.vx / speed) * tailLen;
      const dy = (st.vy / speed) * tailLen;

      const grad = ctx.createLinearGradient(st.x, st.y, st.x - dx, st.y - dy);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.35, `rgba(216, 180, 254, ${alpha * 0.55})`);
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - dx, st.y - dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMountains(ctx) {
    const w = this.width;
    const h = this.height;

    for (let l = 0; l < this.mountainLayers.length; l++) {
      const layer = this.mountainLayers[l];
      const verts = layer.vertices;
      if (verts.length === 0) continue;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(verts[0].x, verts[0].y);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i].x, verts[i].y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, layer.baseY - layer.amplitude, 0, h);
      grad.addColorStop(0, layer.colorTop);
      grad.addColorStop(1, layer.colorBottom);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle moonlit ridge highlight so mountain layers remain clearly legible against the dark sky
      ctx.strokeStyle = layer.rimColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i].x, verts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Soft purple ambient light cast by the tree onto the snow/valley floor
    const groundGlow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.91,
      4,
      w * 0.5,
      h * 0.91,
      Math.min(w * 0.34, 320)
    );
    groundGlow.addColorStop(0, 'rgba(168, 85, 247, 0.22)');
    groundGlow.addColorStop(0.55, 'rgba(126, 34, 206, 0.08)');
    groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = groundGlow;
    ctx.fillRect(0, 0, w, h);
  }
}
