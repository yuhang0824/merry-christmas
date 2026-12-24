import { SkyAndMountains } from './sky.js';
import { ParticleAurora } from './aurora.js';
import { ParticleChristmasTree } from './tree.js';
import { ParticleGreeting } from './text.js';

const canvas = document.getElementById('scene-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

const btnReplay = document.getElementById('btn-replay');
const btnToggle = document.getElementById('btn-toggle');
const iconPause = document.getElementById('icon-pause');
const iconPlay = document.getElementById('icon-play');

const sky = new SkyAndMountains();
const aurora = new ParticleAurora();
const tree = new ParticleChristmasTree();
const greeting = new ParticleGreeting();

const pointer = {
  x: 0,
  y: 0,
  nx: 0.5,
  ny: 0.5,
  active: false,
};

let width = 0;
let height = 0;
let dpr = 1;
let isPaused = false;
let elapsedTime = 0;
let lastTimestamp = 0;

function handleResize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  sky.resize(width, height);
  aurora.resize(width, height);
  tree.resize(width, height);
  greeting.resize(width, height);
}

function renderFrame(dt) {
  if (!isPaused) {
    elapsedTime += dt;
    sky.update(dt);
    aurora.update(dt);
    tree.update(dt);
    greeting.update(dt, pointer);
  }

  sky.drawSky(ctx, elapsedTime);
  aurora.draw(ctx, elapsedTime);
  sky.drawMountains(ctx);
  tree.draw(ctx, elapsedTime, pointer);
  greeting.draw(ctx, elapsedTime);
}

function loop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  renderFrame(dt);
  requestAnimationFrame(loop);
}

function setPaused(nextPaused) {
  isPaused = nextPaused;
  btnToggle.setAttribute('aria-pressed', String(isPaused));
  btnToggle.setAttribute('aria-label', isPaused ? 'Play animation' : 'Pause animation');
  iconPause.classList.toggle('hidden', isPaused);
  iconPlay.classList.toggle('hidden', !isPaused);
}

btnToggle.addEventListener('click', () => {
  setPaused(!isPaused);
});

btnReplay.addEventListener('click', () => {
  tree.resetIntro();
  greeting.resetIntro();
  if (isPaused) {
    setPaused(false);
  }
});

window.addEventListener('resize', handleResize);

window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.nx = width ? e.clientX / width : 0.5;
  pointer.ny = height ? e.clientY / height : 0.5;
  pointer.active = true;
});

window.addEventListener('pointerleave', () => {
  pointer.active = false;
});

// Initialize layout immediately
handleResize();

// Re-sample particle text once web fonts finish loading so typography is ultra-crisp
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    greeting.resize(width, height);
  });
}

// Respect reduced motion preference: jump straight to assembled scene and pause gently
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
if (reducedMotion && reducedMotion.matches) {
  for (let i = 0; i < 90; i++) {
    renderFrame(0.05);
  }
  setPaused(true);
}

requestAnimationFrame(loop);
