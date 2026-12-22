import type { ElementType } from '../types';

export type MusicTrackId = 'title_dojo' | 'home_row_meadows' | 'battle_theme';

export type SfxId =
  | 'key_thock'
  | 'key_thock_alt'
  | 'combo_chime'
  | 'combo_milestone'
  | 'typo_thud'
  | 'parry_telegraph'
  | 'parry_clink'
  | 'parry_miss'
  | 'binding_pulse'
  | 'binding_shake'
  | 'capture_fanfare'
  | 'hit_ember'
  | 'hit_tide'
  | 'hit_volt'
  | 'hit_terra'
  | 'hit_gloom'
  | 'hit_neutral'
  | 'status_burn'
  | 'status_soak'
  | 'status_jolt'
  | 'status_guard'
  | 'status_mist'
  | 'flow_ready'
  | 'flow_crit'
  | 'dojo_heal'
  | 'footstep_grass'
  | 'footstep_stone'
  | 'door_open'
  | 'wild_alert'
  | 'ui_click'
  | 'level_up';

const SFX_FILE_MAP: Record<SfxId, string> = {
  key_thock: './assets/audio/sfx/key_thock.ogg',
  key_thock_alt: './assets/audio/sfx/key_thock_alt.ogg',
  combo_chime: './assets/audio/sfx/combo_chime.ogg',
  combo_milestone: './assets/audio/sfx/combo_milestone.ogg',
  typo_thud: './assets/audio/sfx/typo_thud.ogg',
  parry_telegraph: './assets/audio/sfx/parry_telegraph.ogg',
  parry_clink: './assets/audio/sfx/parry_clink.ogg',
  parry_miss: './assets/audio/sfx/parry_miss.ogg',
  binding_pulse: './assets/audio/sfx/binding_pulse.ogg',
  binding_shake: './assets/audio/sfx/binding_shake.ogg',
  capture_fanfare: './assets/audio/sfx/capture_fanfare.ogg',
  hit_ember: './assets/audio/sfx/hit_ember.ogg',
  hit_tide: './assets/audio/sfx/hit_tide.ogg',
  hit_volt: './assets/audio/sfx/hit_volt.ogg',
  hit_terra: './assets/audio/sfx/hit_terra.ogg',
  hit_gloom: './assets/audio/sfx/hit_gloom.ogg',
  hit_neutral: './assets/audio/sfx/hit_neutral.ogg',
  status_burn: './assets/audio/sfx/status_burn.ogg',
  status_soak: './assets/audio/sfx/status_soak.ogg',
  status_jolt: './assets/audio/sfx/status_jolt.ogg',
  status_guard: './assets/audio/sfx/status_guard.ogg',
  status_mist: './assets/audio/sfx/status_mist.ogg',
  flow_ready: './assets/audio/sfx/flow_ready.ogg',
  flow_crit: './assets/audio/sfx/flow_crit.ogg',
  dojo_heal: './assets/audio/sfx/dojo_heal.ogg',
  footstep_grass: './assets/audio/sfx/footstep_grass.ogg',
  footstep_stone: './assets/audio/sfx/footstep_stone.ogg',
  door_open: './assets/audio/sfx/door_open.ogg',
  wild_alert: './assets/audio/sfx/wild_alert.ogg',
  ui_click: './assets/audio/sfx/ui_click.ogg',
  level_up: './assets/audio/sfx/level_up.ogg',
};

const MUSIC_FILE_MAP: Record<MusicTrackId, string> = {
  title_dojo: './assets/audio/music/title_dojo.ogg',
  home_row_meadows: './assets/audio/music/home_row_meadows.ogg',
  battle_theme: './assets/audio/music/battle_theme.ogg',
};

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private currentMusicSource: AudioBufferSourceNode | null = null;
  private currentMusicTrack: MusicTrackId | null = null;
  private currentVoSource: AudioBufferSourceNode | null = null;
  private muted = false;
  private volume = 0.75;
  private unlocked = false;
  private customCryUrls = new Map<string, string>();
  private pendingMusicTrack: MusicTrackId | null = null;

  constructor() {
    this.installUnlockListeners();
  }

  private installUnlockListeners(): void {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          this.unlocked = true;
          if (this.pendingMusicTrack && !this.currentMusicSource) {
            const track = this.pendingMusicTrack;
            this.pendingMusicTrack = null;
            void this.playMusic(track);
          }
        });
      } else {
        this.unlocked = true;
        if (this.pendingMusicTrack && !this.currentMusicSource) {
          const track = this.pendingMusicTrack;
          this.pendingMusicTrack = null;
          void this.playMusic(track);
        }
      }
    };
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('pointerdown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.36;
      this.sfxGain.gain.value = 0.9;
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.value = this.volume;
    }
  }

  registerCustomCry(monsterId: string, url: string): void {
    this.customCryUrls.set(monsterId, url);
    this.buffers.delete(`cry:${monsterId}`);
  }

  async preloadCoreSfx(): Promise<void> {
    const core: SfxId[] = [
      'key_thock',
      'key_thock_alt',
      'combo_chime',
      'typo_thud',
      'parry_clink',
      'binding_pulse',
      'capture_fanfare',
      'hit_ember',
      'hit_tide',
      'hit_volt',
      'hit_terra',
      'hit_gloom',
      'ui_click',
    ];
    await Promise.allSettled(core.map((id) => this.loadBuffer(`sfx:${id}`, SFX_FILE_MAP[id])));
  }

  private async loadBuffer(cacheKey: string, url: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(cacheKey)) return this.buffers.get(cacheKey) ?? null;
    const inflight = this.loading.get(cacheKey);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        this.buffers.set(cacheKey, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(cacheKey);
      }
    })();

    this.loading.set(cacheKey, promise);
    return promise;
  }

  private playBuffer(
    buf: AudioBuffer,
    options?: { rate?: number; gain?: number; loop?: boolean; bus?: 'sfx' | 'music' }
  ): AudioBufferSourceNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.musicGain) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = Boolean(options?.loop);
    if (options?.rate) {
      src.playbackRate.value = Math.max(0.5, Math.min(2.0, options.rate));
    }
    const nodeGain = ctx.createGain();
    nodeGain.gain.value = options?.gain ?? 1.0;
    src.connect(nodeGain);
    nodeGain.connect(options?.bus === 'music' ? this.musicGain : this.sfxGain);
    src.start(0);
    return src;
  }

  async playSfx(id: SfxId, options?: { rate?: number; gain?: number }): Promise<void> {
    if (this.muted) return;
    const url = SFX_FILE_MAP[id];
    if (!url) return;
    const buf = await this.loadBuffer(`sfx:${id}`, url);
    if (buf) {
      this.playBuffer(buf, { rate: options?.rate, gain: options?.gain, bus: 'sfx' });
    }
  }

  playKeyThock(comboCount = 0): void {
    const id: SfxId = comboCount % 2 === 0 ? 'key_thock' : 'key_thock_alt';
    const rate = Math.min(1.42, 0.96 + comboCount * 0.025);
    void this.playSfx(id, { rate, gain: 0.72 });
  }

  playComboChime(comboCount = 1): void {
    const rate = Math.min(1.65, 1.0 + Math.max(0, comboCount - 1) * 0.055);
    const id: SfxId = comboCount >= 5 && comboCount % 5 === 0 ? 'combo_milestone' : 'combo_chime';
    void this.playSfx(id, { rate, gain: 0.85 });
  }

  playTypoThud(): void {
    void this.playSfx('typo_thud', { gain: 0.8 });
  }

  playParryTelegraph(): void {
    void this.playSfx('parry_telegraph', { gain: 0.8 });
  }

  playParryClink(): void {
    void this.playSfx('parry_clink', { gain: 0.95 });
  }

  playParryMiss(): void {
    void this.playSfx('parry_miss', { gain: 0.85 });
  }

  playBindingPulse(step = 0): void {
    void this.playSfx('binding_pulse', { rate: 1.0 + step * 0.12, gain: 0.85 });
  }

  playBindingShake(): void {
    void this.playSfx('binding_shake', { gain: 0.85 });
  }

  playCaptureFanfare(): void {
    void this.playSfx('capture_fanfare', { gain: 1.0 });
  }

  playElementHit(element: ElementType | 'Universal' | 'Neutral'): void {
    const map: Record<string, SfxId> = {
      Ember: 'hit_ember',
      Tide: 'hit_tide',
      Volt: 'hit_volt',
      Terra: 'hit_terra',
      Gloom: 'hit_gloom',
      Universal: 'hit_neutral',
      Neutral: 'hit_neutral',
    };
    void this.playSfx(map[element] ?? 'hit_neutral', { gain: 0.92 });
  }

  playCry(monsterId: string, customCryUrl?: string): void {
    if (this.muted) return;
    const url = customCryUrl ?? this.customCryUrls.get(monsterId) ?? `./assets/audio/cries/${monsterId}.ogg`;
    void this.loadBuffer(`cry:${monsterId}`, url).then((buf) => {
      if (buf) {
        this.playBuffer(buf, { gain: 0.95, bus: 'sfx' });
      }
    });
  }

  async playMusic(track: MusicTrackId): Promise<void> {
    if (this.currentMusicTrack === track && this.currentMusicSource) return;
    this.stopMusic();
    this.currentMusicTrack = track;

    const ctx = this.ensureContext();
    if (!ctx || (!this.unlocked && ctx.state === 'suspended')) {
      this.pendingMusicTrack = track;
      return;
    }

    const url = MUSIC_FILE_MAP[track];
    const buf = await this.loadBuffer(`music:${track}`, url);
    if (!buf || this.currentMusicTrack !== track) return;
    this.currentMusicSource = this.playBuffer(buf, { loop: true, gain: 0.85, bus: 'music' });
  }

  stopMusic(): void {
    if (this.currentMusicSource) {
      try {
        this.currentMusicSource.stop();
        this.currentMusicSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.currentMusicSource = null;
    }
    this.currentMusicTrack = null;
  }

  async playVo(clipId: string): Promise<void> {
    if (this.muted) return;
    this.stopVo();
    const url = `./assets/audio/vo/${clipId}.ogg`;
    const buf = await this.loadBuffer(`vo:${clipId}`, url);
    if (buf) {
      this.currentVoSource = this.playBuffer(buf, { gain: 0.95, bus: 'sfx' });
    }
  }

  stopVo(): void {
    if (this.currentVoSource) {
      try {
        this.currentVoSource.stop();
        this.currentVoSource.disconnect();
      } catch {
        // Ignore
      }
      this.currentVoSource = null;
    }
  }
}

export const soundManager = new SoundManager();
