import type { BiomeId, ElementType } from '../types';
import { BIOME_METADATA } from '../data/biomes';

export type MusicTrackId =
  // 5 Stereo Exploration / Trail Themes
  | 'sanctuary_meadows'
  | 'canopy_reach'
  | 'sunken_caverns'
  | 'citadel_foundry'
  | 'inkwell_abyss'
  // Legacy aliases
  | 'title_dojo'
  | 'home_row_meadows'
  | 'battle_theme'
  // 4-Track Roguelike Battle Suite
  | 'battle_early_rhodes_114bpm'
  | 'battle_mid_fmfunk_124bpm'
  | 'battle_alpha_elite_132bpm'
  | 'battle_scribe_boss_138bpm'
  // 3 Cinematic Trainer / Gym Victory Themes
  | 'trainer_eyes_meet'
  | 'victory_trainer_fanfare'
  | 'victory_gym_seal_anthem'
  // 4 v2.0 Stereo Living-World & Finale Themes
  | 'meadow_living_breeze_96bpm'
  | 'rival_pip_duel_122bpm'
  | 'shifting_margins_groove_126bpm'
  | 'first_codex_finale_140bpm'
  // 4 v3.0 Unbound Archipelago Regional Exploration Themes
  | 'coral_script_reef'
  | 'amberglass_dunes'
  | 'verdant_scriptorium'
  | 'prismatic_spire';

export type SfxId =
  // 31 Base SFX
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
  | 'level_up'
  // 25 Roguelite & Synergy SFX
  | 'aether_pip'
  | 'aether_wild'
  | 'synergy_ready'
  | 'synergy_cast'
  | 'poise_crack'
  | 'stagger_break'
  | 'ink_blot_sizzle'
  | 'ink_cleanse'
  | 'trait_flip'
  | 'trait_pick'
  | 'relic_proc'
  | 'relic_buy'
  | 'rebirth_chord'
  | 'campfire_kettle'
  | 'trail_step'
  | 'trail_select'
  | 'act_fanfare'
  | 'lead_swap'
  | 'shield_absorb'
  | 'shield_break'
  | 'sticker_apply'
  | 'worthiness_up'
  | 'mythic_spawn'
  | 'trial_tick'
  | 'trial_clear'
  // 18 Bespoke Attack VFX & Post-Battle Game-Feel SFX
  | 'vfx_ember_slash'
  | 'vfx_ember_blast'
  | 'vfx_tide_splash'
  | 'vfx_tide_wave'
  | 'vfx_volt_zap'
  | 'vfx_volt_thunder'
  | 'vfx_terra_strike'
  | 'vfx_terra_quake'
  | 'vfx_gloom_slash'
  | 'vfx_gloom_void'
  | 'vfx_buff_aura'
  | 'vfx_synergy_beam'
  | 'vfx_parry_deflect'
  | 'vfx_ko_finish'
  | 'ui_stat_tick'
  | 'ui_rank_stamp'
  | 'ui_chart_whoosh'
  | 'ui_xp_ding'
  // 5 Trainer & Gym Seal Cinematic Stingers
  | 'trainer_exclamation'
  | 'vs_shutter_slam'
  | 'prism_throw_pop'
  | 'ko_slowmo_boom'
  | 'seal_stamp_clink'
  // 12 v2.0 Living-World Foley Cues
  | 'grass_rustle_soft'
  | 'water_ripple_step'
  | 'spore_puff_chime'
  | 'foundry_gear_tick'
  | 'ink_smudge_dissolve'
  | 'keycap_stone_glint'
  | 'wind_gust_canopy'
  | 'magma_vent_bubble'
  | 'banner_flutter'
  | 'steam_vent_hiss'
  | 'crystal_chime_cavern'
  | 'abyss_rune_hum';

const SFX_FILE_MAP: Record<SfxId, string> = {
  // Base 31 SFX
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
  // 25 Roguelite & Synergy SFX
  aether_pip: './assets/audio/sfx/aether_pip.ogg',
  aether_wild: './assets/audio/sfx/aether_wild.ogg',
  synergy_ready: './assets/audio/sfx/synergy_ready.ogg',
  synergy_cast: './assets/audio/sfx/synergy_cast.ogg',
  poise_crack: './assets/audio/sfx/poise_crack.ogg',
  stagger_break: './assets/audio/sfx/stagger_break.ogg',
  ink_blot_sizzle: './assets/audio/sfx/ink_blot_sizzle.ogg',
  ink_cleanse: './assets/audio/sfx/ink_cleanse.ogg',
  trait_flip: './assets/audio/sfx/trait_flip.ogg',
  trait_pick: './assets/audio/sfx/trait_pick.ogg',
  relic_proc: './assets/audio/sfx/relic_proc.ogg',
  relic_buy: './assets/audio/sfx/relic_buy.ogg',
  rebirth_chord: './assets/audio/sfx/rebirth_chord.ogg',
  campfire_kettle: './assets/audio/sfx/campfire_kettle.ogg',
  trail_step: './assets/audio/sfx/trail_step.ogg',
  trail_select: './assets/audio/sfx/trail_select.ogg',
  act_fanfare: './assets/audio/sfx/act_fanfare.ogg',
  lead_swap: './assets/audio/sfx/lead_swap.ogg',
  shield_absorb: './assets/audio/sfx/shield_absorb.ogg',
  shield_break: './assets/audio/sfx/shield_break.ogg',
  sticker_apply: './assets/audio/sfx/sticker_apply.ogg',
  worthiness_up: './assets/audio/sfx/worthiness_up.ogg',
  mythic_spawn: './assets/audio/sfx/mythic_spawn.ogg',
  trial_tick: './assets/audio/sfx/trial_tick.ogg',
  trial_clear: './assets/audio/sfx/trial_clear.ogg',
  // 18 Bespoke Attack VFX & Post-Battle Game-Feel SFX
  vfx_ember_slash: './assets/audio/sfx/vfx_ember_slash.ogg',
  vfx_ember_blast: './assets/audio/sfx/vfx_ember_blast.ogg',
  vfx_tide_splash: './assets/audio/sfx/vfx_tide_splash.ogg',
  vfx_tide_wave: './assets/audio/sfx/vfx_tide_wave.ogg',
  vfx_volt_zap: './assets/audio/sfx/vfx_volt_zap.ogg',
  vfx_volt_thunder: './assets/audio/sfx/vfx_volt_thunder.ogg',
  vfx_terra_strike: './assets/audio/sfx/vfx_terra_strike.ogg',
  vfx_terra_quake: './assets/audio/sfx/vfx_terra_quake.ogg',
  vfx_gloom_slash: './assets/audio/sfx/vfx_gloom_slash.ogg',
  vfx_gloom_void: './assets/audio/sfx/vfx_gloom_void.ogg',
  vfx_buff_aura: './assets/audio/sfx/vfx_buff_aura.ogg',
  vfx_synergy_beam: './assets/audio/sfx/vfx_synergy_beam.ogg',
  vfx_parry_deflect: './assets/audio/sfx/vfx_parry_deflect.ogg',
  vfx_ko_finish: './assets/audio/sfx/vfx_ko_finish.ogg',
  ui_stat_tick: './assets/audio/sfx/ui_stat_tick.ogg',
  ui_rank_stamp: './assets/audio/sfx/ui_rank_stamp.ogg',
  ui_chart_whoosh: './assets/audio/sfx/ui_chart_whoosh.ogg',
  ui_xp_ding: './assets/audio/sfx/ui_xp_ding.ogg',
  // 5 Trainer & Gym Seal Cinematic Stingers
  trainer_exclamation: './assets/audio/sfx/trainer_exclamation.ogg',
  vs_shutter_slam: './assets/audio/sfx/vs_shutter_slam.ogg',
  prism_throw_pop: './assets/audio/sfx/prism_throw_pop.ogg',
  ko_slowmo_boom: './assets/audio/sfx/ko_slowmo_boom.ogg',
  seal_stamp_clink: './assets/audio/sfx/seal_stamp_clink.ogg',
  // 12 v2.0 Living-World Foley Cues
  grass_rustle_soft: './assets/audio/sfx/grass_rustle_soft.ogg',
  water_ripple_step: './assets/audio/sfx/water_ripple_step.ogg',
  spore_puff_chime: './assets/audio/sfx/spore_puff_chime.ogg',
  foundry_gear_tick: './assets/audio/sfx/foundry_gear_tick.ogg',
  ink_smudge_dissolve: './assets/audio/sfx/ink_smudge_dissolve.ogg',
  keycap_stone_glint: './assets/audio/sfx/keycap_stone_glint.ogg',
  wind_gust_canopy: './assets/audio/sfx/wind_gust_canopy.ogg',
  magma_vent_bubble: './assets/audio/sfx/magma_vent_bubble.ogg',
  banner_flutter: './assets/audio/sfx/banner_flutter.ogg',
  steam_vent_hiss: './assets/audio/sfx/steam_vent_hiss.ogg',
  crystal_chime_cavern: './assets/audio/sfx/crystal_chime_cavern.ogg',
  abyss_rune_hum: './assets/audio/sfx/abyss_rune_hum.ogg',
};

const SFX_FALLBACK_MAP: Partial<Record<SfxId, SfxId>> = {
  aether_pip: 'combo_chime',
  aether_wild: 'combo_milestone',
  synergy_ready: 'flow_ready',
  synergy_cast: 'flow_crit',
  poise_crack: 'parry_clink',
  stagger_break: 'flow_crit',
  ink_blot_sizzle: 'status_burn',
  ink_cleanse: 'dojo_heal',
  trait_flip: 'ui_click',
  trait_pick: 'combo_milestone',
  relic_proc: 'combo_chime',
  relic_buy: 'level_up',
  rebirth_chord: 'capture_fanfare',
  campfire_kettle: 'dojo_heal',
  trail_step: 'footstep_stone',
  trail_select: 'ui_click',
  act_fanfare: 'capture_fanfare',
  lead_swap: 'door_open',
  shield_absorb: 'status_guard',
  shield_break: 'parry_miss',
  sticker_apply: 'combo_chime',
  worthiness_up: 'level_up',
  mythic_spawn: 'wild_alert',
  trial_tick: 'key_thock',
  trial_clear: 'capture_fanfare',
  vfx_ember_slash: 'hit_ember',
  vfx_ember_blast: 'hit_ember',
  vfx_tide_splash: 'hit_tide',
  vfx_tide_wave: 'hit_tide',
  vfx_volt_zap: 'hit_volt',
  vfx_volt_thunder: 'hit_volt',
  vfx_terra_strike: 'hit_terra',
  vfx_terra_quake: 'hit_terra',
  vfx_gloom_slash: 'hit_gloom',
  vfx_gloom_void: 'hit_gloom',
  vfx_buff_aura: 'dojo_heal',
  vfx_synergy_beam: 'synergy_cast',
  vfx_parry_deflect: 'parry_clink',
  vfx_ko_finish: 'flow_crit',
  ui_stat_tick: 'key_thock',
  ui_rank_stamp: 'combo_milestone',
  ui_chart_whoosh: 'ui_click',
  ui_xp_ding: 'level_up',
  trainer_exclamation: 'wild_alert',
  vs_shutter_slam: 'stagger_break',
  prism_throw_pop: 'binding_pulse',
  ko_slowmo_boom: 'vfx_ko_finish',
  seal_stamp_clink: 'ui_rank_stamp',
  grass_rustle_soft: 'footstep_grass',
  water_ripple_step: 'hit_tide',
  spore_puff_chime: 'combo_chime',
  foundry_gear_tick: 'key_thock',
  ink_smudge_dissolve: 'status_mist',
  keycap_stone_glint: 'combo_chime',
  wind_gust_canopy: 'footstep_grass',
  magma_vent_bubble: 'status_burn',
  banner_flutter: 'footstep_grass',
  steam_vent_hiss: 'status_mist',
  crystal_chime_cavern: 'combo_chime',
  abyss_rune_hum: 'status_mist',
};

const MUSIC_FILE_MAP: Record<MusicTrackId, string> = {
  sanctuary_meadows: './assets/audio/music/sanctuary_meadows.ogg',
  canopy_reach: './assets/audio/music/canopy_reach.ogg',
  sunken_caverns: './assets/audio/music/sunken_caverns.ogg',
  citadel_foundry: './assets/audio/music/citadel_foundry.ogg',
  inkwell_abyss: './assets/audio/music/inkwell_abyss.ogg',
  title_dojo: './assets/audio/music/title_dojo.ogg',
  home_row_meadows: './assets/audio/music/home_row_meadows.ogg',
  battle_theme: './assets/audio/music/battle_theme.ogg',
  battle_early_rhodes_114bpm: './assets/audio/music/battle_early_rhodes_114bpm.ogg',
  battle_mid_fmfunk_124bpm: './assets/audio/music/battle_mid_fmfunk_124bpm.ogg',
  battle_alpha_elite_132bpm: './assets/audio/music/battle_alpha_elite_132bpm.ogg',
  battle_scribe_boss_138bpm: './assets/audio/music/battle_scribe_boss_138bpm.ogg',
  trainer_eyes_meet: './assets/audio/music/trainer_eyes_meet.ogg',
  victory_trainer_fanfare: './assets/audio/music/victory_trainer_fanfare.ogg',
  victory_gym_seal_anthem: './assets/audio/music/victory_gym_seal_anthem.ogg',
  meadow_living_breeze_96bpm: './assets/audio/music/meadow_living_breeze_96bpm.ogg',
  rival_pip_duel_122bpm: './assets/audio/music/rival_pip_duel_122bpm.ogg',
  shifting_margins_groove_126bpm: './assets/audio/music/shifting_margins_groove_126bpm.ogg',
  first_codex_finale_140bpm: './assets/audio/music/first_codex_finale_140bpm.ogg',
  coral_script_reef: './assets/audio/music/coral_script_reef.ogg',
  amberglass_dunes: './assets/audio/music/amberglass_dunes.ogg',
  verdant_scriptorium: './assets/audio/music/verdant_scriptorium.ogg',
  prismatic_spire: './assets/audio/music/prismatic_spire.ogg',
};

const MUSIC_FALLBACK_MAP: Partial<Record<MusicTrackId, MusicTrackId[]>> = {
  sanctuary_meadows: ['home_row_meadows', 'title_dojo'],
  canopy_reach: ['sanctuary_meadows', 'home_row_meadows'],
  sunken_caverns: ['sanctuary_meadows', 'home_row_meadows'],
  citadel_foundry: ['sanctuary_meadows', 'home_row_meadows'],
  inkwell_abyss: ['title_dojo', 'home_row_meadows'],
  battle_early_rhodes_114bpm: ['battle_theme'],
  battle_mid_fmfunk_124bpm: ['battle_early_rhodes_114bpm', 'battle_theme'],
  battle_alpha_elite_132bpm: ['battle_mid_fmfunk_124bpm', 'battle_theme'],
  battle_scribe_boss_138bpm: ['battle_alpha_elite_132bpm', 'battle_theme'],
  trainer_eyes_meet: ['battle_early_rhodes_114bpm', 'battle_theme'],
  victory_trainer_fanfare: ['sanctuary_meadows', 'title_dojo'],
  victory_gym_seal_anthem: ['victory_trainer_fanfare', 'sanctuary_meadows'],
  coral_script_reef: ['canopy_reach', 'sanctuary_meadows'],
  amberglass_dunes: ['citadel_foundry', 'sunken_caverns'],
  verdant_scriptorium: ['sanctuary_meadows', 'canopy_reach'],
  prismatic_spire: ['inkwell_abyss', 'first_codex_finale_140bpm'],
};

const CROSSFADE_DURATION_SEC = 0.35;
const MUSIC_TARGET_GAIN = 0.85;
const CURVE_STEPS = 16;

interface ActiveMusicVoice {
  track: MusicTrackId;
  source: AudioBufferSourceNode;
  gainNode: GainNode;
}

function buildEqualPowerFadeIn(targetGain: number): Float32Array {
  const curve = new Float32Array(CURVE_STEPS);
  for (let i = 0; i < CURVE_STEPS; i++) {
    const t = i / (CURVE_STEPS - 1);
    curve[i] = Math.max(0.0001, Math.sin(t * Math.PI * 0.5) * targetGain);
  }
  return curve;
}

function buildEqualPowerFadeOut(startGain: number): Float32Array {
  const curve = new Float32Array(CURVE_STEPS);
  for (let i = 0; i < CURVE_STEPS; i++) {
    const t = i / (CURVE_STEPS - 1);
    curve[i] = Math.max(0.0001, Math.cos(t * Math.PI * 0.5) * startGain);
  }
  curve[CURVE_STEPS - 1] = 0;
  return curve;
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicVoDuckGain: GainNode | null = null;
  private musicShimmerFilter: BiquadFilterNode | null = null;
  private musicCaptureFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private voGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private missingKeys = new Set<string>();
  private currentMusic: ActiveMusicVoice | null = null;
  private currentMusicTrack: MusicTrackId | null = null;
  private musicRequestId = 0;
  private currentVoSource: AudioBufferSourceNode | null = null;
  private voRequestId = 0;
  private muted = false;
  private volume = 0.75;
  private musicVolume = 0.85;
  private sfxVolume = 0.9;
  private voiceVolume = 0.95;
  private voiceEnabled = true;
  private unlocked = false;
  private customCryUrls = new Map<string, string>();
  private pendingMusicTrack: MusicTrackId | null = null;

  // Dynamic music bus processor states
  private battleDucked = false;
  private flowShimmerActive = false;
  private captureFilterActive = false;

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
          if (this.pendingMusicTrack && !this.currentMusic) {
            const track = this.pendingMusicTrack;
            this.pendingMusicTrack = null;
            void this.playMusic(track);
          }
        });
      } else {
        this.unlocked = true;
        if (this.pendingMusicTrack && !this.currentMusic) {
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
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.musicDuckGain = this.ctx.createGain();
      this.musicVoDuckGain = this.ctx.createGain();
      this.musicShimmerFilter = this.ctx.createBiquadFilter();
      this.musicCaptureFilter = this.ctx.createBiquadFilter();
      this.sfxGain = this.ctx.createGain();
      this.voGain = this.ctx.createGain();

      // Dynamic music processing chain:
      // [track voice gain] -> musicDuckGain -> musicVoDuckGain -> musicShimmerFilter (highshelf 6500Hz)
      //                    -> musicCaptureFilter (lowpass) -> musicGain -> masterGain -> destination
      this.musicDuckGain.gain.value = this.battleDucked ? 0.708 : 1.0;
      this.musicVoDuckGain.gain.value = 1.0;

      this.musicShimmerFilter.type = 'highshelf';
      this.musicShimmerFilter.frequency.value = 6500;
      this.musicShimmerFilter.gain.value = this.flowShimmerActive ? 3.5 : 0;

      this.musicCaptureFilter.type = 'lowpass';
      this.musicCaptureFilter.frequency.value = this.captureFilterActive ? 700 : 20000;
      this.musicCaptureFilter.Q.value = 1.0;

      this.musicGain.gain.value = 0.42 * this.musicVolume;
      this.sfxGain.gain.value = this.sfxVolume;
      this.voGain.gain.value = this.voiceEnabled ? this.voiceVolume : 0;
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.musicDuckGain.connect(this.musicVoDuckGain);
      this.musicVoDuckGain.connect(this.musicShimmerFilter);
      this.musicShimmerFilter.connect(this.musicCaptureFilter);
      this.musicCaptureFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voGain.connect(this.masterGain);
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

  setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain) {
      this.musicGain.gain.value = 0.42 * this.musicVolume;
    }
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.sfxVolume;
    }
  }

  setVoiceVolume(vol: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    if (this.voGain) {
      this.voGain.gain.value = this.voiceEnabled ? this.voiceVolume : 0;
    }
  }

  setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = Boolean(enabled);
    if (this.voGain) {
      this.voGain.gain.value = this.voiceEnabled ? this.voiceVolume : 0;
    }
    if (!this.voiceEnabled) {
      this.stopVo();
    }
  }

  isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  applySettings(settings?: {
    muted?: boolean;
    masterVolume?: number;
    musicVolume?: number;
    sfxVolume?: number;
    voiceVolume?: number;
    voiceNarration?: boolean;
  }): void {
    if (!settings) return;
    if (typeof settings.muted === 'boolean') this.setMuted(settings.muted);
    if (typeof settings.masterVolume === 'number' && Number.isFinite(settings.masterVolume)) {
      this.setVolume(settings.masterVolume);
    }
    if (typeof settings.musicVolume === 'number' && Number.isFinite(settings.musicVolume)) {
      this.setMusicVolume(settings.musicVolume);
    }
    if (typeof settings.sfxVolume === 'number' && Number.isFinite(settings.sfxVolume)) {
      this.setSfxVolume(settings.sfxVolume);
    }
    if (typeof settings.voiceVolume === 'number' && Number.isFinite(settings.voiceVolume)) {
      this.setVoiceVolume(settings.voiceVolume);
    }
    if (typeof settings.voiceNarration === 'boolean') {
      this.setVoiceEnabled(settings.voiceNarration);
    }
  }

  private setVoMusicDuck(active: boolean): void {
    if (!this.ctx || !this.musicVoDuckGain) return;
    const now = this.ctx.currentTime;
    const target = active ? 0.46 : 1.0;
    const param = this.musicVoDuckGain.gain;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(target, now + (active ? 0.1 : 0.25));
    } catch {
      param.value = target;
    }
  }

  /**
   * Smooth -3 dB (0.708x) gain duck on the music bus during active PARRY and Soul-Binding.
   */
  setBattleDucking(ducked: boolean): void {
    this.battleDucked = ducked;
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const target = ducked ? 0.708 : 1.0;
    const param = this.musicDuckGain.gain;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(target, now + 0.14);
    } catch {
      param.value = target;
    }
  }

  /**
   * Subtle high-shelf EQ boost (+3.5 dB at 6500 Hz) when Flow = 100% or enemy is Staggered.
   */
  setFlowShimmer(active: boolean): void {
    this.flowShimmerActive = active;
    if (!this.ctx || !this.musicShimmerFilter) return;
    const now = this.ctx.currentTime;
    const targetDb = active ? 3.5 : 0;
    const param = this.musicShimmerFilter.gain;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(targetDb, now + 0.18);
    } catch {
      param.value = targetDb;
    }
  }

  /**
   * Smooth 700 Hz BiquadFilterNode low-pass sweep during the 3-word Soul-Binding Chant,
   * returning to 20000 Hz when complete.
   */
  setCaptureFilter(active: boolean): void {
    this.captureFilterActive = active;
    if (!this.ctx || !this.musicCaptureFilter) return;
    const now = this.ctx.currentTime;
    const targetFreq = active ? 700 : 20000;
    const param = this.musicCaptureFilter.frequency;
    try {
      const currentFreq = Math.max(40, Math.min(20000, param.value));
      param.cancelScheduledValues(now);
      param.setValueAtTime(currentFreq, now);
      param.exponentialRampToValueAtTime(targetFreq, now + 0.28);
    } catch {
      param.value = targetFreq;
    }
  }

  registerCustomCry(monsterId: string, url: string): void {
    this.customCryUrls.set(monsterId, url);
    this.buffers.delete(`cry:${monsterId}`);
    this.missingKeys.delete(`cry:${monsterId}`);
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

  prefetchMusic(track: MusicTrackId): void {
    void this.loadMusicBufferWithFallback(track);
  }

  prefetchCries(monsterIds: string[]): void {
    for (const id of monsterIds) {
      const url = this.customCryUrls.get(id) ?? `./assets/audio/cries/${id}.ogg`;
      void this.loadBuffer(`cry:${id}`, url);
    }
  }

  private async loadBuffer(cacheKey: string, url: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(cacheKey)) return this.buffers.get(cacheKey) ?? null;
    if (this.missingKeys.has(cacheKey)) return null;
    const inflight = this.loading.get(cacheKey);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          this.missingKeys.add(cacheKey);
          return null;
        }
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        this.buffers.set(cacheKey, decoded);
        return decoded;
      } catch {
        this.missingKeys.add(cacheKey);
        return null;
      } finally {
        this.loading.delete(cacheKey);
      }
    })();

    this.loading.set(cacheKey, promise);
    return promise;
  }

  private async loadMusicBufferWithFallback(track: MusicTrackId): Promise<AudioBuffer | null> {
    const candidates: MusicTrackId[] = [track, ...(MUSIC_FALLBACK_MAP[track] ?? [])];
    const visited = new Set<MusicTrackId>();
    for (const candidate of candidates) {
      if (visited.has(candidate)) continue;
      visited.add(candidate);
      const url = MUSIC_FILE_MAP[candidate];
      if (!url) continue;
      const buf = await this.loadBuffer(`music:${candidate}`, url);
      if (buf) return buf;
    }
    return null;
  }

  private playBuffer(
    buf: AudioBuffer,
    options?: { rate?: number; gain?: number; loop?: boolean; bus?: 'sfx' | 'music' | 'vo' }
  ): AudioBufferSourceNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.musicDuckGain || !this.voGain) return null;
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
    const destBus =
      options?.bus === 'music'
        ? this.musicDuckGain
        : options?.bus === 'vo'
          ? this.voGain
          : this.sfxGain;
    nodeGain.connect(destBus);
    src.start(0);
    return src;
  }

  async playSfx(id: SfxId, options?: { rate?: number; gain?: number }): Promise<void> {
    if (this.muted) return;
    const url = SFX_FILE_MAP[id];
    if (!url) return;
    let buf = await this.loadBuffer(`sfx:${id}`, url);
    if (!buf) {
      const fallbackId = SFX_FALLBACK_MAP[id];
      if (fallbackId) {
        buf = await this.loadBuffer(`sfx:${fallbackId}`, SFX_FILE_MAP[fallbackId]);
      }
    }
    if (buf) {
      this.playBuffer(buf, { rate: options?.rate, gain: options?.gain, bus: 'sfx' });
    }
  }

  playKeyThock(comboCount = 0): void {
    const id: SfxId = comboCount % 2 === 0 ? 'key_thock' : 'key_thock_alt';
    const rate = Math.min(1.42, 0.96 + comboCount * 0.025);
    void this.playSfx(id, { rate, gain: 0.72 });
  }

  /**
   * Subtle major-pentatonic harmonic pluck (C5 -> D5 -> E5 -> G5 -> A5 -> C6)
   * layered beneath the mechanical key-thock on consecutive correct letters,
   * resolving into a warm 2-note elemental release chord on the final letter.
   */
  playPentatonicKeystroke(
    letterIndex: number,
    isFinalLetter: boolean,
    element: ElementType | 'Universal' | 'Neutral' = 'Neutral'
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const scaleHz = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const idx = Math.max(0, Math.min(scaleHz.length - 1, letterIndex));
    const baseFreq = scaleHz[idx] ?? 523.25;
    const now = ctx.currentTime;

    // Gentle low-gain triangle pluck for the current letter
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = element === 'Volt' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isFinalLetter ? 0.13 : 0.085, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinalLetter ? 0.19 : 0.105));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (isFinalLetter ? 0.21 : 0.12));

    // Elemental release dyad on word completion
    if (isFinalLetter) {
      const intervalRatio =
        element === 'Ember'
          ? 1.498 // bright 5th
          : element === 'Tide'
            ? 1.26 // warm major 3rd
            : element === 'Volt'
              ? 1.5 // crisp 5th
              : element === 'Terra'
                ? 0.75 // grounded sub-4th
                : element === 'Gloom'
                  ? 1.189 // mystic minor 3rd
                  : 1.5;
      const chordOsc = ctx.createOscillator();
      const chordGain = ctx.createGain();
      chordOsc.type = 'sine';
      chordOsc.frequency.setValueAtTime(baseFreq * intervalRatio, now + 0.015);
      chordGain.gain.setValueAtTime(0.0001, now + 0.015);
      chordGain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      chordGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      chordOsc.connect(chordGain);
      chordGain.connect(this.sfxGain);
      chordOsc.start(now + 0.015);
      chordOsc.stop(now + 0.26);
    }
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

  /**
   * Plays a stereo music track with a smooth 350ms equal-power stereo crossfade
   * from any currently playing track.
   */
  async playMusic(track: MusicTrackId, fadeSec = CROSSFADE_DURATION_SEC): Promise<void> {
    if (this.currentMusicTrack === track && this.currentMusic) return;

    const reqId = ++this.musicRequestId;
    this.currentMusicTrack = track;

    const ctx = this.ensureContext();
    if (!ctx || !this.musicDuckGain || (!this.unlocked && ctx.state === 'suspended')) {
      this.pendingMusicTrack = track;
      return;
    }

    const buf = await this.loadMusicBufferWithFallback(track);
    if (!buf || reqId !== this.musicRequestId || this.currentMusicTrack !== track) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = Math.max(0.04, fadeSec);
    const outgoing = this.currentMusic;

    // Fade out outgoing track using an equal-power cosine curve
    if (outgoing) {
      const outGain = outgoing.gainNode.gain;
      const startLevel = Math.max(0.0001, outGain.value);
      try {
        outGain.cancelScheduledValues(now);
        outGain.setValueAtTime(startLevel, now);
        outGain.setValueCurveAtTime(buildEqualPowerFadeOut(startLevel), now, duration);
      } catch {
        outGain.setValueAtTime(startLevel, now);
        outGain.linearRampToValueAtTime(0, now + duration);
      }
      outgoing.source.onended = () => {
        try {
          outgoing.source.disconnect();
          outgoing.gainNode.disconnect();
        } catch {
          // Ignore already disconnected nodes
        }
      };
      try {
        outgoing.source.stop(now + duration + 0.04);
      } catch {
        // Ignore already stopped source
      }
    }

    // Fade in incoming track using an equal-power sine curve
    const inSource = ctx.createBufferSource();
    inSource.buffer = buf;
    inSource.loop = true;

    const inGainNode = ctx.createGain();
    const inGain = inGainNode.gain;
    const fadeInDuration = outgoing ? duration : Math.min(0.12, duration);
    try {
      inGain.setValueAtTime(0.0001, now);
      inGain.setValueCurveAtTime(buildEqualPowerFadeIn(MUSIC_TARGET_GAIN), now, fadeInDuration);
    } catch {
      inGain.setValueAtTime(0.0001, now);
      inGain.linearRampToValueAtTime(MUSIC_TARGET_GAIN, now + fadeInDuration);
    }

    inSource.connect(inGainNode);
    inGainNode.connect(this.musicDuckGain);
    inSource.start(now);

    this.currentMusic = {
      track,
      source: inSource,
      gainNode: inGainNode,
    };
  }

  /**
   * Selects the appropriate battle music track from the 4-track roguelike battle suite
   * based on the current Act index and encounter mode.
   */
  playBattleMusicForAct(actIndex: number, mode: 'wild' | 'alpha' | 'boss' | 'trial'): void {
    let track: MusicTrackId;
    if (mode === 'boss') {
      track = 'battle_scribe_boss_138bpm';
    } else if (mode === 'alpha') {
      track = 'battle_alpha_elite_132bpm';
    } else if (mode === 'trial') {
      track = actIndex >= 4 ? 'battle_alpha_elite_132bpm' : 'battle_mid_fmfunk_124bpm';
    } else {
      track =
        actIndex <= 2
          ? 'battle_early_rhodes_114bpm'
          : actIndex <= 4
            ? 'battle_mid_fmfunk_124bpm'
            : 'battle_alpha_elite_132bpm';
    }
    void this.playMusic(track);
  }

  /**
   * Plays the stereo exploration/trail theme mapped to the given BiomeId.
   */
  playBiomeMusic(biomeId: BiomeId): void {
    const meta = BIOME_METADATA[biomeId];
    const track = (meta?.exploreMusicTrack as MusicTrackId | undefined) ?? 'sanctuary_meadows';
    void this.playMusic(track);
  }

  stopMusic(fadeSec = 0): void {
    this.musicRequestId++;
    this.pendingMusicTrack = null;
    if (this.currentMusic) {
      const active = this.currentMusic;
      this.currentMusic = null;
      const ctx = this.ctx;
      if (ctx && fadeSec > 0.01) {
        const now = ctx.currentTime;
        const startLevel = Math.max(0.0001, active.gainNode.gain.value);
        try {
          active.gainNode.gain.cancelScheduledValues(now);
          active.gainNode.gain.setValueAtTime(startLevel, now);
          active.gainNode.gain.linearRampToValueAtTime(0, now + fadeSec);
          active.source.stop(now + fadeSec + 0.03);
        } catch {
          try {
            active.source.stop();
          } catch {
            // Ignore already stopped
          }
        }
      } else {
        try {
          active.source.stop();
          active.source.disconnect();
          active.gainNode.disconnect();
        } catch {
          // Ignore already stopped
        }
      }
    }
    this.currentMusicTrack = null;
  }

  prefetchVo(clipIds: readonly string[]): void {
    for (const rawId of clipIds) {
      if (!rawId) continue;
      const clipId = rawId.replace(/\.(ogg|mp3|wav)$/i, '');
      void this.loadBuffer(`vo:${clipId}`, `./assets/audio/vo/${clipId}.ogg`);
    }
  }

  async playVo(clipId: string): Promise<void> {
    if (!clipId || this.muted || !this.voiceEnabled || this.voiceVolume <= 0.001) return;
    const normalizedId = clipId.replace(/\.(ogg|mp3|wav)$/i, '');
    this.stopVo();
    const reqId = ++this.voRequestId;
    const url = `./assets/audio/vo/${normalizedId}.ogg`;
    const buf = await this.loadBuffer(`vo:${normalizedId}`, url);
    if (!buf || reqId !== this.voRequestId || this.muted || !this.voiceEnabled) return;

    this.setVoMusicDuck(true);
    const src = this.playBuffer(buf, { gain: 1.0, bus: 'vo' });
    this.currentVoSource = src;
    if (src) {
      src.onended = () => {
        if (this.currentVoSource === src) {
          this.currentVoSource = null;
          this.setVoMusicDuck(false);
        }
      };
    } else {
      this.setVoMusicDuck(false);
    }
  }

  stopVo(): void {
    this.voRequestId++;
    if (this.currentVoSource) {
      const active = this.currentVoSource;
      this.currentVoSource = null;
      active.onended = null;
      try {
        active.stop();
        active.disconnect();
      } catch {
        // Ignore
      }
    }
    this.setVoMusicDuck(false);
  }
}

export const soundManager = new SoundManager();
