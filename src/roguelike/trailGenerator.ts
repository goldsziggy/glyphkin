import type {
  ActTrailMap,
  BiomeId,
  BiomeSpawnEntry,
  TrailNodeDef,
  TrailNodeType,
} from '../types';
import {
  BIOME_METADATA,
  DEFAULT_BIOME_SPAWNS,
  ENDGAME_MYTHICAL_IDS,
  getBiomeByActIndex,
} from '../data/biomes';
import { contentRegistry } from '../data/registry';

export interface TrailGenerationOptions {
  endless?: boolean;
}

export interface TrailSolvabilityResult {
  valid: boolean;
  reason?: string;
}

/**
 * Mulberry32 deterministic 32-bit PRNG returning floats in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let s = (Math.floor(seed) >>> 0) || 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

function pickWeighted<T extends { weight: number }>(
  items: T[],
  rng: () => number
): T {
  const total = items.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(1, item.weight);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

function pickDistinctFromSpawns(
  pool: BiomeSpawnEntry[],
  count: number,
  rng: () => number,
  excludeIds: Set<string> = new Set()
): string[] {
  const candidates = pool.filter((e) => !excludeIds.has(e.monsterId));
  const working = candidates.length > 0 ? [...candidates] : [...pool];
  const out: string[] = [];

  while (out.length < count && working.length > 0) {
    const picked = pickWeighted(working, rng);
    out.push(picked.monsterId);
    const idx = working.findIndex((e) => e.monsterId === picked.monsterId);
    if (idx >= 0) working.splice(idx, 1);
  }

  // Allow duplicates only if the biome table had fewer entries than requested
  while (out.length < count && pool.length > 0) {
    out.push(pickWeighted(pool, rng).monsterId);
  }
  return out;
}

function pickMythicals(count: number, rng: () => number, exclude: Set<string> = new Set()): string[] {
  const available = ENDGAME_MYTHICAL_IDS.filter((id) => !exclude.has(id));
  const pool = available.length > 0 ? [...available] : [...ENDGAME_MYTHICAL_IDS];
  const out: string[] = [];
  while (out.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function getBiomePool(biomeId: BiomeId): {
  west: BiomeSpawnEntry[];
  east: BiomeSpawnEntry[];
  allWild: BiomeSpawnEntry[];
} {
  const live = contentRegistry.getBiomeSpawns(biomeId);
  const source = live.length > 0 ? live : DEFAULT_BIOME_SPAWNS[biomeId] ?? [];
  const allWild = source.filter((s) => s.zone !== 'boss');
  const west = allWild.filter((s) => s.zone === 'west');
  const east = allWild.filter((s) => s.zone === 'east');
  return {
    west: west.length > 0 ? west : allWild,
    east: east.length > 0 ? east : allWild,
    allWild,
  };
}

function computeColumnLevel(
  levelBand: [number, number],
  column: number,
  actIndex: number,
  isEndless: boolean,
  bonus = 0
): number {
  const [minLv, maxLv] = levelBand;
  const span = Math.max(1, maxLv - minLv);
  const progress = column / 7;
  const endlessBoost = isEndless || actIndex > 6 ? Math.max(0, actIndex - 6) * 4 + (isEndless && actIndex <= 6 ? 2 : 0) : 0;
  return Math.max(2, Math.round(minLv + span * progress) + endlessBoost + bonus);
}

function getMonsterDisplayName(id: string): string {
  return contentRegistry.getMonster(id)?.name ?? id;
}

function decorateNodeContent(
  node: TrailNodeDef,
  biomeId: BiomeId,
  actIndex: number,
  isEndless: boolean,
  rng: () => number
): void {
  const biome = BIOME_METADATA[biomeId];
  const pool = getBiomePool(biomeId);
  const col = node.column;

  switch (node.type) {
    case 'wild_pack': {
      const packSize = col <= 1 ? 2 : rng() < 0.55 ? 3 : 2;
      const sourcePool = col <= 2 ? pool.west : col <= 4 ? pool.allWild : pool.east;
      const enemyIds = pickDistinctFromSpawns(sourcePool, packSize, rng);
      if (isEndless && col >= 5 && rng() < 0.25) {
        const [myth] = pickMythicals(1, rng, new Set(enemyIds));
        if (myth) enemyIds[0] = myth;
      }
      const lv = computeColumnLevel(biome.levelBand, col, actIndex, isEndless);
      node.enemyIds = enemyIds;
      node.enemyLevel = lv;
      node.title = col === 0 ? 'Trailhead Clearing' : 'Wild Pack Encounter';
      node.subtitle = `${enemyIds.map(getMonsterDisplayName).join(' · ')} (Lv.${lv})`;
      node.rewardPreview = `+${18 + actIndex * 4} Ink Drops · Soul-Bind Chance`;
      break;
    }

    case 'alpha_champion': {
      const lv = computeColumnLevel(biome.levelBand, col, actIndex, isEndless, 2);
      const exclude = new Set<string>();
      let leadId: string;
      if (isEndless || actIndex > 6) {
        [leadId] = pickMythicals(1, rng);
      } else {
        [leadId] = pickDistinctFromSpawns(pool.east, 1, rng);
      }
      exclude.add(leadId);
      const guards = pickDistinctFromSpawns(pool.east, 2, rng, exclude);
      const enemyIds = [leadId, ...guards];
      node.enemyIds = enemyIds;
      node.enemyLevel = lv;
      node.title = isEndless || actIndex > 6 ? 'Mythic Alpha Vanguard' : 'Alpha Champion';
      node.subtitle = `Alpha ${getMonsterDisplayName(leadId)} + ${guards.length} Guards (Lv.${lv})`;
      node.rewardPreview = `Free Keycap Relic · +${34 + actIndex * 6} Ink Drops`;
      break;
    }

    case 'campfire_tea': {
      node.title = 'Campfire Tea Rest';
      node.subtitle = 'Brew Pure-Ink Tea (Heal & Cleanse) or Apply a Move Sticker';
      node.rewardPreview = '60%+ HP & Ink Blot Cleanse OR Free Sticker';
      break;
    }

    case 'keysmith': {
      node.title = 'Keysmith Peddler';
      node.subtitle = 'Trade Ink Drops for Keycap Relics, Stickers & Soul Prisms';
      node.rewardPreview = 'Relics · Move Stickers · Soul Prisms';
      break;
    }

    case 'aether_spring': {
      node.title = 'Aether Spring';
      node.subtitle = '30s Zero-Typo Typing Trial for a Pristine Blessing or Wild Aether';
      node.rewardPreview = '★ Pristine Bond OR +2 Starting Wild Aether';
      break;
    }

    case 'lexicon_trial': {
      const lv = computeColumnLevel(biome.levelBand, col, actIndex, isEndless, 1);
      const useMythical = isEndless || actIndex >= 6;
      const [guardian] = useMythical
        ? pickMythicals(1, rng)
        : pickDistinctFromSpawns(pool.east, 1, rng);
      node.enemyIds = guardian ? [guardian] : undefined;
      node.enemyLevel = lv;
      node.title = useMythical ? 'Mythic Lexicon Trial' : 'Lexicon Trial';
      node.subtitle = useMythical && guardian
        ? `30s Zero-Typo Trial · Witness of ${getMonsterDisplayName(guardian)}`
        : '30s Zero-Typo Trial · Channel Pure Calligraphy';
      node.rewardPreview = '★ Pristine Bond OR +2 Starting Wild Aether';
      break;
    }

    case 'rebirth_shrine': {
      node.title = 'Rebirth Shrine';
      node.subtitle = 'Reincarnate a fainted ally (100% HP) or draft a fresh Glyphkin';
      node.rewardPreview = 'Revive Ally (0 Ink Blot) OR Archetype Recruit';
      break;
    }

    case 'scribe_boss': {
      const lv = computeColumnLevel(biome.levelBand, 7, actIndex, isEndless, 1);
      const bossId = biome.bossId;
      const exclude = new Set<string>([bossId]);
      let guards: string[];
      if (isEndless || actIndex > 6) {
        const [mythGuard] = pickMythicals(1, rng, exclude);
        exclude.add(mythGuard);
        const [biomeGuard] = pickDistinctFromSpawns(pool.east, 1, rng, exclude);
        guards = [mythGuard, biomeGuard].filter(Boolean);
      } else {
        guards = pickDistinctFromSpawns(pool.east, 2, rng, exclude);
      }
      const enemyIds = [bossId, ...guards];
      node.enemyIds = enemyIds;
      node.enemyLevel = lv;
      node.title = `Scribe Master ${biome.bossName}`;
      node.subtitle = `${biome.bossName} + ${guards.map(getMonsterDisplayName).join(' & ')} (Lv.${lv})`;
      node.rewardPreview = `Act ${actIndex} Seal · +${20 + actIndex * 5} Ink Shards`;
      break;
    }
  }
}

/**
 * Generates a constraint-verified 8-column (col 0..7) branching DAG for the given Act.
 * Guarantees:
 * - Zero dead ends and zero orphan nodes (every col 0 node reaches col 7 boss; every node reachable from col 0).
 * - Column 0: 1-2 `wild_pack` start nodes.
 * - Columns 1-6: 2-3 branching lanes per column.
 * - Column 7: single `scribe_boss` node.
 * - At least 1 `alpha_champion` (col 3-5), 1 `campfire_tea`, 1 `keysmith`,
 *   1 `aether_spring` or `lexicon_trial`, and 1 `rebirth_shrine` per Act.
 */
export function generateActTrailMap(
  actIndex: number,
  seed: number,
  options?: TrailGenerationOptions
): ActTrailMap {
  const safeAct = Math.max(1, Math.floor(actIndex));
  const isEndless = Boolean(options?.endless || safeAct > 6);
  const biome = getBiomeByActIndex(safeAct);
  const rng = createSeededRng((seed ^ (safeAct * 0x45d9f3b)) >>> 0);

  // 1. Determine lane counts & row slots per column (rows in 0..2)
  const columns: TrailNodeDef[][] = [];
  for (let col = 0; col <= 7; col++) {
    let rows: number[];
    if (col === 0) {
      rows = rng() < 0.45 ? [1] : [0, 2];
    } else if (col === 7) {
      rows = [1];
    } else {
      const count = rng() < 0.5 ? 2 : 3;
      rows = count === 2 ? [0, 2] : [0, 1, 2];
    }

    const colNodes: TrailNodeDef[] = rows.map((row) => ({
      id: `act${safeAct}_c${col}_r${row}`,
      actIndex: safeAct,
      column: col,
      row,
      type: col === 7 ? 'scribe_boss' : 'wild_pack',
      title: '',
      subtitle: '',
      nextIds: [],
      cleared: false,
      available: col === 0,
    }));
    columns.push(colNodes);
  }

  // 2. Wire guaranteed-connected DAG edges between col c and col c+1
  for (let col = 0; col < 7; col++) {
    const curr = columns[col];
    const next = columns[col + 1];
    const incomingCount = new Map<string, number>();
    for (const n of next) incomingCount.set(n.id, 0);

    const addEdge = (from: TrailNodeDef, to: TrailNodeDef) => {
      if (!from.nextIds.includes(to.id)) {
        from.nextIds.push(to.id);
        incomingCount.set(to.id, (incomingCount.get(to.id) ?? 0) + 1);
      }
    };

    // Every node in curr connects to its closest lane in next
    for (const src of curr) {
      let best = next[0];
      let bestDist = Math.abs(src.row - best.row);
      for (const cand of next) {
        const dist = Math.abs(src.row - cand.row);
        if (dist < bestDist || (dist === bestDist && rng() < 0.5)) {
          best = cand;
          bestDist = dist;
        }
      }
      addEdge(src, best);
    }

    // Every node in next with 0 incoming edges connects from its closest lane in curr
    for (const dst of next) {
      if ((incomingCount.get(dst.id) ?? 0) > 0) continue;
      let best = curr[0];
      let bestDist = Math.abs(dst.row - best.row);
      for (const cand of curr) {
        const dist = Math.abs(dst.row - cand.row);
        if (dist < bestDist || (dist === bestDist && rng() < 0.5)) {
          best = cand;
          bestDist = dist;
        }
      }
      addEdge(best, dst);
    }

    // Add organic branching cross-edges so players always get meaningful path forks
    for (const src of curr) {
      if (next.length <= 1) continue;
      const nearby = next.filter(
        (cand) => !src.nextIds.includes(cand.id) && Math.abs(src.row - cand.row) <= 2
      );
      if (nearby.length > 0 && rng() < 0.55) {
        // Prefer closest unlinked neighbor to minimize messy crossings
        nearby.sort((a, b) => Math.abs(src.row - a.row) - Math.abs(src.row - b.row));
        addEdge(src, nearby[0]);
      }
    }
  }

  // 3. Assign guaranteed Act constraints into distinct slots across columns 1..6
  const assignedIds = new Set<string>();
  const pickUnassigned = (minCol: number, maxCol: number): TrailNodeDef | null => {
    const candidates: TrailNodeDef[] = [];
    for (let c = minCol; c <= maxCol; c++) {
      for (const node of columns[c]) {
        if (!assignedIds.has(node.id)) {
          candidates.push(node);
        }
      }
    }
    if (candidates.length === 0) return null;
    const chosen = candidates[randInt(rng, 0, candidates.length - 1)];
    assignedIds.add(chosen.id);
    return chosen;
  };

  // Required: >=1 alpha_champion in col 3..5
  const alphaNode = pickUnassigned(3, 5);
  if (alphaNode) alphaNode.type = 'alpha_champion';

  // Required: >=1 campfire_tea (prefer col 3..6 so players can heal before boss)
  const teaNode = pickUnassigned(3, 6) ?? pickUnassigned(1, 6);
  if (teaNode) teaNode.type = 'campfire_tea';

  // Required: >=1 keysmith (prefer col 1..5)
  const keysmithNode = pickUnassigned(1, 5) ?? pickUnassigned(1, 6);
  if (keysmithNode) keysmithNode.type = 'keysmith';

  // Required: >=1 aether_spring or lexicon_trial (Act 6 / Endless favors lexicon_trial)
  const trialNode = pickUnassigned(2, 6) ?? pickUnassigned(1, 6);
  if (trialNode) {
    trialNode.type =
      safeAct >= 6 || isEndless
        ? 'lexicon_trial'
        : rng() < 0.55
          ? 'aether_spring'
          : 'lexicon_trial';
  }

  // Required: >=1 rebirth_shrine (prefer col 2..6)
  const rebirthNode = pickUnassigned(2, 6) ?? pickUnassigned(1, 6);
  if (rebirthNode) rebirthNode.type = 'rebirth_shrine';

  // 4. Fill remaining unassigned nodes in cols 1..6 with balanced roguelite encounters
  for (let col = 1; col <= 6; col++) {
    for (const node of columns[col]) {
      if (assignedIds.has(node.id)) continue;
      const roll = rng();
      if (col === 1) {
        node.type = roll < 0.65 ? 'wild_pack' : roll < 0.85 ? 'aether_spring' : 'keysmith';
      } else if (col === 6) {
        // Pre-boss column gives tactical prep or a final pack
        node.type =
          roll < 0.35
            ? 'campfire_tea'
            : roll < 0.58
              ? 'wild_pack'
              : roll < 0.78
                ? 'keysmith'
                : 'rebirth_shrine';
      } else if (col >= 3 && col <= 5) {
        node.type =
          roll < 0.44
            ? 'wild_pack'
            : roll < 0.60
              ? 'alpha_champion'
              : roll < 0.74
                ? 'campfire_tea'
                : roll < 0.86
                  ? 'keysmith'
                  : roll < 0.94
                    ? 'lexicon_trial'
                    : 'rebirth_shrine';
      } else {
        node.type =
          roll < 0.52
            ? 'wild_pack'
            : roll < 0.70
              ? 'aether_spring'
              : roll < 0.84
                ? 'keysmith'
                : 'campfire_tea';
      }
      assignedIds.add(node.id);
    }
  }

  // 5. Decorate every node with encounters, levels, titles & reward previews
  const allNodes = columns.flat();
  for (const node of allNodes) {
    decorateNodeContent(node, biome.id, safeAct, isEndless, rng);
  }

  return {
    actIndex: safeAct,
    biomeId: biome.id,
    seed,
    nodes: allNodes,
    currentNodeId: null,
    bossDefeated: false,
  };
}

/**
 * Constraint & reachability validator for an ActTrailMap.
 * Proves via forward + reverse BFS that:
 * - Every column 0 starting node can reach the column 7 `scribe_boss`.
 * - Every node in the map is reachable from column 0 (zero orphan nodes) and has a path to boss (zero dead ends).
 * - All required Act node-type constraints are satisfied.
 */
export function verifyTrailMapSolvability(map: ActTrailMap): TrailSolvabilityResult {
  if (!map || !Array.isArray(map.nodes) || map.nodes.length === 0) {
    return { valid: false, reason: 'Trail map has no nodes.' };
  }

  const byId = new Map<string, TrailNodeDef>();
  for (const node of map.nodes) {
    if (byId.has(node.id)) {
      return { valid: false, reason: `Duplicate node id: ${node.id}` };
    }
    byId.set(node.id, node);
  }

  const starts = map.nodes.filter((n) => n.column === 0);
  if (starts.length === 0) {
    return { valid: false, reason: 'Missing column 0 starting nodes.' };
  }
  if (starts.some((n) => n.type !== 'wild_pack')) {
    return { valid: false, reason: 'All column 0 start nodes must be wild_pack.' };
  }

  const bosses = map.nodes.filter((n) => n.column === 7 && n.type === 'scribe_boss');
  if (bosses.length !== 1) {
    return { valid: false, reason: `Expected exactly 1 scribe_boss at column 7, found ${bosses.length}.` };
  }
  const boss = bosses[0];

  // Validate edges strictly move from column c to column c + 1
  const reverseAdj = new Map<string, string[]>();
  for (const node of map.nodes) {
    reverseAdj.set(node.id, []);
  }
  for (const node of map.nodes) {
    if (node.column < 7 && node.nextIds.length === 0) {
      return { valid: false, reason: `Dead-end node ${node.id} at column ${node.column} has no outgoing edges.` };
    }
    if (node.column === 7 && node.nextIds.length > 0) {
      return { valid: false, reason: `Boss node ${node.id} must not have outgoing edges.` };
    }
    for (const nextId of node.nextIds) {
      const target = byId.get(nextId);
      if (!target) {
        return { valid: false, reason: `Node ${node.id} points to missing nextId ${nextId}.` };
      }
      if (target.column !== node.column + 1) {
        return {
          valid: false,
          reason: `Edge ${node.id} -> ${nextId} jumps from col ${node.column} to col ${target.column}.`,
        };
      }
      reverseAdj.get(nextId)?.push(node.id);
    }
  }

  // Forward BFS from all start nodes to prove zero orphan nodes
  const reachableFromStart = new Set<string>();
  const fQueue: string[] = starts.map((s) => s.id);
  for (const id of fQueue) reachableFromStart.add(id);
  while (fQueue.length > 0) {
    const curId = fQueue.shift()!;
    const cur = byId.get(curId)!;
    for (const nextId of cur.nextIds) {
      if (!reachableFromStart.has(nextId)) {
        reachableFromStart.add(nextId);
        fQueue.push(nextId);
      }
    }
  }
  if (reachableFromStart.size !== map.nodes.length) {
    const orphans = map.nodes.filter((n) => !reachableFromStart.has(n.id)).map((n) => n.id);
    return { valid: false, reason: `Orphan nodes unreachable from col 0: ${orphans.join(', ')}` };
  }

  // Reverse BFS from boss to prove every node (and every start) can reach scribe_boss
  const canReachBoss = new Set<string>([boss.id]);
  const rQueue: string[] = [boss.id];
  while (rQueue.length > 0) {
    const curId = rQueue.shift()!;
    for (const prevId of reverseAdj.get(curId) ?? []) {
      if (!canReachBoss.has(prevId)) {
        canReachBoss.add(prevId);
        rQueue.push(prevId);
      }
    }
  }
  if (canReachBoss.size !== map.nodes.length) {
    const trapped = map.nodes.filter((n) => !canReachBoss.has(n.id)).map((n) => n.id);
    return { valid: false, reason: `Nodes unable to reach scribe_boss: ${trapped.join(', ')}` };
  }

  // Verify guaranteed Act node constraints
  const hasAlpha = map.nodes.some(
    (n) => n.type === 'alpha_champion' && n.column >= 3 && n.column <= 5
  );
  if (!hasAlpha) {
    return { valid: false, reason: 'Act map missing guaranteed alpha_champion in columns 3..5.' };
  }

  const hasType = (t: TrailNodeType) => map.nodes.some((n) => n.type === t);
  if (!hasType('campfire_tea')) {
    return { valid: false, reason: 'Act map missing guaranteed campfire_tea node.' };
  }
  if (!hasType('keysmith')) {
    return { valid: false, reason: 'Act map missing guaranteed keysmith node.' };
  }
  if (!hasType('aether_spring') && !hasType('lexicon_trial')) {
    return { valid: false, reason: 'Act map missing guaranteed aether_spring or lexicon_trial node.' };
  }
  if (!hasType('rebirth_shrine')) {
    return { valid: false, reason: 'Act map missing guaranteed rebirth_shrine node.' };
  }

  return { valid: true };
}
