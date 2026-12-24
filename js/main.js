import { SkyAndMountains } from './sky.js?v=6';
import { ParticleAurora } from './aurora.js?v=6';
import { ParticleChristmasTree, TIMELINE } from './tree.js?v=6';
import { ParticleGreeting } from './text.js?v=6';
import { BackgroundMusic } from './audio.js?v=6';

const canvas = document.getElementById('scene-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

const audioElement = document.getElementById('bgm-audio');
const btnSound = document.getElementById('btn-sound');
const btnReplay = document.getElementById('btn-replay');
const btnToggle = document.getElementById('btn-toggle');

const sky = new SkyAndMountains();
const aurora = new ParticleAurora();
const tree = new ParticleChristmasTree();
const greeting = new ParticleGreeting();

const bgm = new BackgroundMusic({
  audioElement,
  onStateChange: ({ isPlaying, hasError }) => {
    if (hasError) {
      btnSound.textContent = '音乐';
      btnSound.classList.remove('control-sound-hint');
      btnSound.setAttribute('aria-pressed', 'false');
      return;
    }

    btnSound.setAttribute('aria-pressed', String(isPlaying));
    if (isPlaying) {
      btnSound.textContent = '音乐 ♪';
      btnSound.classList.remove('control-sound-hint');
    } else {
      btnSound.textContent = '音乐';
      btnSound.classList.add('control-sound-hint');
    }
  },
});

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
let introTime = 0;
let lastTimestamp = 0;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function handleResize() {
  width = window.innerWidth;
  height = window.innerHeight;
  // Support full 3x retina resolution on modern phones so every particle is razor-sharp!
  dpr = Math.min(window.devicePixelRatio || 1, 3);

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  sky.resize(width, height);
  aurora.resize(width, height);
  tree.resize(width, height);
  greeting.resize(width, height, (bias) => tree.sampleEmitPoint(bias));
}

function renderFrame(dt) {
  if (!isPaused) {
    elapsedTime += dt;
    introTime += dt;
    sky.update(dt);
    aurora.update(dt);
    greeting.update(dt, introTime, pointer);
  }

  // Pure pitch-black sky during intro; once the yellow star emits its ripple,
  // the purple gradient starry sky radially blooms outward behind the ripple, followed by mountains & aurora!
  const ripple = tree.getRippleState(introTime);
  const skyReveal = smoothstep(TIMELINE.RIPPLE_START, TIMELINE.RIPPLE_END, introTime);
  const mountainReveal = smoothstep(TIMELINE.WORLD_START, TIMELINE.WORLD_START + 1.35, introTime);
  const auroraReveal = smoothstep(TIMELINE.WORLD_START + 0.15, TIMELINE.WORLD_END + 0.4, introTime);

  sky.drawSky(ctx, elapsedTime, skyReveal, ripple, ripple.radius);
  aurora.draw(ctx, elapsedTime, auroraReveal);
  sky.drawMountains(ctx, elapsedTime, mountainReveal);
  tree.draw(ctx, elapsedTime, introTime, pointer);
  greeting.draw(ctx, elapsedTime, introTime);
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
  btnToggle.textContent = isPaused ? '继续动画' : '暂停动画';
}

btnSound.addEventListener('click', (e) => {
  e.stopPropagation();
  bgm.toggle();
});

btnToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  setPaused(!isPaused);
});

btnReplay.addEventListener('click', (e) => {
  e.stopPropagation();
  introTime = 0;
  greeting.resetPointerOffsets();
  if (isPaused) {
    setPaused(false);
  }
  if (!bgm.isMutedByUser) {
    bgm.restartIfActive();
  }
});

// First tap or click anywhere on the canvas unlocks background music immediately
function handleFirstGesture(e) {
  if (bgm.isPlaying || bgm.isMutedByUser || bgm.hasError) return;
  if (e.target && e.target.closest && e.target.closest('.controls')) return;
  bgm.unlockOnFirstGesture();
}

window.addEventListener('click', handleFirstGesture, { passive: true });
window.addEventListener('touchend', handleFirstGesture, { passive: true });
window.addEventListener('keydown', handleFirstGesture, { passive: true });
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

handleResize();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    greeting.resize(width, height, (bias) => tree.sampleEmitPoint(bias));
  });
}

// Optional query param `?t=<seconds>` or reduced-motion lets viewers jump cleanly to any moment
const params = new URLSearchParams(window.location.search);
const jumpSec = parseFloat(params.get('t') || '');
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

if (!Number.isNaN(jumpSec) && jumpSec >= 0) {
  introTime = jumpSec;
  elapsedTime = jumpSec;
  renderFrame(0.016);
} else if (reducedMotion && reducedMotion.matches) {
  introTime = TIMELINE.COMPLETE;
  elapsedTime = TIMELINE.COMPLETE;
  renderFrame(0.016);
  setPaused(true);
}

requestAnimationFrame(loop);
