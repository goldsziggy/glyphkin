export interface VoiceActorProfile {
  voiceId: string;
  actorName: string;
  style: string;
}

/**
 * Curated ElevenLabs Voice Casting for Glyphkin v3.0 — The Unbound Archipelago.
 * Every voiceId is verified from the project's live ElevenLabs workspace & library catalog.
 */
export const VOICE_ACTORS = {
  // ── Core Story Cast & Narrator ─────────────────────────────────────────────
  narrator: {
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    actorName: 'George (Storyteller)',
    style: 'Warm, captivating British narrator for Field Manual & codex narration',
  },
  profQuill: {
    voiceId: 'a7ksDAkIZTZMLnBPl2dn',
    actorName: 'ACA-Narrator',
    style: 'Warm, grandfatherly mentor Professor Quill',
  },
  rivalRook: {
    voiceId: 'SOYHLrjzK2X1ezoPC6cr',
    actorName: 'Harry (Fierce Warrior)',
    style: 'Energetic, fiery young competitive rival',
  },
  directorRedact: {
    voiceId: 'N2lVS1w4EtoT3dr4eOWO',
    actorName: 'Callum (Husky Trickster)',
    style: 'Gravelly, calculating Team Redact leader',
  },
  adminSmudge: {
    voiceId: 'loY1uopAz31XyhAEhNSa',
    actorName: 'Valf (Playful & Sarcastic)',
    style: 'Sly, mocking Team Redact executive',
  },
  adminBlott: {
    voiceId: 'BmIbf8QV6UKSHsKpH9oW',
    actorName: 'ACA-Anthony',
    style: 'Theatrical, pompous Team Redact executive',
  },
  redactGrunt: {
    voiceId: 'RaOYxRNJTycjss0OzHhj',
    actorName: 'ACA-Instant',
    style: 'High-energy, rapid-fire Team Redact grunt',
  },
  proofreaderMargin: {
    voiceId: 'N1zI9r3Vi09oJqGSlAPG',
    actorName: 'ACA-Elegant',
    style: 'Crisp, proper, dryly witty Unbound Proofreader',
  },
  chiefSerif: {
    voiceId: 'WCxgaXyL5QszxBpZeFSB',
    actorName: 'Theodore (Deep & Engaging)',
    style: 'Commanding, stern Chief Proofreader Serif',
  },
  rangerPip: {
    voiceId: 'b8JMPeNuVrqqWExQc8e9',
    actorName: 'Ayla (Bubbly & Expressive)',
    style: 'Bright, cheerful woodland ranger',
  },
  delverFlint: {
    voiceId: 'DMdYGDPmtQNI1J80ZQ6j',
    actorName: 'Daniel (Mature & Friendly)',
    style: 'Sturdy, friendly cavern delver',
  },
  artificerTessa: {
    voiceId: 'MtU6u7BhyZq6qWYcrQBI',
    actorName: 'ACA-Brilliant',
    style: 'Analytical-to-ecstatic clockwork inventor',
  },

  // ── 10 Human Scribe Master Gym Leaders (10 Distinct Voices) ────────────────
  wardenClavis: {
    voiceId: 'PerZoH0r6nxBZXCoIPpv',
    actorName: 'Michael Moody',
    style: 'Grandfatherly, warm, deep Home-Row Warden',
  },
  cantorZephra: {
    voiceId: 'nDJIICjR9zfJExIFeSCN',
    actorName: 'Emmaline',
    style: 'Bright, lyrical young British Canopy Cantor',
  },
  delverBalthazar: {
    voiceId: 'gxppZTFxYQ6XFl3sy0p0',
    actorName: 'Dan (Deep & Warm)',
    style: 'Deep, resonant subterranean Delver Master',
  },
  dameValeria: {
    voiceId: 'W3C2vBPukr5b5jvoXhPK',
    actorName: 'Kira (Bold & Cinematic)',
    style: 'Heroic, bold armored Citadel knight',
  },
  foremanCogsworth: {
    voiceId: 'KDupQMBz559QV0v1y0Vo',
    actorName: 'Tomasz',
    style: 'Distinct Eastern-European clockwork master craftsman',
  },
  archivistNyx: {
    voiceId: 'NqV0BajL03ZklqHEOwoy',
    actorName: 'Jasmine Midnight',
    style: 'Soft, ethereal, mysterious Astral Archivist',
  },
  captainMarina: {
    voiceId: 'lXiPxoDwq0d2OK7NdaXw',
    actorName: 'Kristen',
    style: 'Warm, spirited seafaring Harbor Captain',
  },
  nomadZahir: {
    voiceId: 'n534w4THNGoXM5mLDi4g',
    actorName: 'Gary',
    style: 'Weathered, calm desert caravan master',
  },
  archivistLinnea: {
    voiceId: '7RqpbvBSv7Qq0Lfu0Vm3',
    actorName: 'Frances',
    style: 'Gentle, refined British botanical conservatory keeper',
  },
  illuminatorAurelia: {
    voiceId: 'OFaFf6Bd3Micbw49ZV36',
    actorName: 'ACA-Anthea',
    style: 'Regal, dignified, commanding Grand Illuminator',
  },

  // ── Supporting Townfolk, Gym Acolytes & Route Trainers Ensemble ────────────
  brightGirl: {
    voiceId: 'ocZQ262SsZb9RIxcQBOj',
    actorName: 'Lulu',
    style: 'Playful, bright young adventurer',
  },
  gentleGirl: {
    voiceId: 'vHyMNIRhHPv1ztY35vjS',
    actorName: 'Rose.L',
    style: 'Soft, calm young female traveler',
  },
  warmWoman: {
    voiceId: '0hCAMhPPlNpvPvVya9c4',
    actorName: 'Calista',
    style: 'Clear, poised female scholar/guide',
  },
  composedWoman: {
    voiceId: 'aFykrUNd6jlP0U3oiNFX',
    actorName: 'Asha',
    style: 'Composed, confident trainer/archivist',
  },
  friendlyWoman: {
    voiceId: 'FnzUdV4Y7GoS4CaDit40',
    actorName: 'Cristina',
    style: 'Friendly, approachable townsfolk woman',
  },
  wiseMatriarch: {
    voiceId: 'Pg4XZ3nM8IaqsRQCbV23',
    actorName: 'Mama Ifeanyi',
    style: 'Witty, warm elder matriarch',
  },
  empatheticWoman: {
    voiceId: 'eLfLH3x5LrD2HuKPtjAA',
    actorName: 'Shreyaa',
    style: 'Warm, independent young female specialist',
  },
  sweetWoman: {
    voiceId: 'DmHOvXku5ypcDaJaCULm',
    actorName: 'Eivory',
    style: 'Melodic, bright storyteller',
  },
  youngBoy: {
    voiceId: 'XjGYkUkzth8BPs29fmcV',
    actorName: 'Teddy Twinkle',
    style: 'Playful young apprentice boy',
  },
  energeticYouth: {
    voiceId: 'tUmJe09iEXfj6ZSx8ug5',
    actorName: 'Hanzala',
    style: 'Energetic, youthful scout/trainer',
  },
  relaxedYouth: {
    voiceId: '6xJnYOrWZ7uTtvYFXwLo',
    actorName: 'Evan',
    style: 'Natural, conversational young male',
  },
  britishYouth: {
    voiceId: 'pvz5pZH7zLQiyyZSo8yZ',
    actorName: 'Marco',
    style: 'Calm, smooth British young male',
  },
  gliderScout: {
    voiceId: 'MhEeMhShuqkqpIiPW4Tx',
    actorName: 'ACA-Radiant',
    style: 'Dashing, airborne glider scout',
  },
  waterCrosser: {
    voiceId: 'LvZoFZClUc1QeLdfkNKG',
    actorName: 'ACA-Buoyant',
    style: 'Easygoing, breezy coastal sailor/angler',
  },
  juniorKnight: {
    voiceId: 'hXQwrJfUOiZ7tjRCcI0Z',
    actorName: 'ACA-Protectant',
    style: 'Earnest, loyal young guard/acolyte',
  },
  cozyElder: {
    voiceId: 'ClJgKDmNG7k80szipMzi',
    actorName: 'Jacob L. (Storyteller)',
    style: 'Gentle, cozy town elder/sage',
  },
  coachMale: {
    voiceId: 'lgqIGW75rzDviuFrT40R',
    actorName: 'Jacob L. (Coach)',
    style: 'Encouraging, bold veteran trainer',
  },
  dynamicMale: {
    voiceId: '0JZTEkjyxItIefH6ImLF',
    actorName: 'Trenton John',
    style: 'Dynamic, heroic adult male',
  },
  directMale: {
    voiceId: 'MsKSBhZOyNTOZbNgQ6fv',
    actorName: 'Mike',
    style: 'Direct, grounded craftsman/engineer',
  },
  charismaticMale: {
    voiceId: 'RCszPPaM9Wmo2ZmhoWYj',
    actorName: 'Noelle',
    style: 'Deep, charismatic scholar/sage',
  },
  calmSage: {
    voiceId: 'Jy1LkxY3rYlLr8GWROrg',
    actorName: 'Tyler',
    style: 'Calm, meditative monk/sage',
  },
  warmSage: {
    voiceId: 'b2DY54IssvhnkVHpVVgT',
    actorName: 'Yolen',
    style: 'Warm, soothing lore keeper',
  },
  friendlyYouth: {
    voiceId: '3tPG884psuGfOSaHZDRh',
    actorName: 'Vishal',
    style: 'Calm, friendly apprentice trainer',
  },
} as const satisfies Record<string, VoiceActorProfile>;

export type VoiceActorKey = keyof typeof VOICE_ACTORS;

/**
 * Explicit speaker-to-actor assignment for all 131 named speakers in Glyphkin v3.0.
 */
export const SPEAKER_VOICE_MAP: Record<string, VoiceActorKey> = {
  // Core Story Cast & Field Manual
  'Field Manual Narrator': 'narrator',
  'Professor Quill': 'profQuill',
  'Professor Quill (Key-Com)': 'profQuill',
  'Rival Rook': 'rivalRook',
  'Director Redact': 'directorRedact',
  'Admin Smudge': 'adminSmudge',
  'Admin Blott': 'adminBlott',
  'Team Redact Grunt': 'redactGrunt',
  'Proofreader Margin': 'proofreaderMargin',
  'Chief Proofreader Serif': 'chiefSerif',
  'Ranger Pip': 'rangerPip',
  'Delver Flint': 'delverFlint',
  'Artificer Tessa': 'artificerTessa',

  // 10 Scribe Masters
  'Warden Clavis': 'wardenClavis',
  'Cantor Zephra': 'cantorZephra',
  'Delver Balthazar': 'delverBalthazar',
  'Dame Valeria': 'dameValeria',
  'Foreman Cogsworth': 'foremanCogsworth',
  'Archivist Nyx': 'archivistNyx',
  'Captain Marina': 'captainMarina',
  'Nomad Zahir': 'nomadZahir',
  'Archivist Linnea': 'archivistLinnea',
  'Grand Illuminator Aurelia': 'illuminatorAurelia',

  // 20 Regular Trainer Personas
  'Apprentice Toby': 'youngBoy',
  'Miller Clara': 'friendlyWoman',
  'Sky Scout Lena': 'gliderScout',
  'Cloud Glider Wren': 'gentleGirl',
  'Spelunker Cora': 'empatheticWoman',
  'Lanternsmith Cole': 'directMale',
  'Sentinel Astrid': 'dameValeria',
  'Bellringer Soren': 'britishYouth',
  'Tinkerer Pippa': 'brightGirl',
  'Foreman Gideon': 'delverFlint',
  'Stargazer Lyra': 'warmWoman',
  'Tide-Scribe Marlon': 'waterCrosser',
  'Reef Warden Talia': 'composedWoman',
  'Sand-Sprinter Karim': 'energeticYouth',
  'Glasswright Farah': 'empatheticWoman',
  'Brush-Adept Mei': 'gentleGirl',
  'Vellum Ranger Sylvie': 'warmWoman',
  'Prism Rider Vance': 'dynamicMale',
  'Apex Illuminator Sera': 'composedWoman',

  // 20 Gym Acolytes
  'Acolyte Ash': 'juniorKnight',
  'Acolyte Wren': 'brightGirl',
  'Acolyte Zephyr': 'gliderScout',
  'Acolyte Lark': 'gentleGirl',
  'Acolyte Quartz': 'directMale',
  'Acolyte Ember': 'empatheticWoman',
  'Acolyte Crest': 'juniorKnight',
  'Acolyte Gale': 'britishYouth',
  'Acolyte Cog': 'energeticYouth',
  'Acolyte Pendulum': 'composedWoman',
  'League Acolyte Lyra': 'warmWoman',
  'League Acolyte Vesper': 'proofreaderMargin',
  'Bosun Coraline': 'friendlyWoman',
  'Navigator Reef': 'waterCrosser',
  'Glassblower Tariq': 'friendlyYouth',
  'Mirage Runner Nadia': 'sweetWoman',
  'Botanist Fern': 'gentleGirl',
  'Calligrapher Ren': 'calmSage',
  'Prism Cantor Iris': 'empatheticWoman',
  'Zenith Herald Sol': 'charismaticMale',

  // Overworld Town Guides, Sages & Route Trainers
  'Keysmith Orin': 'cozyElder',
  'Gatekeeper Linden': 'warmSage',
  'Arborist Fern': 'warmWoman',
  'Crystal Seer': 'archivistNyx',
  'Knight Roland': 'coachMale',
  'Banner Keeper': 'juniorKnight',
  'Tinkerer Bram': 'directMale',
  'Chrono Archivist': 'charismaticMale',
  'Archscribe Cassian': 'narrator',
  'Star Weaver Orion': 'dynamicMale',
  'Youngster Joey': 'youngBoy',
  'Picnicker Clara': 'friendlyWoman',
  'Birdkeeper Milo': 'relaxedYouth',
  'Canopy Ranger Iris': 'empatheticWoman',
  'Hiker Garret': 'delverFlint',
  'Geologist Nora': 'warmWoman',
  'Mountaineer Sven': 'delverBalthazar',
  'Valkyrie Ingrid': 'dameValeria',
  'Engineer Vance': 'dynamicMale',
  'Gear Warden Otto': 'foremanCogsworth',
  'Ace Scribe Celeste': 'composedWoman',
  'Ace Scribe Darius': 'coachMale',
  'Miller Bramwell': 'cozyElder',
  'Gardener Fern': 'wiseMatriarch',
  'Woods Scout Leo': 'energeticYouth',
  'Botanist Willow': 'gentleGirl',
  'Observatory Keeper Sol': 'calmSage',
  'Windcaller Kestrel': 'gliderScout',
  'Lift Keeper Rowan': 'relaxedYouth',
  'Crystal Merchant Opal': 'sweetWoman',
  'Chasm Runner Jasper': 'energeticYouth',
  'Frost Miner Petra': 'friendlyWoman',
  'Bellkeeper Freya': 'warmWoman',
  'Alpine Scout Torin': 'britishYouth',
  'Glacier Knight Hal': 'juniorKnight',
  'Royal Courier Lin': 'gentleGirl',
  'Airship Captain Gwendolyn': 'captainMarina',
  'Harbor Machinist Rex': 'directMale',
  'Viaduct Chief Vera': 'composedWoman',
  'Portal Engineer Knox': 'coachMale',
  'League Warden Cassiopeia': 'illuminatorAurelia',
  'Cosmic Duelist Nova': 'brightGirl',
  'Grand Scribe Helena': 'archivistLinnea',
  'Grand Scribe Alaric': 'charismaticMale',
  'Harbormaster Pearl': 'wiseMatriarch',
  'Evolution Scholar Coral': 'sweetWoman',
  'Caravan Chief Samira': 'composedWoman',
  'Curator Willow': 'archivistLinnea',
  'Scribe-Gardener Bramwell': 'cozyElder',
  'Astral Herald Vespera': 'archivistNyx',
  'Grand Scribe Lucian': 'narrator',
  'Printer Maeve': 'friendlyWoman',
  'Diver Finnegan': 'waterCrosser',
  'Kilnmaster Idris': 'delverBalthazar',
  'Dune-Ace Soraya': 'empatheticWoman',
  'Binder Juniper': 'gentleGirl',
  'Herbalist Rowan': 'warmSage',
  'Watchkeeper Prism': 'calmSage',
  'Aurora Knight Celeste': 'dameValeria',
  'Tide-Scout Kaia': 'rangerPip',
  'Angler Briggs': 'nomadZahir',
  'Kelp-Runner Mako': 'energeticYouth',
  'Skiff Pilot Dax': 'waterCrosser',
  'Sun-Chaser Leyla': 'sweetWoman',
  'Mirage Keeper Oren': 'calmSage',
  'Terrace Monk Alden': 'warmSage',
  'Bamboo Sage Kaito': 'britishYouth',
  'Spectrum Duelist Aria': 'brightGirl',
  'Zenith Master Kael': 'dynamicMale',
};

export function resolveVoiceActorForSpeaker(speaker: string): VoiceActorProfile {
  const exactKey = SPEAKER_VOICE_MAP[speaker];
  if (exactKey) return VOICE_ACTORS[exactKey];
  const lower = speaker.toLowerCase();
  for (const [name, key] of Object.entries(SPEAKER_VOICE_MAP)) {
    if (lower.includes(name.toLowerCase())) {
      return VOICE_ACTORS[key];
    }
  }
  return VOICE_ACTORS.narrator;
}

// ── Deterministic VO Clip ID Builders (matching public/assets/audio/vo/*.ogg) ─

export function getStoryLineVoClip(
  beatId: string,
  phase: 'dialogue' | 'victory',
  lineIndex: number
): string {
  return `story_${beatId}_${phase === 'dialogue' ? 'd' : 'v'}${lineIndex + 1}`;
}

export function getTrainerQuoteVoClip(
  trainerId: string | undefined,
  kind: 'intro' | 'ace' | 'defeat'
): string | null {
  if (!trainerId) return null;
  if (trainerId.startsWith('story_')) return null;
  return `trn_${trainerId}_${kind}`;
}

export function getGymMasterVictoryVoClip(gymMasterId: string): string {
  return `gym_${gymMasterId}_victory`;
}

export function getGymAcolyteVoClip(acolyteId: string): string {
  return `gym_${acolyteId}`;
}

export function getOverworldNpcVoClip(npcId: string): string {
  return `npc_${npcId}`;
}
