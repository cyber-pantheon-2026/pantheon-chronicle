type TrackKey = 'town' | 'battle';

const TRACK_URLS: Record<TrackKey, string> = {
  town: './assets/audio/bgm_town_cozy.ogg',
  battle: './assets/audio/bgm_battle_epic.ogg',
};

const VOL_KEY = 'cp-chronicle-bgm-vol';
const MUTE_KEY = 'cp-chronicle-bgm-mute';

class BgmController {
  private audio: HTMLAudioElement | null = null;
  private currentTrack: TrackKey | null = null;
  private volume: number;
  private muted: boolean;
  private unlocked = false;

  constructor() {
    const savedVol = Number(localStorage.getItem(VOL_KEY));
    this.volume = Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1 ? savedVol : 0.42;
    this.muted = localStorage.getItem(MUTE_KEY) === '1';
  }

  getVolume(): number {
    return this.volume;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(next: number): void {
    this.volume = Math.max(0, Math.min(1, next));
    localStorage.setItem(VOL_KEY, String(this.volume));
    if (this.audio) this.audio.volume = this.muted ? 0 : this.volume;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    if (this.audio) {
      this.audio.volume = this.muted ? 0 : this.volume;
      if (!next && this.unlocked) {
        this.audio.play().catch(() => {});
      }
    }
  }

  unlock(): void {
    this.unlocked = true;
    if (this.audio && !this.muted && this.audio.paused) {
      this.audio.play().catch(() => {});
    }
  }

  playTrack(track: TrackKey): void {
    if (this.currentTrack === track && this.audio) {
      if (!this.muted && this.unlocked && this.audio.paused) {
        this.audio.play().catch(() => {});
      }
      return;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
    }
    const el = new Audio(TRACK_URLS[track]);
    el.loop = true;
    el.volume = this.muted ? 0 : this.volume;
    this.audio = el;
    this.currentTrack = track;
    if (!this.muted && this.unlocked) {
      el.play().catch(() => {});
    }
  }
}

export const bgm = new BgmController();
