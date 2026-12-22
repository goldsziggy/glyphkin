import type { BiomeSpawnEntry, OverworldZoneId, PlayerSaveData } from '../types';

export const WORLD_W = 1600;
export const WORLD_H = 1040;

export type ObstacleKind =
  | 'cottage'
  | 'water'
  | 'fence'
  | 'rock'
  | 'tree'
  | 'gate'
  | 'bridge_rail'
  | 'signpost';

export interface CollisionRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: ObstacleKind;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface InteractZone {
  id: 'dojo' | 'boss_gate';
  x: number;
  y: number;
  radius: number;
  label: string;
}

export interface KeycapStone {
  x: number;
  y: number;
  label: string;
  zone: 'west' | 'east';
  angle?: number;
}

export interface PropPlacement {
  x: number;
  y: number;
  variant: number;
  scale?: number;
}

export interface TallGrassPatch {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoamingSpawnSpec {
  uid: string;
  monsterId: string;
  level: number;
  zone: 'west' | 'east';
  homeX: number;
  homeY: number;
  wanderRadius: number;
  phaseOffset: number;
}

export interface BossGateProgress {
  unlocked: boolean;
  caughtTotal: number;
  caughtWildCount: number;
  neededCaughtTotal: number;
  remainingCatches: number;
  battlesWon: number;
  neededBattlesWon: number;
  remainingBattles: number;
}

export const BOSS_MONSTER_ID = 'gk_106';
export const BOSS_LEVEL = 8;
export const BOSS_UNLOCK_CAUGHT_TOTAL = 4; // Starter + 3 wild Glyphkin
export const BOSS_UNLOCK_BATTLES_WON = 5;

export const DOJO_CENTER: Point2D = { x: 260, y: 270 };

export const DOJO_INTERACT_POINT: InteractZone = {
  id: 'dojo',
  x: 350,
  y: 390,
  radius: 84,
  label: 'Scribe Dojo',
};

export const BRIDGE_RECT = {
  x: 800,
  y: 450,
  w: 140,
  h: 110,
};

export const BOSS_GATE_POINT: InteractZone = {
  id: 'boss_gate',
  x: 1340,
  y: 220,
  radius: 96,
  label: 'Scribe Master Gate',
};

export const SIGNPOST_POS: Point2D = { x: 645, y: 455 };

/** Winding creek spine from north edge to south edge */
export const CREEK_CENTERLINE: Point2D[] = [
  { x: 820, y: -20 },
  { x: 838, y: 110 },
  { x: 808, y: 235 },
  { x: 836, y: 365 },
  { x: 870, y: 505 }, // Wooden bridge crosses here
  { x: 892, y: 635 },
  { x: 928, y: 765 },
  { x: 912, y: 905 },
  { x: 938, y: 1060 },
];

/** Sunlit sandy dirt trails linking all 4 Home-Row Meadows zones */
export const DIRT_TRAILS: Array<{ width: number; points: Point2D[] }> = [
  // Main trail: Dojo front steps -> Center clearing -> Bridge -> East Trail -> Scribe Master Gate
  {
    width: 78,
    points: [
      { x: 350, y: 395 },
      { x: 430, y: 450 },
      { x: 545, y: 515 },
      { x: 685, y: 510 },
      { x: 870, y: 505 },
      { x: 1020, y: 485 },
      { x: 1145, y: 420 },
      { x: 1270, y: 335 },
      { x: 1340, y: 245 },
    ],
  },
  // West Clearing A-S-D-F curved lower-left loop
  {
    width: 68,
    points: [
      { x: 120, y: 590 },
      { x: 205, y: 618 },
      { x: 295, y: 630 },
      { x: 385, y: 602 },
      { x: 475, y: 550 },
      { x: 545, y: 515 },
    ],
  },
  // South-west trail branch
  {
    width: 58,
    points: [
      { x: 485, y: 555 },
      { x: 515, y: 680 },
      { x: 565, y: 790 },
      { x: 430, y: 840 },
    ],
  },
  // East Trail south loop
  {
    width: 62,
    points: [
      { x: 1020, y: 485 },
      { x: 1125, y: 575 },
      { x: 1220, y: 695 },
      { x: 1365, y: 725 },
      { x: 1410, y: 555 },
      { x: 1270, y: 335 },
    ],
  },
];

/** Embedded stone keycap stepping stones matching Home-Row curriculum */
export const KEYCAP_STONES: KeycapStone[] = [
  // West Clearing (A S D F)
  { x: 195, y: 616, label: 'A', zone: 'west', angle: -0.06 },
  { x: 278, y: 632, label: 'S', zone: 'west', angle: 0.04 },
  { x: 360, y: 614, label: 'D', zone: 'west', angle: -0.04 },
  { x: 438, y: 578, label: 'F', zone: 'west', angle: 0.05 },
  // East Trail (J K L ;)
  { x: 1052, y: 470, label: 'J', zone: 'east', angle: -0.05 },
  { x: 1130, y: 430, label: 'K', zone: 'east', angle: 0.04 },
  { x: 1205, y: 384, label: 'L', zone: 'east', angle: -0.03 },
  { x: 1272, y: 336, label: ';', zone: 'east', angle: 0.05 },
];

export const MEADOW_FENCES: CollisionRect[] = [
  // Left Dojo yard fence (below cottage)
  { x: 58, y: 412, w: 204, h: 22, kind: 'fence' },
  // Side-left yard fence
  { x: 54, y: 292, w: 68, h: 22, kind: 'fence' },
  // Right Dojo yard fence (behind main path toward creek)
  { x: 416, y: 256, w: 128, h: 22, kind: 'fence' },
];

export const MEADOW_TREES: PropPlacement[] = [
  // Upper-left perimeter around Dojo
  { x: 88, y: 120, variant: 0 },
  { x: 478, y: 132, variant: 1 },
  { x: 642, y: 118, variant: 0 },
  { x: 66, y: 500, variant: 1 },
  // Bottom-left & south edge woodland border
  { x: 96, y: 740, variant: 0 },
  { x: 124, y: 928, variant: 1 },
  { x: 318, y: 956, variant: 0 },
  { x: 685, y: 938, variant: 1 },
  // North-central & east woodland accents
  { x: 1018, y: 88, variant: 0 },
  { x: 1152, y: 108, variant: 1 },
  { x: 1522, y: 148, variant: 0 },
  { x: 1532, y: 368, variant: 1 },
  { x: 1528, y: 602, variant: 0 },
  { x: 1510, y: 862, variant: 1 },
  { x: 1275, y: 942, variant: 0 },
  { x: 1048, y: 930, variant: 1 },
  // Scenic interior grove accents (clear of trails & anchors)
  { x: 705, y: 705, variant: 0 },
  { x: 1235, y: 552, variant: 1 },
];

export const MEADOW_ROCKS: PropPlacement[] = [
  { x: 690, y: 245, variant: 0 },
  { x: 328, y: 745, variant: 1 },
  { x: 742, y: 818, variant: 0 },
  { x: 1022, y: 678, variant: 1 },
  { x: 1445, y: 418, variant: 0 },
  { x: 1142, y: 242, variant: 1 },
  { x: 1315, y: 830, variant: 0 },
];

export const MEADOW_TALL_GRASS: TallGrassPatch[] = [
  { x: 165, y: 682, w: 120, h: 68 },
  { x: 382, y: 762, w: 145, h: 72 },
  { x: 560, y: 608, w: 112, h: 64 },
  { x: 605, y: 295, w: 105, h: 56 },
  { x: 980, y: 235, w: 115, h: 64 },
  { x: 1035, y: 585, w: 100, h: 56 },
  { x: 1292, y: 590, w: 110, h: 62 },
  { x: 1145, y: 815, w: 118, h: 60 },
];

export const MEADOW_FLOWERS: PropPlacement[] = [
  { x: 168, y: 465, variant: 0 },
  { x: 242, y: 492, variant: 1 },
  { x: 465, y: 392, variant: 2 },
  { x: 592, y: 415, variant: 0 },
  { x: 315, y: 552, variant: 2 },
  { x: 472, y: 648, variant: 1 },
  { x: 210, y: 775, variant: 0 },
  { x: 632, y: 782, variant: 2 },
  { x: 992, y: 392, variant: 1 },
  { x: 1085, y: 318, variant: 0 },
  { x: 1245, y: 282, variant: 2 },
  { x: 1385, y: 390, variant: 1 },
  { x: 1185, y: 625, variant: 0 },
  { x: 1340, y: 660, variant: 2 },
  { x: 1075, y: 755, variant: 1 },
  { x: 1445, y: 765, variant: 0 },
];

/** Build complete obstacle collision list for Home-Row Meadows */
function buildMeadowObstacles(): CollisionRect[] {
  const list: CollisionRect[] = [
    // Scribe Dojo Cottage building footprint (leaves front steps at x:350, y:390 open)
    { x: 140, y: 175, w: 235, h: 185, kind: 'cottage' },

    // Wooden yard fences
    ...MEADOW_FENCES,

    // Signpost trunk
    { x: SIGNPOST_POS.x - 10, y: SIGNPOST_POS.y - 6, w: 20, h: 20, kind: 'signpost' },

    // Sparkling creek water collision — North of wooden bridge (y: 0..450)
    { x: 768, y: 0, w: 112, h: 140, kind: 'water' },
    { x: 752, y: 140, w: 116, h: 140, kind: 'water' },
    { x: 764, y: 280, w: 120, h: 170, kind: 'water' },

    // Wooden bridge guard rails (leaves x:800..940, y:458..552 cleanly walkable!)
    { x: 804, y: 446, w: 132, h: 12, kind: 'bridge_rail' },
    { x: 804, y: 552, w: 132, h: 12, kind: 'bridge_rail' },

    // Sparkling creek water collision — South of wooden bridge (y: 564..1040)
    { x: 832, y: 564, w: 118, h: 120, kind: 'water' },
    { x: 862, y: 684, w: 122, h: 150, kind: 'water' },
    { x: 858, y: 834, w: 128, h: 206, kind: 'water' },

    // Scribe Master Gate pillars & rear lintel (interact area x:1340, y:220 reachable from south)
    { x: 1248, y: 135, w: 40, h: 70, kind: 'gate' },
    { x: 1392, y: 135, w: 40, h: 70, kind: 'gate' },
    { x: 1248, y: 108, w: 184, h: 52, kind: 'gate' },
  ];

  // Tree trunk colliders (compact base footprint so canopies overlap player naturally)
  for (const t of MEADOW_TREES) {
    list.push({ x: t.x - 18, y: t.y - 6, w: 36, h: 26, kind: 'tree' });
  }

  // Rock colliders
  for (const r of MEADOW_ROCKS) {
    list.push({ x: r.x - 24, y: r.y - 14, w: 48, h: 28, kind: 'rock' });
  }

  return list;
}

export const MEADOW_OBSTACLES: CollisionRect[] = buildMeadowObstacles();

/** Fixed deterministic patrol anchors across West Clearing and East Trail */
interface RoamingAnchor {
  id: string;
  zone: 'west' | 'east';
  x: number;
  y: number;
  wanderRadius: number;
  deterministicSaladon?: boolean;
}

const ROAMING_ANCHORS: RoamingAnchor[] = [
  // West Clearing (Lv. 2–4) — Anchor 0 is GUARANTEED deterministic Saladon near x:520, y:540!
  { id: 'west_0', zone: 'west', x: 520, y: 540, wanderRadius: 24, deterministicSaladon: true },
  { id: 'west_1', zone: 'west', x: 255, y: 542, wanderRadius: 34 },
  { id: 'west_2', zone: 'west', x: 405, y: 708, wanderRadius: 36 },
  { id: 'west_3', zone: 'west', x: 572, y: 760, wanderRadius: 38 },
  { id: 'west_4', zone: 'west', x: 245, y: 805, wanderRadius: 36 },
  { id: 'west_5', zone: 'west', x: 642, y: 362, wanderRadius: 32 },
  // East Trail (Lv. 4–6)
  { id: 'east_0', zone: 'east', x: 1068, y: 345, wanderRadius: 36 },
  { id: 'east_1', zone: 'east', x: 1122, y: 575, wanderRadius: 38 },
  { id: 'east_2', zone: 'east', x: 1360, y: 482, wanderRadius: 38 },
  { id: 'east_3', zone: 'east', x: 1175, y: 765, wanderRadius: 40 },
  { id: 'east_4', zone: 'east', x: 1412, y: 695, wanderRadius: 36 },
  { id: 'east_5', zone: 'east', x: 1050, y: 185, wanderRadius: 32 },
  { id: 'east_6', zone: 'east', x: 1365, y: 342, wanderRadius: 28 },
];

export function getZoneAt(x: number, y: number): OverworldZoneId {
  if (Math.hypot(x - DOJO_CENTER.x, y - DOJO_CENTER.y) < 195) {
    return 'dojo';
  }
  if (Math.hypot(x - BOSS_GATE_POINT.x, y - BOSS_GATE_POINT.y) < 175) {
    return 'boss_gate';
  }
  if (x >= 870) {
    return 'east_trail';
  }
  return 'west_clearing';
}

export function isOnHardPath(x: number, y: number): boolean {
  // Bridge planks
  if (
    x >= BRIDGE_RECT.x &&
    x <= BRIDGE_RECT.x + BRIDGE_RECT.w &&
    y >= BRIDGE_RECT.y &&
    y <= BRIDGE_RECT.y + BRIDGE_RECT.h
  ) {
    return true;
  }
  // Keycap stepping stones
  for (const stone of KEYCAP_STONES) {
    if (Math.hypot(x - stone.x, y - stone.y) < 34) {
      return true;
    }
  }
  return false;
}

export function isPositionBlocked(x: number, y: number, radius = 14): boolean {
  const pad = Math.max(radius, 18);
  if (x < pad || x > WORLD_W - pad || y < pad || y > WORLD_H - pad) {
    return true;
  }
  for (const rect of MEADOW_OBSTACLES) {
    const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    const dx = x - closestX;
    const dy = y - closestY;
    if (dx * dx + dy * dy < radius * radius) {
      return true;
    }
  }
  return false;
}

/** Smooth axis-sliding movement resolution against meadow obstacles */
export function resolveMovement(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius = 14
): Point2D {
  const clampedX = Math.max(20, Math.min(WORLD_W - 20, toX));
  const clampedY = Math.max(20, Math.min(WORLD_H - 20, toY));

  if (!isPositionBlocked(clampedX, clampedY, radius)) {
    return { x: clampedX, y: clampedY };
  }
  // Try X-only slide
  if (!isPositionBlocked(clampedX, fromY, radius)) {
    return { x: clampedX, y: fromY };
  }
  // Try Y-only slide
  if (!isPositionBlocked(fromX, clampedY, radius)) {
    return { x: fromX, y: clampedY };
  }
  return { x: fromX, y: fromY };
}

export function getBossGateProgress(save: PlayerSaveData): BossGateProgress {
  const caughtTotal = Object.values(save.lexidex ?? {}).filter((e) => e.caught).length;
  const caughtWildCount = Math.max(0, caughtTotal - 1);
  const battlesWon = save.stats?.battlesWon ?? 0;
  const remainingCatches = Math.max(0, BOSS_UNLOCK_CAUGHT_TOTAL - caughtTotal);
  const remainingBattles = Math.max(0, BOSS_UNLOCK_BATTLES_WON - battlesWon);
  const unlocked =
    caughtTotal >= BOSS_UNLOCK_CAUGHT_TOTAL || battlesWon >= BOSS_UNLOCK_BATTLES_WON;

  return {
    unlocked,
    caughtTotal,
    caughtWildCount,
    neededCaughtTotal: BOSS_UNLOCK_CAUGHT_TOTAL,
    remainingCatches,
    battlesWon,
    neededBattlesWon: BOSS_UNLOCK_BATTLES_WON,
    remainingBattles,
  };
}

/**
 * Unlocks Scribe Master Gate when player has caught >= 3 wild Glyphkin
 * (i.e. Lexidex caught >= 4 including starter) OR won >= 5 battles.
 */
export function canChallengeBoss(save: PlayerSaveData): boolean {
  return getBossGateProgress(save).unlocked;
}

/**
 * Deterministically picks roaming wild spawns from the active biome table.
 * Always guarantees a Saladon (gk_010) near x:520, y:540 when present in West spawns,
 * while also honoring custom MCP biome tables immediately.
 */
export function pickRoamingSpawns(biomeSpawns: BiomeSpawnEntry[]): RoamingSpawnSpec[] {
  const westEntries = biomeSpawns.filter((s) => s.zone === 'west');
  const eastEntries = biomeSpawns.filter((s) => s.zone === 'east');
  const fallbackPool = biomeSpawns.filter((s) => s.zone !== 'boss');

  const safeWest = westEntries.length > 0 ? westEntries : fallbackPool;
  const safeEast = eastEntries.length > 0 ? eastEntries : safeWest;

  const pickLevel = (entry: BiomeSpawnEntry, idx: number): number => {
    const minLv = Math.max(1, entry.minLevel);
    const maxLv = Math.max(minLv, entry.maxLevel);
    if (minLv === maxLv) return minLv;
    return minLv + (idx % (maxLv - minLv + 1));
  };

  const results: RoamingSpawnSpec[] = [];
  let westCursor = 0;
  let eastCursor = 0;

  // Build weighted-order rotation so every distinct species in the zone appears cleanly
  const orderedWest = [...safeWest].sort((a, b) => b.weight - a.weight);
  const orderedEast = [...safeEast].sort((a, b) => b.weight - a.weight);

  for (let i = 0; i < ROAMING_ANCHORS.length; i++) {
    const anchor = ROAMING_ANCHORS[i];
    const pool = anchor.zone === 'west' ? orderedWest : orderedEast;
    if (pool.length === 0) continue;

    let chosen: BiomeSpawnEntry;
    let level: number;

    if (anchor.deterministicSaladon) {
      const saladon = pool.find((e) => e.monsterId === 'gk_010');
      chosen = saladon ?? pool[0];
      // Match Mockup 01 benchmark: signature West Clearing Saladon is Lv. 4 (41 HP)
      level = Math.min(chosen.maxLevel, Math.max(chosen.minLevel, 4));
      // Advance westCursor past index 0 if Saladon was first
      if (pool[0]?.monsterId === chosen.monsterId && pool.length > 1) {
        westCursor = 1;
      }
    } else if (anchor.zone === 'west') {
      chosen = pool[westCursor % pool.length];
      level = pickLevel(chosen, westCursor);
      westCursor++;
    } else {
      chosen = pool[eastCursor % pool.length];
      level = pickLevel(chosen, eastCursor);
      eastCursor++;
    }

    results.push({
      uid: `roam_${anchor.id}_${chosen.monsterId}`,
      monsterId: chosen.monsterId,
      level,
      zone: anchor.zone,
      homeX: anchor.x,
      homeY: anchor.y,
      wanderRadius: anchor.wanderRadius,
      phaseOffset: i * 1.17,
    });
  }

  return results;
}
