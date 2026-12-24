/**
 * Rock-solid native DOM HTML5 Audio background music controller.
 * Plays ./audio/bgm.mp3 (Merry Christmas, Mr. Lawrence trimmed from 3:18)
 * with immediate audible start, gentle volume ramp, WeChat autoplay hook,
 * and deduplicated tap/click gesture unlock across Chrome, Safari, iOS & Android.
 */

const TARGET_VOLUME = 0.9;

export class BackgroundMusic {
  constructor({ audioElement, onStateChange }) {
    this.audio = audioElement;
    this.onStateChange = onStateChange || (() => {});
    this.isPlaying = false;
    this.isStarting = false;
    this.isMutedByUser = false;
    this.hasError = false;
    this.fadeTimer = null;

    this.audio.loop = true;
    this.audio.volume = TARGET_VOLUME;

    this.audio.addEventListener('playing', () => {
      this.isPlaying = true;
      this.isStarting = false;
      this.hasError = false;
      this._emitState();
    });

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.isStarting = false;
      this._clearFade();
      this._emitState();
    });

    this.audio.addEventListener('error', () => {
      this.hasError = true;
      this.isPlaying = false;
      this.isStarting = false;
      this._clearFade();
      this._emitState();
    });

    // Support WeChat built-in browser automatic audio playback when friends open the link in WeChat
    document.addEventListener(
      'WeixinJSBridgeReady',
      () => {
        if (!this.isMutedByUser && !this.isPlaying) {
          this._playNow(false);
        }
      },
      false
    );

    // Try immediate autoplay where browser permits; if blocked, wait smoothly for first user gesture
    this._playNow(false);
  }

  _clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  _rampVolume() {
    this._clearFade();
    let vol = 0.35; // Immediately audible right away, then smoothly swells to full volume
    try {
      this.audio.volume = vol;
    } catch {
      // iOS Safari treats audio.volume as read-only (always 1.0)
      return;
    }

    this.fadeTimer = setInterval(() => {
      if (this.audio.paused) {
        this._clearFade();
        return;
      }
      vol = Math.min(TARGET_VOLUME, vol + 0.08);
      try {
        this.audio.volume = vol;
      } catch {
        this._clearFade();
        return;
      }
      if (vol >= TARGET_VOLUME) {
        this._clearFade();
      }
    }, 55);
  }

  _playNow(restartFromZero) {
    if (this.hasError) return;
    if (!restartFromZero && !this.audio.paused) return;

    if (restartFromZero && this.audio.readyState >= 1) {
      try {
        this.audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is ready
      }
    }

    this.audio.muted = false;
    this._rampVolume();

    const p = this.audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.isPlaying = true;
        this._emitState();
      }).catch(() => {
        this.isPlaying = false;
        this._clearFade();
        this._emitState();
      });
    }
  }

  unlockOnFirstGesture() {
    if (!this.audio.paused || this.isMutedByUser || this.hasError) return;
    this._playNow(false);
  }

  restartIfActive() {
    if (this.isMutedByUser || this.hasError) return;
    this.isStarting = false;
    this._playNow(true);
  }

  pause() {
    this.isMutedByUser = true;
    this.isStarting = false;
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
      this.isStarting = false;
      this._playNow(false);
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
