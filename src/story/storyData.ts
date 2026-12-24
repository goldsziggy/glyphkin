import type { BiomeId, PlayerSaveData } from '../types';

/**
 * Classic Pokémon-Formula Story Campaign for Glyphkin
 *
 * Cast:
 * - Professor Quill: Warm, encouraging Lexidex mentor in Meadowvale Town.
 * - Rival Rook: Speed-obsessed childhood friend who ALWAYS picks the starter
 *   with elemental advantage over yours (Ashkit -> Flaskit, Flaskit -> Pebblin,
 *   Pebblin -> Ashkit). Challenges you 5 times and evolves their partner alongside you.
 * - Team Redact (The Inkblot Syndicate): Led by Director Redact and Admins Smudge & Blott,
 *   plotting "The Great Erasure" — wiping wild Glyphkin into blank silent pages.
 */

export type StorySpeakerRole = 'mentor' | 'rival' | 'villain' | 'master' | 'narrator';

export interface StoryDialogueLine {
  speaker: string;
  role: StorySpeakerRole;
  accentHex?: string;
  text: string;
}

export interface StoryEncounterSpec {
  encounterId: string;
  enemyName: string;
  enemyIds: string[];
  level: number;
  biomeId: BiomeId;
  mode: 'boss' | 'wild';
  introLine: string;
  victoryDialogue: StoryDialogueLine[];
}

export interface StoryBeatDef {
  id: string;
  chapter: number;
  chapterTitle: string;
  title: string;
  objectiveText: string;
  mapId: string;
  triggerPos?: { x: number; y: number };
  triggerRadius?: number;
  /** Optional auto-trigger when stepping into mapId (only once when prerequisite beat is done) */
  autoOnEnterMap?: boolean;
  /** Required previous beat IDs before this beat activates */
  requiresBeats?: string[];
  /** Required BiomeId Gym Seals before this beat activates */
  requiresSeals?: BiomeId[];
  /** Optional NPC visual marker on the map while this beat is active */
  actorMarker?: {
    name: string;
    role: StorySpeakerRole;
    x: number;
    y: number;
  };
  dialogue: StoryDialogueLine[];
  /** If set, completing dialogue immediately launches this scripted story battle! */
  battle?: {
    kind: 'rival' | 'villain';
    stage?: 1 | 2 | 3; // For Rival starter evolution stage
    title: string;
    biomeId: BiomeId;
    level: number;
    extraEnemyIds?: string[];
    fixedEnemyIds?: string[];
    victoryDialogue: StoryDialogueLine[];
  };
}

export const RIVAL_NAME = 'Rival Rook';

/**
 * Classic Pokémon counter-starter rule: Rival always chooses the starter strong against yours!
 * - Ember (Ashkit) -> Tide (Flaskit -> Kettling -> Fountadon)
 * - Tide (Flaskit) -> Volt/Terra (Pebblin -> Bouldor -> Castledon)
 * - Terra (Pebblin) -> Ember (Ashkit -> Candling -> Lanternox)
 */
export function getRivalStarterId(playerStarterId: string | undefined, stage: 1 | 2 | 3): string {
  const base = playerStarterId || 'gk_001';
  if (base === 'gk_001' || base === 'gk_002' || base === 'gk_003') {
    return stage === 1 ? 'gk_004' : stage === 2 ? 'gk_005' : 'gk_006';
  }
  if (base === 'gk_004' || base === 'gk_005' || base === 'gk_006') {
    return stage === 1 ? 'gk_007' : stage === 2 ? 'gk_008' : 'gk_009';
  }
  return stage === 1 ? 'gk_001' : stage === 2 ? 'gk_002' : 'gk_003';
}

export function getRivalStarterName(playerStarterId: string | undefined, stage: 1 | 2 | 3): string {
  const id = getRivalStarterId(playerStarterId, stage);
  const names: Record<string, string> = {
    gk_001: 'Ashkit',
    gk_002: 'Candling',
    gk_003: 'Lanternox',
    gk_004: 'Flaskit',
    gk_005: 'Kettling',
    gk_006: 'Fountadon',
    gk_007: 'Pebblin',
    gk_008: 'Bouldor',
    gk_009: 'Castledon',
  };
  return names[id] ?? 'Flaskit';
}

export const STORY_BEATS: readonly StoryBeatDef[] = [
  // ── CHAPTER 1: THE FIRST KEYSTROKE (Meadowvale Town & Route 1) ────────────
  {
    id: 'ch1_prof_quill_intro',
    chapter: 1,
    chapterTitle: 'Chapter 1 · The First Keystroke',
    title: 'Professor Quill’s Charge',
    objectiveText: 'Meet Rival Rook by the Meadowvale Bridge for your first Scribe Duel!',
    mapId: 'HomeRowMeadows',
    autoOnEnterMap: true,
    dialogue: [
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'Welcome to Meadowvale Town, young Scribe! Across our six regions live 360 extraordinary creatures called Glyphkin—born from letters, rhythm, and imagination.',
      },
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'Take your partner and this 360-entry Lexidex. Rest your fingers on F and J, visit the Scribe Market to stock up with Copper Nibs, catch wild allies in Wild Zones, and challenge all six Scribe Master Gyms!',
      },
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'Oh—your childhood friend Rook just raced toward the wooden creek bridge looking for you. Go say hello before heading north to Route 1!',
      },
    ],
  },
  {
    id: 'ch1_rival_meadowvale',
    chapter: 1,
    chapterTitle: 'Chapter 1 · The First Keystroke',
    title: 'Rival Rook’s Challenge',
    objectiveText: 'Walk north through the stone arch onto Route 1: Whispering Keypath, or train for Meadowvale Gym!',
    mapId: 'HomeRowMeadows',
    requiresBeats: ['ch1_prof_quill_intro'],
    triggerPos: { x: 1058, y: 825 },
    triggerRadius: 96,
    actorMarker: { name: 'Rival Rook', role: 'rival', x: 1058, y: 825 },
    dialogue: [
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Hey! Slowpoke! Professor Quill gave you a Glyphkin too? Haha—I already picked the elemental counter to yours!',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Everyone knows raw typing speed is all that matters in the Lexicon League. Let’s test our partners right here by the bridge!',
      },
    ],
    battle: {
      kind: 'rival',
      stage: 1,
      title: 'Rival Rook',
      biomeId: 'HomeRowMeadows',
      level: 4,
      victoryDialogue: [
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Whoa... no way! Your keystrokes were so steady you barely even made a typo!',
        },
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Fine—this was just a warmup! I’m heading north through Route 1 toward Treetop Village. Better catch some wild allies and earn the Home-Row Seal at Meadowvale Gym before you fall behind!',
        },
      ],
    },
  },
  {
    id: 'ch1_team_redact_route1',
    chapter: 1,
    chapterTitle: 'Chapter 1 · The First Keystroke',
    title: 'Shadows on Route 1',
    objectiveText: 'Return to Meadowvale Gym and defeat Scribe Master Typorex to earn the Home-Row Seal (1/6)!',
    mapId: 'Route1_WhisperingPath',
    requiresBeats: ['ch1_rival_meadowvale'],
    triggerPos: { x: 1200, y: 675 },
    triggerRadius: 108,
    actorMarker: { name: 'Redact Grunt', role: 'villain', x: 1200, y: 675 },
    dialogue: [
      {
        speaker: 'Team Redact Grunt',
        role: 'villain',
        text: 'Halt, kid! By order of Director Redact and the Inkblot Syndicate, all messy wild Glyphkin on Route 1 are being confiscated!',
      },
      {
        speaker: 'Team Redact Grunt',
        role: 'villain',
        text: 'Once The Great Erasure begins, there won’t be a single stray letter left in the meadows! Hand over your partner!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Team Redact Grunt',
      biomeId: 'HomeRowMeadows',
      level: 5,
      fixedEnemyIds: ['gk_011', 'gk_015'],
      victoryDialogue: [
        {
          speaker: 'Team Redact Grunt',
          role: 'villain',
          text: 'Gah! Clean keystrokes?! Admin Smudge is gonna hear about this—we’re falling back to Canopy Reach!',
        },
        {
          speaker: 'Professor Quill (Key-Com)',
          role: 'mentor',
          text: 'Well done! Team Redact has been spotted near the northern wind shrines. Earn the Home-Row Seal at Meadowvale Gym so you’re ready to pursue them into Treetop Village!',
        },
      ],
    },
  },

  // ── CHAPTER 2: WINDS OF THE TOP ROW (Treetop Village & Route 2) ───────────
  {
    id: 'ch2_rival_canopy',
    chapter: 2,
    chapterTitle: 'Chapter 2 · Winds of the Top Row',
    title: 'Treetop Showdown with Rook',
    objectiveText: 'Head east across Route 2: Galebridge Walk to stop Team Redact Admin Smudge!',
    mapId: 'CanopyReach',
    requiresBeats: ['ch1_team_redact_route1'],
    requiresSeals: ['HomeRowMeadows'],
    triggerPos: { x: 1012, y: 750 },
    triggerRadius: 104,
    actorMarker: { name: 'Rival Rook', role: 'rival', x: 1012, y: 750 },
    dialogue: [
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Took you long enough! Look—my partner evolved AND I caught a Top-Row flyer up here in the canopy!',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Before you chase those weird Redact hoods out onto Galebridge Walk, show me your Q-through-P reach!',
      },
    ],
    battle: {
      kind: 'rival',
      stage: 2,
      title: 'Rival Rook',
      biomeId: 'CanopyReach',
      level: 9,
      extraEnemyIds: ['gk_026'],
      victoryDialogue: [
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Tch... how do you keep landing zero-typo combos on the Top Row?! Okay, I admit it—you’re tough.',
        },
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Head east onto Route 2 Galebridge Walk—one of Team Redact’s Admins is blocking the Wind-Chime Shrine. And don’t forget Treetop Canopy Gym!',
        },
      ],
    },
  },
  {
    id: 'ch2_admin_smudge_route2',
    chapter: 2,
    chapterTitle: 'Chapter 2 · Winds of the Top Row',
    title: 'Admin Smudge at Galebridge',
    objectiveText: 'Defeat Scribe Master Vanegriff in Treetop Canopy Gym to earn the Canopy Seal (2/6)!',
    mapId: 'Route2_Galebridge',
    requiresBeats: ['ch2_rival_canopy'],
    triggerPos: { x: 1178, y: 608 },
    triggerRadius: 108,
    actorMarker: { name: 'Admin Smudge', role: 'villain', x: 1178, y: 608 },
    dialogue: [
      {
        speaker: 'Admin Smudge',
        role: 'villain',
        text: 'Ah, the little Home-Row prodigy! I am Smudge, Executive Admin of Team Redact. This Wind-Chime Shrine’s ink resonance belongs to Director Redact now!',
      },
      {
        speaker: 'Admin Smudge',
        role: 'villain',
        text: 'Let’s see if your fingers survive a Top-Row gale!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Team Redact Admin Smudge',
      biomeId: 'CanopyReach',
      level: 10,
      fixedEnemyIds: ['gk_028', 'gk_033'],
      victoryDialogue: [
        {
          speaker: 'Admin Smudge',
          role: 'villain',
          text: 'Impossible! The shrine chimes are ringing clear again! No matter—Admin Blott is already excavating the Crystal Pass below. Farewell!',
        },
        {
          speaker: 'Ranger Pip',
          role: 'mentor',
          text: 'You saved the Wind-Chime Shrine! Challenge Scribe Master Vanegriff in Treetop Canopy Gym for your Canopy Seal, then descend east into Route 3: Crystal Chasm Pass!',
        },
      ],
    },
  },

  // ── CHAPTER 3: ECHOES IN THE DEEP (Route 3 & Geode Outpost) ───────────────
  {
    id: 'ch3_admin_blott_route3',
    chapter: 3,
    chapterTitle: 'Chapter 3 · Echoes in the Deep',
    title: 'Admin Blott’s Excavation',
    objectiveText: 'Reach Geode Outpost and defeat Scribe Master Jackwyrm for the Cavern Seal (3/6)!',
    mapId: 'Route3_CrystalPass',
    requiresBeats: ['ch2_admin_smudge_route2'],
    requiresSeals: ['CanopyReach'],
    triggerPos: { x: 1208, y: 592 },
    triggerRadius: 108,
    actorMarker: { name: 'Admin Blott', role: 'villain', x: 1208, y: 592 },
    dialogue: [
      {
        speaker: 'Admin Blott',
        role: 'villain',
        text: 'Step aside, Scribe! These ancient Bottom-Row crystal tablets hold the cipher to awaken the Abyssal Inkwell!',
      },
      {
        speaker: 'Admin Blott',
        role: 'villain',
        text: 'Director Redact will erase every imperfect word on the continent—starting with your squad!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Team Redact Admin Blott',
      biomeId: 'SunkenCaverns',
      level: 14,
      fixedEnemyIds: ['gk_044', 'gk_049', 'gk_051'],
      victoryDialogue: [
        {
          speaker: 'Admin Blott',
          role: 'villain',
          text: 'Hmph... our tablets are copied already! Director Redact waits at the Clockwork Signal Tower. You can’t stop the Great Erasure!',
        },
        {
          speaker: 'Delver Flint',
          role: 'mentor',
          text: 'Thank goodness you stopped their drill! Continue north into Geode Outpost and earn the Cavern Seal from Scribe Master Jackwyrm!',
        },
      ],
    },
  },

  // ── CHAPTER 4: THE SUMMIT OF CAPITALS (Route 4 & Alpine Keep) ─────────────
  {
    id: 'ch4_rival_frost_ridge',
    chapter: 4,
    chapterTitle: 'Chapter 4 · The Summit of Capitals',
    title: 'Rook’s Turning Point',
    objectiveText: 'Reach Alpine Keep and defeat Scribe Master Sceptrion to earn the Citadel Seal (4/6)!',
    mapId: 'Route4_FrostRidge',
    requiresBeats: ['ch3_admin_blott_route3'],
    requiresSeals: ['SunkenCaverns'],
    triggerPos: { x: 968, y: 702 },
    triggerRadius: 110,
    actorMarker: { name: 'Rival Rook', role: 'rival', x: 968, y: 702 },
    dialogue: [
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Hey... wait up. I ran into Director Redact up by the mountain pass. I typed as fast as I could—100 WPM!—and his corrupted Glyphkin still crushed my whole team...',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'He laughed and said speed without accuracy and trust is just noise. Battle me right here on Frostbanner Ridge—teach me how you stay so calm under Shift-key pressure!',
      },
    ],
    battle: {
      kind: 'rival',
      stage: 2,
      title: 'Rival Rook',
      biomeId: 'TwinPeakCitadel',
      level: 17,
      extraEnemyIds: ['gk_031', 'gk_060'],
      victoryDialogue: [
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Yeah... I felt it that time. Every clean word builds Aether and breaks their Poise—you actually listen to your Glyphkin instead of mashing keys.',
        },
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Thanks, friend. Earn the Citadel Seal from Sceptrion in Alpine Keep, and I’ll meet you ahead toward Clockwork Foundry to take down Director Redact!',
        },
      ],
    },
  },

  // ── CHAPTER 5: THE CLOCKWORK SIGNAL (Route 5 & Gearworks Town) ────────────
  {
    id: 'ch5_director_redact_foundry',
    chapter: 5,
    chapterTitle: 'Chapter 5 · The Clockwork Signal',
    title: 'Raid on the Brass Relay',
    objectiveText: 'Challenge Scribe Master Clocktitan in Gearworks Foundry Gym for the Foundry Seal (5/6)!',
    mapId: 'Route5_BrassCauseway',
    requiresBeats: ['ch4_rival_frost_ridge'],
    requiresSeals: ['TwinPeakCitadel'],
    triggerPos: { x: 1200, y: 682 },
    triggerRadius: 110,
    actorMarker: { name: 'Director Redact', role: 'villain', x: 1200, y: 682 },
    dialogue: [
      {
        speaker: 'Director Redact',
        role: 'villain',
        text: 'So—you are the Meadowvale Scribe who dismantled Smudge and Blott. Admirable posture. Yet utterly futile.',
      },
      {
        speaker: 'Director Redact',
        role: 'villain',
        text: 'With the Brass Signal Relay calibrated to 0-through-9 precision, I will silence every chaotic wild Glyphkin and rewrite the Lexicon in cold perfection! Witness true control!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Director Redact',
      biomeId: 'ClockworkFoundry',
      level: 21,
      fixedEnemyIds: ['gk_076', 'gk_082', 'gk_088'],
      victoryDialogue: [
        {
          speaker: 'Director Redact',
          role: 'villain',
          text: 'What?! My relay—shattered by a kid’s clean keystrokes?! No... the Inkwell Abyss is already opening! If you dare follow me past Starlight Victory Road, we finish this at the Cathedral!',
        },
        {
          speaker: 'Artificer Tessa',
          role: 'mentor',
          text: 'You shut down the Erasure Relay! Claim your 5th Seal from Scribe Master Clocktitan in Gearworks Town to unlock Route 6: Starlight Victory Road!',
        },
      ],
    },
  },

  // ── CHAPTER 6: STARLIGHT VICTORY ROAD & LEXICON LEAGUE FINALE ─────────────
  {
    id: 'ch6_rival_victory_road',
    chapter: 6,
    chapterTitle: 'Chapter 6 · The Lexicon League',
    title: 'Final Rival Test on Victory Road',
    objectiveText: 'Cross the northern League Gate into Astral Sanctum and stop Director Redact!',
    mapId: 'Route6_StarlightRoad',
    requiresBeats: ['ch5_director_redact_foundry'],
    requiresSeals: ['ClockworkFoundry'],
    triggerPos: { x: 1882, y: 502 },
    triggerRadius: 112,
    actorMarker: { name: 'Rival Rook', role: 'rival', x: 1882, y: 502 },
    dialogue: [
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'We actually made it—Starlight Victory Road! Remember when we started back by Meadowvale Bridge with just one tiny partner?',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'My starter reached its final evolution, and I finally stopped rushing and started typing with heart. Give me everything you’ve got before you face Redact and the Lexicon League!',
      },
    ],
    battle: {
      kind: 'rival',
      stage: 3,
      title: 'Rival Rook (Final)',
      biomeId: 'InkwellAbyss',
      level: 24,
      extraEnemyIds: ['gk_063', 'gk_080'],
      victoryDialogue: [
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Hahaha! What a battle! You’re the finest Scribe I’ve ever known. Go shut Director Redact down for good and claim the Champion crown from Grand Master Inkraken!',
        },
      ],
    },
  },
  {
    id: 'ch6_redact_final_stand',
    chapter: 6,
    chapterTitle: 'Chapter 6 · The Lexicon League',
    title: 'Director Redact’s Final Stand',
    objectiveText: 'Enter the Abyssal Cathedral Gym and defeat Grand Master Inkraken to become Lexicon Champion!',
    mapId: 'InkwellAbyss',
    requiresBeats: ['ch6_rival_victory_road'],
    triggerPos: { x: 1200, y: 810 },
    triggerRadius: 110,
    actorMarker: { name: 'Director Redact', role: 'villain', x: 1200, y: 810 },
    dialogue: [
      {
        speaker: 'Director Redact',
        role: 'villain',
        text: 'At last, the Astral Sanctum! One strike on the Mythical Altar and every crooked letter in existence vanishes forever!',
      },
      {
        speaker: 'Director Redact',
        role: 'villain',
        text: 'Wait—why do your Glyphkin shine so brightly even when you risk mistakes?! Show me one last time why imperfect Scribes deserve this world!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Director Redact (Final)',
      biomeId: 'InkwellAbyss',
      level: 26,
      fixedEnemyIds: ['gk_092', 'gk_099', 'gk_104'],
      victoryDialogue: [
        {
          speaker: 'Director Redact',
          role: 'villain',
          text: '...I see now. Every mistake you corrected made your rhythm stronger. Erasing flaws erases growth itself. Team Redact is disbanded—the Astral Sanctum is safe.',
        },
        {
          speaker: 'Professor Quill (Key-Com)',
          role: 'mentor',
          text: 'You saved the Scribe Continent! Now step into the Abyssal Cathedral and challenge Grand Master Inkraken for the 6th Seal and the title of Lexicon Champion!',
        },
      ],
    },
  },
  {
    id: 'ch6_champion_coronation',
    chapter: 6,
    chapterTitle: 'Post-Game · Hall of Scribes',
    title: 'Lexicon League Champion!',
    objectiveText: 'Post-Game: Visit the North Mythical Sanctum Altar in Astral Sanctum to catch all 9 Mythicals (#112–#120) & complete the 120 Lexidex!',
    mapId: 'InkwellAbyss',
    autoOnEnterMap: true,
    requiresBeats: ['ch6_redact_final_stand'],
    requiresSeals: ['InkwellAbyss'],
    dialogue: [
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'CONGRATULATIONS, LEXICON CHAMPION!! From a single partner in Meadowvale to mastering all six keyboard regions, defeating Team Redact, and conquering Grand Master Inkraken!',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Your name is carved into the Hall of Scribes forever! And look north across the golden bridge—the Mythical Sanctum Altar just lit up for the 9 Legendary Lexicon Mythicals!',
      },
    ],
  },

  // ── CHAPTER 7: SAILING TO THE UNBOUND ARCHIPELAGO (Coral-Script Reef) ─────
  {
    id: 'ch7_ferry_to_reef',
    chapter: 7,
    chapterTitle: 'Chapter 7 · The Unbound Archipelago',
    title: 'Landfall at Tidequill Harbor',
    objectiveText: 'Explore Route 13: Lagoon Ribbon & challenge Captain Marina at Tidequill Reef Gym!',
    mapId: 'CoralScriptReef',
    autoOnEnterMap: true,
    dialogue: [
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'Welcome to Tidequill Harbor, gateway of the Unbound Archipelago! Two hundred newly discovered Glyphkin live across these four islands—almost all of them thriving in rare 2-stage, 3-stage, and split evolution families!',
      },
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'Stock up on Master Folio Orbs and Evolution Catalysts at the Harbor Market, master Contractions & Punctuation along Lagoon Ribbon, and challenge Captain Marina for the Tide-Comma Seal!',
      },
    ],
  },
  {
    id: 'ch7_proofreader_lagoon',
    chapter: 7,
    chapterTitle: 'Chapter 7 · The Unbound Archipelago',
    title: 'The Unbound Proofreaders Strike!',
    objectiveText: 'Defeat Captain Marina at Tidequill Reef Gym to earn the Tide-Comma Seal!',
    mapId: 'Route7_LagoonRibbon',
    requiresBeats: ['ch7_ferry_to_reef'],
    triggerPos: { x: 840, y: 500 },
    triggerRadius: 110,
    actorMarker: { name: 'Proofreader Margin', role: 'villain', x: 840, y: 500 },
    dialogue: [
      {
        speaker: 'Proofreader Margin',
        role: 'villain',
        text: 'Halt! Evolution is messy, unpredictable prose! The Unbound Proofreaders are locking every Archipelago Glyphkin into a single static stage!',
      },
      {
        speaker: 'Proofreader Margin',
        role: 'villain',
        text: 'Let us strike out your party’s evolution line right here on Lagoon Ribbon!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Proofreader Margin',
      biomeId: 'CoralScriptReef',
      level: 30,
      fixedEnemyIds: ['gk_365', 'gk_386', 'gk_530'],
      victoryDialogue: [
        {
          speaker: 'Proofreader Margin',
          role: 'villain',
          text: 'Impossible! Your punctuation precision broke our Stasis Lock! Chief Serif will hear of this in Amberglass Dunes!',
        },
      ],
    },
  },

  // ── CHAPTER 8: VELOCITY IN THE AMBERGLASS DUNES ───────────────────────────
  {
    id: 'ch8_rival_dunes',
    chapter: 8,
    chapterTitle: 'Chapter 8 · Velocity of the Dunes',
    title: 'Rival Rook’s Velocity Split',
    objectiveText: 'Cross Saffron Caravan Road & defeat Nomad Zahir at Sunserif Glass Gym!',
    mapId: 'AmberglassDunes',
    autoOnEnterMap: true,
    requiresSeals: ['CoralScriptReef'],
    dialogue: [
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Haha, beat you to Sunserif Oasis! Out here, high-speed typing awakens special Velocity-Split evolutions—and my partner just unlocked its full Archipelago power!',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Show me your alternating-hand speed right here before we challenge Nomad Zahir!',
      },
    ],
    battle: {
      kind: 'rival',
      stage: 3,
      title: 'Rival Rook',
      biomeId: 'AmberglassDunes',
      level: 36,
      extraEnemyIds: ['gk_404', 'gk_440'],
      victoryDialogue: [
        {
          speaker: 'Rival Rook',
          role: 'rival',
          text: 'Whoa—even my Velocity Split couldn’t outrun your clean bursts! Go claim the Sun-Serif Seal from Nomad Zahir and meet me in Folio Grove!',
        },
      ],
    },
  },

  // ── CHAPTER 9: VERDANT SCRIPTORIUM & THE EVOLUTION CONSERVATORY ───────────
  {
    id: 'ch9_proofreader_terraces',
    chapter: 9,
    chapterTitle: 'Chapter 9 · The Evolution Conservatory',
    title: 'Chief Proofreader Serif’s Lockdown',
    objectiveText: 'Defeat Archivist Linnea at Verdant Scriptorium Gym for the Botanical Folio Seal!',
    mapId: 'Route9_CalligraphyTerraces',
    requiresSeals: ['AmberglassDunes'],
    triggerPos: { x: 800, y: 470 },
    triggerRadius: 115,
    actorMarker: { name: 'Chief Proofreader Serif', role: 'villain', x: 800, y: 470 },
    dialogue: [
      {
        speaker: 'Chief Proofreader Serif',
        role: 'villain',
        text: 'Welcome to Calligraphy Terraces, Mainland Champion. Soon the Folio Conservatory’s Catalyst Inkstones will freeze every Stage-3 evolution in stone forever!',
      },
      {
        speaker: 'Chief Proofreader Serif',
        role: 'villain',
        text: 'Witness my Cross-Region Apex squad—stolen from the archives before we seal evolution away!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Chief Proofreader Serif',
      biomeId: 'VerdantScriptorium',
      level: 42,
      fixedEnemyIds: ['gk_529', 'gk_533', 'gk_450'],
      victoryDialogue: [
        {
          speaker: 'Chief Proofreader Serif',
          role: 'villain',
          text: 'My red-ink seal... shattered by multi-word cadence! Retreat to Aurora Crown—if you dare climb the Prismatic Spire!',
        },
      ],
    },
  },

  // ── CHAPTER 10: GRAND ILLUMINATOR OF THE PRISMATIC SPIRE ──────────────────
  {
    id: 'ch10_zenith_showdown',
    chapter: 10,
    chapterTitle: 'Chapter 10 · Crown of the Boundless Folio',
    title: 'The Unbound Finale',
    objectiveText: 'Ascend to Aurora Crown and defeat Grand Illuminator Aurelia!',
    mapId: 'Route10B_ZenithCloudwalk',
    requiresSeals: ['VerdantScriptorium'],
    triggerPos: { x: 800, y: 460 },
    triggerRadius: 115,
    actorMarker: { name: 'Chief Proofreader Serif', role: 'villain', x: 800, y: 460 },
    dialogue: [
      {
        speaker: 'Chief Proofreader Serif',
        role: 'villain',
        text: 'Here at Zenith Cloudwalk, the Prismatic Spire radiates pure evolutionary energy! Stop here—or lose your squad to my Grandmaster team!',
      },
    ],
    battle: {
      kind: 'villain',
      title: 'Chief Proofreader Serif',
      biomeId: 'PrismaticSpire',
      level: 47,
      fixedEnemyIds: ['gk_534', 'gk_537', 'gk_528'],
      victoryDialogue: [
        {
          speaker: 'Chief Proofreader Serif',
          role: 'villain',
          text: 'I see it now... evolution isn’t chaos—it is growth! The Proofreaders stand down. Go claim Grand Illuminator Aurelia’s crown!',
        },
      ],
    },
  },
  {
    id: 'ch10_archipelago_coronation',
    chapter: 10,
    chapterTitle: 'Chapter 10 · Crown of the Boundless Folio',
    title: 'Grand Illuminator Coronation',
    objectiveText: 'Summon Evolving Mythicals (#557–#560) at the Prismatic Altar & complete all 560 Glyphkin!',
    mapId: 'PrismaticSpire',
    autoOnEnterMap: true,
    requiresBeats: ['ch10_zenith_showdown'],
    requiresSeals: ['PrismaticSpire'],
    dialogue: [
      {
        speaker: 'Professor Quill',
        role: 'mentor',
        text: 'ASTOUNDING!! You have conquered all 10 Regions across both the Lexicon Mainland and the Unbound Archipelago!',
      },
      {
        speaker: 'Rival Rook',
        role: 'rival',
        text: 'Ten Seals, Lv. 50 mastery, and 560 Glyphkin waiting in the Lexidex! Head north to the Prismatic Mythical Altar to catch and evolve Chromaling & Foliosprite!',
      },
    ],
  },
];

export function getCompletedStoryBeats(save: PlayerSaveData): Set<string> {
  const raw = (save.flags as unknown as Record<string, unknown> | undefined)?.storyBeatsCompleted;
  if (Array.isArray(raw)) {
    return new Set(raw.filter((s): s is string => typeof s === 'string'));
  }
  return new Set();
}

export function markStoryBeatCompleted(save: PlayerSaveData, beatId: string): void {
  const flags = save.flags as unknown as Record<string, unknown>;
  const existing = getCompletedStoryBeats(save);
  existing.add(beatId);
  flags.storyBeatsCompleted = Array.from(existing);
}

export function getVisitedMaps(save: PlayerSaveData): Set<string> {
  const raw = (save.flags as unknown as Record<string, unknown> | undefined)?.visitedMaps;
  const set = new Set<string>(['HomeRowMeadows']);
  if (Array.isArray(raw)) {
    for (const s of raw) {
      if (typeof s === 'string') set.add(s);
    }
  }
  return set;
}

export function markMapVisited(save: PlayerSaveData, mapId: string): void {
  const flags = save.flags as unknown as Record<string, unknown>;
  const existing = getVisitedMaps(save);
  existing.add(mapId);
  flags.visitedMaps = Array.from(existing);
}

export function isBeatEligible(save: PlayerSaveData, beat: StoryBeatDef): boolean {
  const completed = getCompletedStoryBeats(save);
  if (completed.has(beat.id)) return false;

  if (beat.requiresBeats) {
    for (const req of beat.requiresBeats) {
      if (!completed.has(req)) return false;
    }
  }

  if (beat.requiresSeals) {
    const seals = save.flags.biomeSeals ?? {};
    for (const biome of beat.requiresSeals) {
      const earned =
        biome === 'HomeRowMeadows'
          ? Boolean(seals.HomeRowMeadows || save.flags.homeRowSeal)
          : Boolean(seals[biome]);
      if (!earned) return false;
    }
  }
  return true;
}

export function getActiveStoryBeatsForMap(save: PlayerSaveData, mapId: string): StoryBeatDef[] {
  return STORY_BEATS.filter((b) => b.mapId === mapId && isBeatEligible(save, b));
}

export function getCurrentQuestObjective(save: PlayerSaveData): {
  chapter: number;
  chapterTitle: string;
  objective: string;
  completedCount: number;
  totalBeats: number;
} {
  const completed = getCompletedStoryBeats(save);
  const seals = save.flags.biomeSeals ?? {};
  const hasSeal = (b: BiomeId) =>
    b === 'HomeRowMeadows' ? Boolean(seals.HomeRowMeadows || save.flags.homeRowSeal) : Boolean(seals[b]);

  // Find the first incomplete beat in story order
  for (const beat of STORY_BEATS) {
    if (!completed.has(beat.id)) {
      // Check if blocked by a Gym Seal prerequisite -> tell player to earn that Gym Seal!
      if (beat.requiresSeals) {
        const missingSeal = beat.requiresSeals.find((b) => !hasSeal(b));
        if (missingSeal) {
          const gymNames: Record<BiomeId, string> = {
            HomeRowMeadows: 'Meadowvale Gym (Typorex)',
            CanopyReach: 'Treetop Canopy Gym (Vanegriff)',
            SunkenCaverns: 'Geode Cavern Gym (Jackwyrm)',
            TwinPeakCitadel: 'Alpine Citadel Gym (Sceptrion)',
            ClockworkFoundry: 'Gearworks Foundry Gym (Clocktitan)',
            InkwellAbyss: 'Abyssal Cathedral Gym (Inkraken)',
            CoralScriptReef: 'Tidequill Reef Gym (Pelaglyph)',
            AmberglassDunes: 'Sunserif Glass Gym (Soliserif)',
            VerdantScriptorium: 'Verdant Scriptorium Gym (Sylvascript)',
            PrismaticSpire: 'Prismatic Crown Sanctuary (Prismaxis)',
          };
          return {
            chapter: Math.max(1, beat.chapter - 1),
            chapterTitle: beat.chapterTitle,
            objective: `Defeat ${gymNames[missingSeal]} to earn its Gym Seal!`,
            completedCount: completed.size,
            totalBeats: STORY_BEATS.length,
          };
        }
      }
      // Show actionable quest text for this active beat
      const actionMap: Record<string, string> = {
        ch1_prof_quill_intro: 'Listen to Professor Quill in Meadowvale Town.',
        ch1_rival_meadowvale: 'Challenge Rival Rook by the Meadowvale wooden bridge!',
        ch1_team_redact_route1: 'Travel north to Route 1: Whispering Keypath and stop Team Redact!',
        ch2_rival_canopy: 'Travel north through Route 1 to Treetop Village & meet Rival Rook!',
        ch2_admin_smudge_route2: 'Cross east onto Route 2: Galebridge Walk to stop Admin Smudge!',
        ch3_admin_blott_route3: 'Descend into Route 3: Crystal Chasm Pass and confront Admin Blott!',
        ch4_rival_frost_ridge: 'Climb north onto Route 4: Frostbanner Ridge to meet Rival Rook!',
        ch5_director_redact_foundry: 'Advance east to Route 5: Brassworks Causeway & stop Director Redact!',
        ch6_rival_victory_road: 'Enter Route 6: Starlight Victory Road for Rook’s final test!',
        ch6_redact_final_stand: 'Cross into Astral Sanctum and stop Director Redact’s Final Stand!',
        ch6_champion_coronation: 'Enter Abyssal Cathedral Gym & defeat Grand Master Inkraken!',
        ch7_ferry_to_reef: 'Sail east from Astral Quay to Tidequill Harbor (Unbound Archipelago)!',
        ch7_proofreader_lagoon: 'Walk east onto Route 13: Lagoon Ribbon to stop the Unbound Proofreaders!',
        ch8_rival_dunes: 'Travel east to Sunserif Oasis in Amberglass Dunes & duel Rival Rook!',
        ch9_proofreader_terraces: 'Climb north to Route 17: Calligraphy Terraces & confront Chief Serif!',
        ch10_zenith_showdown: 'Ascend Route 20: Zenith Cloudwalk to break Chief Serif’s final blockade!',
        ch10_archipelago_coronation: 'Challenge Grand Illuminator Aurelia at Aurora Crown Sanctuary!',
      };
      return {
        chapter: beat.chapter,
        chapterTitle: beat.chapterTitle,
        objective: actionMap[beat.id] ?? beat.objectiveText,
        completedCount: completed.size,
        totalBeats: STORY_BEATS.length,
      };
    }
  }

  return {
    chapter: 10,
    chapterTitle: 'Post-Game · Grand Illuminator',
    objective: 'Hunt Mythicals (#112–#120, #343–#360 & #557–#560) and complete the 560-entry Lexidex!',
    completedCount: completed.size,
    totalBeats: STORY_BEATS.length,
  };
}
