import type { ScribeClassId } from '../types';
import { contentRegistry } from '../data/registry';
import { getDailySeed, type RunFinalizationSummary } from '../roguelike/runManager';

export interface DailyChallengeLoadout {
  dateKey: string;
  seed: number;
  scribeClass: ScribeClassId;
  starterId: string;
  starterName: string;
  className: string;
}

export function getDailyChallengeDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeLoadout(date = new Date()): DailyChallengeLoadout {
  const dateKey = getDailyChallengeDateKey(date);
  const seed = getDailySeed(date);
  const classes: ScribeClassId[] = [
    'ember_cantor',
    'tide_weaver',
    'chrono_typist',
    'bastion_scribe',
  ];
  const starters = ['gk_001', 'gk_004', 'gk_007', 'gk_121', 'gk_124'];
  const scribeClass = classes[seed % classes.length];
  const starterId = starters[(seed >>> 3) % starters.length];
  const starterDef = contentRegistry.getMonster(starterId);
  const classDef = contentRegistry.getScribeClass(scribeClass);

  return {
    dateKey,
    seed,
    scribeClass,
    starterId,
    starterName: starterDef?.name ?? 'Ashkit',
    className: classDef?.name ?? 'Ember Cantor',
  };
}

export interface RunReceiptMeta {
  seed?: number;
  scribeClass?: string;
  squadIds?: string[];
  relicCount?: number;
}

export function formatRunReceiptText(
  summary: RunFinalizationSummary,
  meta?: RunReceiptMeta
): string {
  const status = summary.victory ? '♛ EXPEDITION VICTORY' : '✦ EXPEDITION RECORD';
  const modeTag =
    summary.mode === 'daily_seeded'
      ? `DAILY CHALLENGE (${getDailyChallengeDateKey()})`
      : summary.mode.toUpperCase();
  const squadNames = (meta?.squadIds ?? [])
    .map((id) => contentRegistry.getMonster(id)?.name ?? id)
    .join(' · ');
  const lines = [
    `╔══ GLYPHKIN v3.0 · ${status} ══╗`,
    `Mode: ${modeTag}${meta?.seed ? ` · Seed #${meta.seed % 1000000}` : ''}`,
    `Act Reached: Act ${summary.actReached} · Nodes: ${summary.nodesCleared} · Wins: ${summary.battlesWon}`,
    `Mastery: ${summary.parriesLanded} Parries · ${summary.staggersTriggered} Staggers · +${summary.inkShardsBanked} ◆ Shards`,
  ];
  if (meta?.scribeClass || squadNames) {
    lines.push(
      `Squad: ${squadNames || 'Solo Scribe'}${meta?.scribeClass ? ` (${meta.scribeClass})` : ''}${
        meta?.relicCount !== undefined ? ` · ${meta.relicCount} Relics` : ''
      }`
    );
  }
  lines.push('╚══════════════════════════════════════════╝');
  return lines.join('\n');
}

export async function downloadRunReceiptPng(
  summary: RunFinalizationSummary,
  meta?: RunReceiptMeta
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 380;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Slate & brass card frame
  const grad = ctx.createLinearGradient(0, 0, 0, 380);
  grad.addColorStop(0, '#1f2d3f');
  grad.addColorStop(1, '#121a25');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 760, 380);

  ctx.strokeStyle = summary.victory ? '#ffd754' : '#c99d56';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 740, 360);
  ctx.strokeStyle = '#0e141d';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 728, 348);

  // Header
  ctx.fillStyle = summary.victory ? '#ffe382' : '#f5efe0';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText(
    summary.victory ? 'GLYPHKIN · EXPEDITION VICTORY' : 'GLYPHKIN · EXPEDITION RECEIPT',
    36,
    62
  );

  const modeLabel =
    summary.mode === 'daily_seeded'
      ? `DAILY SEEDED CHALLENGE · ${getDailyChallengeDateKey()}`
      : `MODE: ${summary.mode.toUpperCase()}`;
  ctx.fillStyle = '#7ce8ff';
  ctx.font = 'bold 15px Consolas, monospace';
  ctx.fillText(
    `${modeLabel}${meta?.seed ? `  |  SEED #${meta.seed % 1000000}` : ''}`,
    36,
    92
  );

  // Stat boxes
  const stats: Array<[string, string, string]> = [
    ['ACT REACHED', `ACT ${summary.actReached}`, '#ffd754'],
    ['BATTLES WON', `${summary.battlesWon} (${summary.nodesCleared} Nodes)`, '#5ef59b'],
    ['PARRIES / STAGGERS', `${summary.parriesLanded} / ${summary.staggersTriggered}`, '#7ce8ff'],
    ['SHARDS BANKED', `+${summary.inkShardsBanked} ◆`, '#d6b8ff'],
  ];

  stats.forEach(([label, val, col], idx) => {
    const bx = 36 + (idx % 2) * 348;
    const by = 120 + Math.floor(idx / 2) * 86;
    ctx.fillStyle = '#15202d';
    ctx.fillRect(bx, by, 332, 72);
    ctx.strokeStyle = '#3f546e';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 332, 72);
    ctx.fillStyle = '#9bb1c9';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText(label, bx + 14, by + 24);
    ctx.fillStyle = col;
    ctx.font = 'bold 22px Consolas, monospace';
    ctx.fillText(val, bx + 14, by + 54);
  });

  const squadNames = (meta?.squadIds ?? [])
    .map((id) => contentRegistry.getMonster(id)?.name ?? id)
    .join('  •  ');
  ctx.fillStyle = '#f5efe0';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `Squad: ${squadNames || 'Scribe Vanguard'}${meta?.scribeClass ? `  (${meta.scribeClass})` : ''}`,
    36,
    330
  );

  ctx.fillStyle = '#8fa6bf';
  ctx.font = '12px Consolas, monospace';
  ctx.fillText('Glyphkin v3.0 — The Unbound Archipelago · 100% Standalone Touch-Typing RPG', 36, 354);

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `glyphkin-run-${summary.runId}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
