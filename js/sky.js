import { getPinpointSprite } from './sprites.js';

const STAR_COLORS = ['#ffffff', '#f3e8ff', '#e9d5ff', '#dbeafe', '#fef9c3'];

/**
 * Deep starry sky with subtle purple gradient + dramatic alpine mountain silhouettes
 * framing the center Christmas tree and creating a velvety dark backdrop for foreground particles.
 */
export class SkyAndMountains {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.stars = [];
    this.shootingStar = null;
    this.nextShootDelay = 5.5;
    this.mountainLayers = [];
    this.ambientDust = [];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this._buildStars();
    this._buildMountains();
    this._buildForegroundDust();
  }

  _buildStars() {
    const area = this.width * this.height;
    const count = Math.max(95, Math.min(200, Math.floor(area / 7600)));
    this.stars = [];

    for (let i = 0; i < count; i++) {
      // Stars mostly populate the upper sky above the mountain silhouettes
      const yNorm = Math.pow(Math.random(), 1.1) * 0.44;
      const color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
      const isBright = Math.random() < 0.1;

      this.stars.push({
        x: Math.random() * this.width,
        y: yNorm * this.height,
        size: isBright ? 4.8 + Math.random() * 2.6 : 1.8 + Math.random() * 2.4,
        baseAlpha: isBright ? 0.68 + Math.random() * 0.25 : 0.22 + Math.random() * 0.48,
        twinkleSpeed: 0.7 + Math.random() * 2.0,
        twinklePhase: Math.random() * Math.PI * 2,
        sparkle: isBright,
        sprite: getPinpointSprite(color, 20, 0.26),
      });
    }
  }

  _buildForegroundDust() {
    // Tiny subtle night-air sparkle specks scattered across the dark lower mountain area
    const count = Math.max(45, Math.min(95, Math.floor(this.width / 16)));
    this.ambientDust = [];
    const sprite = getPinpointSprite('#e9d5ff', 16, 0.28);

    for (let i = 0; i < count; i++) {
      this.ambientDust.push({
        x: Math.random() * this.width,
        y: (0.42 + Math.random() * 0.56) * this.height,
        vx: -(4 + Math.random() * 6),
        vy: 3 + Math.random() * 8,
        size: 1.6 + Math.random() * 2.4,
        alpha: 0.12 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        sprite,
      });
    }
  }

  _buildMountains() {
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w && w < 768;

    // Reference-inspired high alpine mountain ridges dipping into a central valley behind the tree
    const yShift = isPortrait ? 0.12 : 0;

    const configs = [
      {
        // Far misty indigo-purple mountain ridge (visible behind the main silhouette peaks)
        baseY: h * (0.46 + yShift),
        amplitude: h * (isPortrait ? 0.11 : 0.16),
        colorTop: '#100c1e',
        colorBottom: '#05040c',
        rimColor: 'rgba(139, 92, 246, 0.12)',
        points: [
          [0.0, 0.54],
          [0.08, 0.82],
          [0.17, 0.64],
          [0.24, 0.94],
          [0.33, 0.62],
          [0.42, 0.34],
          [0.5, 0.22],
          [0.58, 0.38],
          [0.67, 0.72],
          [0.75, 0.9],
          [0.84, 0.74],
          [0.92, 0.88],
          [1.0, 0.66],
        ],
      },
      {
        // Primary dark alpine silhouette (bold, crisp peaks left & right, deep V-valley at center)
        baseY: h * (0.50 + yShift),
        amplitude: h * (isPortrait ? 0.13 : 0.21),
        colorTop: '#06050e',
        colorBottom: '#020205',
        rimColor: 'rgba(110, 231, 183, 0.08)',
        points: [
          [0.0, 0.62],
          [0.06, 0.74],
          [0.14, 0.88],
          [0.21, 1.0],
          [0.27, 0.78],
          [0.32, 0.86],
          [0.39, 0.56],
          [0.45, 0.36],
          [0.5, 0.3],
          [0.56, 0.42],
          [0.64, 0.68],
          [0.72, 0.85],
          [0.78, 0.76],
          [0.86, 0.96],
          [0.94, 0.78],
          [1.0, 0.7],
        ],
      },
    ];

    this.mountainLayers = configs.map((cfg, layerIdx) => {
      const vertices = [];
      const raw = cfg.points;
      for (let i = 0; i < raw.length - 1; i++) {
        const [x0, y0] = raw[i];
        const [x1, y1] = raw[i + 1];
        const segs = 6;
        for (let s = 0; s < segs; s++) {
          const t = s / segs;
          const xn = x0 + (x1 - x0) * t;
          const lin = y0 + (y1 - y0) * t;
          // Crisp angular alpine crags
          const crag =
            Math.sin(xn * 54 + layerIdx * 2.1) * 0.032 +
            Math.cos(xn * 117 + layerIdx) * 0.016;
          vertices.push({
            x: xn * w,
            y: cfg.baseY - Math.max(0.05, lin + crag) * cfg.amplitude,
          });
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
        x: this.width * (0.28 + Math.random() * 0.56),
        y: this.height * (0.04 + Math.random() * 0.16),
        vx: -(230 + Math.random() * 130),
        vy: 60 + Math.random() * 45,
        life: 0,
        maxLife: 0.68 + Math.random() * 0.3,
      };
      this.nextShootDelay = 8 + Math.random() * 10;
    }

    if (this.shootingStar) {
      this.shootingStar.x += this.shootingStar.vx * dt;
      this.shootingStar.y += this.shootingStar.vy * dt;
      this.shootingStar.life += dt;
      if (this.shootingStar.life >= this.shootingStar.maxLife) {
        this.shootingStar = null;
      }
    }

    for (let i = 0; i < this.ambientDust.length; i++) {
      const d = this.ambientDust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < -8) d.x = this.width + 8;
      if (d.y > this.height + 8) {
        d.y = this.height * 0.4;
        d.x = Math.random() * this.width;
      }
    }
  }

  drawSky(ctx, time) {
    const w = this.width;
    const h = this.height;

    // Deep starry night sky with a subtle purple gradient toward the mountain horizon
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    skyGrad.addColorStop(0.0, '#04030a');
    skyGrad.addColorStop(0.38, '#0b0719');
    skyGrad.addColorStop(0.76, '#170e2e');
    skyGrad.addColorStop(1.0, '#1e1238');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle soft purple glow crowning the upper-mid horizon behind the tree
    const purpleMist = ctx.createRadialGradient(
      w * 0.5,
      h * 0.34,
      h * 0.02,
      w * 0.5,
      h * 0.34,
      Math.max(w, h) * 0.48
    );
    purpleMist.addColorStop(0, 'rgba(139, 92, 246, 0.14)');
    purpleMist.addColorStop(0.5, 'rgba(88, 28, 135, 0.06)');
    purpleMist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = purpleMist;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
      const alpha = s.baseAlpha * twinkle;

      ctx.globalAlpha = alpha;
      ctx.drawImage(s.sprite, s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);

      if (s.sparkle && twinkle > 0.78) {
        const arm = s.size * 0.75 * twinkle;
        ctx.strokeStyle = `rgba(243, 232, 255, ${alpha * 0.5})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y);
        ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm);
        ctx.lineTo(s.x, s.y + arm);
        ctx.stroke();
      }
    }

    if (this.shootingStar) {
      const st = this.shootingStar;
      const p = st.life / st.maxLife;
      const alpha = Math.sin(p * Math.PI) * 0.7;
      const tailLen = 52;
      const speed = Math.hypot(st.vx, st.vy);
      const dx = (st.vx / speed) * tailLen;
      const dy = (st.vy / speed) * tailLen;

      const grad = ctx.createLinearGradient(st.x, st.y, st.x - dx, st.y - dy);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.4, `rgba(216, 180, 254, ${alpha * 0.45})`);
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - dx, st.y - dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMountains(ctx, time) {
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
      grad.addColorStop(0.45, layer.colorBottom);
      grad.addColorStop(1, '#010104');
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle atmospheric ridge rim catching aurora/starlight
      ctx.strokeStyle = layer.rimColor;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i].x, verts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Subtle floating night-air dust particles across the dark foreground
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.ambientDust.length; i++) {
      const d = this.ambientDust[i];
      const twinkle = 0.5 + 0.5 * Math.sin(time * 1.4 + d.phase);
      ctx.globalAlpha = d.alpha * twinkle;
      ctx.drawImage(d.sprite, d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, d.size);
    }
    ctx.restore();
  }
}
