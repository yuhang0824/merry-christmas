/**
 * Local HTML5 Audio background music controller.
 * Plays the trimmed ./audio/bgm.mp3 (Merry Christmas, Mr. Lawrence from 3:18)
 * with smooth volume fade-in, instant gesture unlock, seamless looping, and replay sync.
 */

const AUDIO_SRC = './audio/bgm.mp3';
const TARGET_VOLUME = 0.85;

export class BackgroundMusic {
  constructor({ onStateChange }) {
    this.onStateChange = onStateChange || (() => {});
    this.isPlaying = false;
    this.isMutedByUser = false;
    this.hasError = false;
    this.fadeTimer = null;

    this.audio = new Audio(AUDIO_SRC);
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.volume = 0;

    this.audio.addEventListener('playing', () => {
      this.isPlaying = true;
      this.hasError = false;
      this._fadeIn();
      this._emitState();
    });

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this._clearFade();
      this._emitState();
    });

    this.audio.addEventListener('error', () => {
      this.hasError = true;
      this.isPlaying = false;
      this._clearFade();
      this._emitState();
    });

    // Attempt immediate autoplay where browser permits; gracefully wait for first tap if blocked
    this._attemptPlay(false);
  }

  _clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  _fadeIn() {
    this._clearFade();
    let vol = 0.02;
    this.audio.volume = vol;
    this.fadeTimer = setInterval(() => {
      if (this.audio.paused) {
        this._clearFade();
        return;
      }
      vol = Math.min(TARGET_VOLUME, vol + 0.045);
      this.audio.volume = vol;
      if (vol >= TARGET_VOLUME) {
        this._clearFade();
      }
    }, 65);
  }

  _attemptPlay(resetToZero) {
    if (this.hasError) return;
    if (resetToZero) {
      try {
        this.audio.currentTime = 0;
      } catch {
        // Ignore if metadata hasn't finished loading yet
      }
    }
    this.audio.volume = 0.02;
    const playPromise = this.audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay blocked until first user interaction
        this.isPlaying = false;
        this._emitState();
      });
    }
  }

  unlockOnFirstGesture() {
    if (this.isPlaying || this.isMutedByUser || this.hasError) return;
    this._attemptPlay(false);
  }

  playFromStart() {
    this.isMutedByUser = false;
    this._attemptPlay(true);
  }

  restartIfActive() {
    if (this.isMutedByUser || !this.isPlaying || this.hasError) return;
    this._attemptPlay(true);
  }

  pause() {
    this.isMutedByUser = true;
    this._clearFade();
    this.audio.pause();
    this.isPlaying = false;
    this._emitState();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.isMutedByUser = false;
      // Resume smoothly if paused mid-track, or start from 0 (3:18) if never started
      const atStart = this.audio.currentTime < 0.2;
      this._attemptPlay(atStart);
    }
  }

  _emitState() {
    this.onStateChange({
      isPlaying: this.isPlaying,
      isMutedByUser: this.isMutedByUser,
      hasError: this.hasError,
    });
  }
}
