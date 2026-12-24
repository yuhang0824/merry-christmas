/**
 * Background music controller powered by the official YouTube IFrame Player API.
 * Plays Ryuichi Sakamoto - "Merry Christmas Mr. Lawrence" starting at 3:20 (200s)
 * with smooth volume fade-in, autoplay-block handling, and seamless replay sync.
 */

const YOUTUBE_VIDEO_ID = 'af9B2NH2Wvs';
const START_SECONDS = 200; // 3:20
const TARGET_VOLUME = 82;

export class BackgroundMusic {
  constructor({ mountId, onStateChange }) {
    this.mountId = mountId;
    this.onStateChange = onStateChange || (() => {});
    this.player = null;
    this.isReady = false;
    this.isPlaying = false;
    this.isMutedByUser = false;
    this.hasError = false;
    this.pendingUserPlay = false;
    this.fadeTimer = null;
    this.currentVolume = 0;

    this._loadYouTubeApi();
  }

  _loadYouTubeApi() {
    if (window.YT && window.YT.Player) {
      this._initPlayer();
      return;
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      this._initPlayer();
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        this.hasError = true;
        this._emitState();
      };
      document.head.appendChild(tag);
    }
  }

  _initPlayer() {
    if (this.player) return;

    const origin =
      window.location.protocol === 'http:' || window.location.protocol === 'https:'
        ? window.location.origin
        : undefined;

    this.player = new window.YT.Player(this.mountId, {
      width: '200',
      height: '200',
      videoId: YOUTUBE_VIDEO_ID,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        start: START_SECONDS,
        enablejsapi: 1,
        ...(origin ? { origin } : {}),
      },
      events: {
        onReady: () => this._handleReady(),
        onStateChange: (ev) => this._handlePlayerState(ev),
        onError: () => this._handleError(),
      },
    });
  }

  _handleReady() {
    this.isReady = true;
    this.hasError = false;

    if (this.isMutedByUser) {
      this._emitState();
      return;
    }

    try {
      this.player.setVolume(0);
      this.player.unMute();
      this.player.seekTo(START_SECONDS, true);
      this.player.playVideo();
    } catch {
      // Browser autoplay policy may block until first user gesture
    }

    if (this.pendingUserPlay) {
      this.pendingUserPlay = false;
      this.playFromStart();
    } else {
      this._emitState();
    }
  }

  _handlePlayerState(event) {
    const YTState = window.YT && window.YT.PlayerState;
    if (!YTState) return;

    if (event.data === YTState.PLAYING) {
      this.isPlaying = true;
      this.isMutedByUser = false;
      this._fadeInVolume();
      this._emitState();
    } else if (event.data === YTState.ENDED) {
      // Loop gracefully back to 3:20
      if (!this.isMutedByUser && this.player) {
        this.player.seekTo(START_SECONDS, true);
        this.player.playVideo();
      }
    } else if (event.data === YTState.PAUSED || event.data === YTState.CUED) {
      this.isPlaying = false;
      this._clearFade();
      this._emitState();
    }
  }

  _handleError() {
    this.hasError = true;
    this.isPlaying = false;
    this._clearFade();
    this._emitState();
  }

  _clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  _fadeInVolume() {
    if (!this.player) return;
    this._clearFade();
    this.currentVolume = 6;
    try {
      this.player.unMute();
      this.player.setVolume(this.currentVolume);
    } catch {
      return;
    }

    this.fadeTimer = setInterval(() => {
      if (!this.player || !this.isPlaying) {
        this._clearFade();
        return;
      }
      this.currentVolume = Math.min(TARGET_VOLUME, this.currentVolume + 4);
      try {
        this.player.setVolume(this.currentVolume);
      } catch {
        this._clearFade();
        return;
      }
      if (this.currentVolume >= TARGET_VOLUME) {
        this._clearFade();
      }
    }, 100);
  }

  /**
   * Unlocks & starts playback synchronously inside a user gesture handler.
   */
  unlockOnFirstGesture() {
    if (this.isPlaying || this.isMutedByUser || this.hasError) return;
    this.playFromStart();
  }

  playFromStart() {
    this.isMutedByUser = false;
    if (!this.isReady || !this.player) {
      this.pendingUserPlay = true;
      this._emitState();
      return;
    }

    try {
      this.player.unMute();
      this.player.setVolume(6);
      this.player.seekTo(START_SECONDS, true);
      this.player.playVideo();
    } catch {
      // Ignore transient API errors
    }
  }

  restartIfActive() {
    if (!this.isReady || !this.player || this.isMutedByUser || !this.isPlaying) return;
    try {
      this.player.seekTo(START_SECONDS, true);
      this.player.playVideo();
      this._fadeInVolume();
    } catch {
      // Ignore transient API errors
    }
  }

  pause() {
    this.isMutedByUser = true;
    this.pendingUserPlay = false;
    this._clearFade();
    if (this.isReady && this.player) {
      try {
        this.player.pauseVideo();
      } catch {
        // Ignore transient API errors
      }
    }
    this.isPlaying = false;
    this._emitState();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.playFromStart();
    }
  }

  _emitState() {
    this.onStateChange({
      isReady: this.isReady,
      isPlaying: this.isPlaying,
      isMutedByUser: this.isMutedByUser,
      hasError: this.hasError,
    });
  }
}
