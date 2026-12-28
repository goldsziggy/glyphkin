import type { BiomeId, PlayerSaveData } from '../types';
import { BIOME_METADATA } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import { computeDojoClinicFee, grantCopperNibs } from '../economy/economyEngine';
import { awardBattleXp, computeWordWpm } from '../combat/formulas';
import {
  KEYBOARD_LAYOUTS,
  getFingerGuideForChar,
  getLayoutAdaptedPool,
  normalizeKeyboardLayout,
} from '../combat/keyboardLayout';
import { scoreWordWeight } from '../combat/wordPuller';
import { soundManager } from '../audio/soundManager';
import { saveStore } from '../storage/saveStore';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenDojoDrillModalOptions {
  save: PlayerSaveData;
  biomeId: BiomeId;
  onOpenPartyBox: () => void;
  onOpenCoopDojo?: () => void;
  onClose: (healedSquad: boolean) => void;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildDojoDrillWords(
  save: PlayerSaveData,
  biomeId: BiomeId,
  count = 6,
  rng: () => number = Math.random
): string[] {
  const biome = BIOME_METADATA[biomeId] ?? BIOME_METADATA.HomeRowMeadows;
  const packId = biome.wordPackId || 'home_row';
  const pack = contentRegistry.getWordPack(packId) ?? contentRegistry.getWordPack('home_row');
  const rawWords = Array.from(
    new Set(
      [
        ...(pack?.short ?? []),
        ...(pack?.medium ?? []),
        ...(pack?.skill ?? []),
      ].filter((w) => w.trim().length >= 3 && w.trim().length <= 10)
    )
  );
  const layoutId = normalizeKeyboardLayout(save.settings.keyboardLayout);
  const pool = getLayoutAdaptedPool(
    [packId],
    rawWords.length >= count ? rawWords : ['ash', 'salad', 'flask', 'dash', 'glass', 'flag'],
    layoutId
  );

  const candidates = [...pool];
  const chosen: string[] = [];
  const weakKeys = save.stats.weakKeys ?? {};

  while (chosen.length < count && candidates.length > 0) {
    const weights = candidates.map((w) => scoreWordWeight(w, weakKeys));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = rng() * Math.max(0.001, total);
    let pickedIdx = 0;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        pickedIdx = i;
        break;
      }
    }
    chosen.push(candidates.splice(pickedIdx, 1)[0]);
  }
  return chosen;
}

/**
 * Scribe Dojo Weak-Key Sparring Console:
 * - Coaches top weak keys from `save.stats.weakKeys` with live finger-posture guidance
 * - Scoring >= 90% accuracy waives Dojo Clinic healing fees (full 100% HP & 0 Ink Blot heal!)
 *   and awards a training stipend (+18 Copper Nibs & +25 Lead XP once per battle cycle)
 * - Includes 1-click access to Party & Reserve Box management
 */
export function openDojoDrillModal(opts: OpenDojoDrillModalOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Scribe Dojo Weak-Key Sparring Console');

  const layoutId = normalizeKeyboardLayout(opts.save.settings.keyboardLayout);
  const layoutSpec = KEYBOARD_LAYOUTS[layoutId];
  const biome = BIOME_METADATA[opts.biomeId] ?? BIOME_METADATA.HomeRowMeadows;

  let drillWords = buildDojoDrillWords(opts.save, opts.biomeId, 6);
  let phase: 'intro' | 'typing' | 'summary' = 'intro';
  let wordIdx = 0;
  let typed = '';
  let totalKeystrokes = 0;
  let totalTypos = 0;
  let currentWordTypos: string[] = [];
  let drillStartMs: number | null = null;
  let wordStartMs: number | null = null;
  let healedSquad = false;
  let closed = false;
  let summaryRewardMsg = '';

  const getTopWeakKeys = (): Array<{ key: string; pct: number }> => {
    return Object.entries(opts.save.stats.weakKeys ?? {})
      .filter(([, rate]) => typeof rate === 'number' && rate > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([key, rate]) => ({ key: key.toUpperCase(), pct: Math.round(rate * 100) }));
  };

  const cleanupAndClose = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
    opts.onClose(healedSquad);
  };

  const completeDrill = () => {
    phase = 'summary';
    const accPct =
      totalKeystrokes > 0
        ? Math.round(((totalKeystrokes - totalTypos) / totalKeystrokes) * 100)
        : 100;

    if (accPct >= 90) {
      // Waive clinic fee & heal full party to 100% HP + cleanse all Ink Blot!
      for (const m of opts.save.party) {
        m.inkBlotHp = 0;
        m.currentHp = m.maxHp;
      }
      healedSquad = true;

      const lastBattle = opts.save.flags.lastDojoDrillStipendBattle ?? -1;
      const curBattle = opts.save.stats.battlesFought ?? 0;
      if (curBattle > lastBattle || lastBattle < 0) {
        opts.save.flags.lastDojoDrillStipendBattle = curBattle;
        grantCopperNibs(opts.save, 18);
        const lead = opts.save.party[0];
        const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : undefined;
        if (lead && leadDef) {
          awardBattleXp(lead, leadDef, 25, (id) => contentRegistry.getMonster(id), {
            skipAutoEvolve: true,
          });
        }
        summaryRewardMsg =
          '★ 90%+ Sparring Mastery! Party fully healed & purified FREE + earned +18 Copper Nibs & +25 Lead XP!';
      } else {
        summaryRewardMsg =
          '★ 90%+ Sparring Mastery! Party fully restored to 100% HP & 0 Ink Blot for FREE!';
      }
      soundManager.playSfx('capture_fanfare', { gain: 0.9 });
    } else {
      summaryRewardMsg = `Completed at ${accPct}% accuracy — score 90%+ on a rerun to unlock FREE full-squad healing!`;
      soundManager.playSfx('combo_chime', { gain: 0.85 });
    }
    void saveStore.save(opts.save);
    render();
  };

  const startNewDrill = () => {
    drillWords = buildDojoDrillWords(opts.save, opts.biomeId, 6);
    phase = 'typing';
    wordIdx = 0;
    typed = '';
    totalKeystrokes = 0;
    totalTypos = 0;
    currentWordTypos = [];
    drillStartMs = null;
    wordStartMs = null;
    soundManager.playSfx('ui_click');
    render();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (closed) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cleanupAndClose();
      return;
    }

    if (phase === 'intro') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        startNewDrill();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        closed = true;
        window.removeEventListener('keydown', onKeyDown, true);
        backdrop.remove();
        opts.onOpenPartyBox();
      }
      return;
    }

    if (phase === 'summary') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        cleanupAndClose();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        e.stopPropagation();
        startNewDrill();
      }
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    e.preventDefault();
    e.stopPropagation();

    const now = performance.now();
    if (drillStartMs === null) drillStartMs = now;
    if (wordStartMs === null) wordStartMs = now;

    const currentWord = drillWords[wordIdx] ?? '';
    const expected = currentWord[typed.length];
    if (!expected) return;

    totalKeystrokes += 1;
    const requiresUpper = expected !== expected.toLowerCase() && expected === expected.toUpperCase();
    const matched = requiresUpper
      ? e.key === expected
      : e.key.toLowerCase() === expected.toLowerCase();

    if (matched) {
      typed += expected;
      soundManager.playKeyThock(typed.length);
      if (typed.length >= currentWord.length) {
        const elapsed = Math.max(250, now - (wordStartMs ?? now));
        const wpm = computeWordWpm(currentWord.length, elapsed);
        saveStore.recordWordTelemetry(opts.save, currentWord, wpm, currentWordTypos);
        currentWordTypos = [];
        wordStartMs = now;
        wordIdx += 1;
        typed = '';
        soundManager.playComboChime(wordIdx);
        if (wordIdx >= drillWords.length) {
          completeDrill();
          return;
        }
      }
    } else {
      totalTypos += 1;
      currentWordTypos.push(expected.toLowerCase());
      soundManager.playTypoThud();
    }
    render();
  };

  window.addEventListener('keydown', onKeyDown, true);

  const render = () => {
    const weakList = getTopWeakKeys();
    const clinic = computeDojoClinicFee(opts.save);
    const weakBadges =
      weakList.length > 0
        ? weakList
            .map(
              (w) =>
                `<span class="gk-tag-chip" style="border-color:#ff9b73;color:#ffd8c7;">[${escapeHtml(w.key)}] ${w.pct}% err</span>`
            )
            .join(' ')
        : `<span style="color:#8ef2b4;font-size:12px;">No weak-key hotspots logged yet — calibrated to ${escapeHtml(biome.name)} (${escapeHtml(layoutSpec.shortLabel)})!</span>`;

    if (phase === 'intro') {
      backdrop.innerHTML = `
        <div class="gk-panel gk-modal-compact" style="width:min(650px,94vw);gap:14px;">
          <div class="gk-modal-header" style="margin-bottom:0;">
            <div>
              <h2 class="gk-modal-title">⌨ SCRIBE DOJO · SPARRING &amp; BOX CONSOLE</h2>
              <div style="font-size:12px;color:var(--gk-muted);">Targeted Weak-Key Cadence Drill · Layout: <strong>${escapeHtml(layoutSpec.label)}</strong></div>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="close">[ESC] Close</button>
          </div>

          <div style="background:#15202d;border:2px solid #415873;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#ffe382;">Tracked Focus Keys</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${weakBadges}</div>
            <div style="font-size:12.5px;color:#d6e4f2;line-height:1.45;margin-top:4px;">
              Type <strong>6 targeted words</strong> with <strong>90%+ accuracy</strong> to sharpen your muscle memory, <strong>heal &amp; purify your entire squad for FREE</strong>${
                clinic.feeNibs > 0 ? ` (saves ${clinic.feeNibs} Nibs Clinic fee!)` : ''
              }, and earn a <strong>+18 Nibs &amp; +25 XP</strong> training stipend!
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;">
            <button class="gk-btn" data-action="open-party">📦 Party &amp; Reserve Box [P]</button>
            ${
              opts.onOpenCoopDojo
                ? `<button class="gk-btn" style="border-color:#63d8ff;color:#dff7ff;" data-action="open-coop-dojo">🏁 Co-Op Sprint / Relay</button>`
                : ''
            }
            <button class="gk-btn gk-btn-primary" data-action="start-drill">▶ Start Weak-Key Drill [SPACE]</button>
          </div>
        </div>
      `;
    } else if (phase === 'typing') {
      const currentWord = drillWords[wordIdx] ?? '';
      const expectedChar = currentWord[typed.length] ?? ' ';
      const fingerGuide = getFingerGuideForChar(expectedChar, layoutId);
      const accPct =
        totalKeystrokes > 0
          ? Math.round(((totalKeystrokes - totalTypos) / totalKeystrokes) * 100)
          : 100;
      const lettersHtml = currentWord
        .split('')
        .map((ch, i) => {
          const done = i < typed.length;
          const cur = i === typed.length;
          const col = done ? '#2ee877' : cur ? '#ffe382' : '#f5efe0';
          const border = cur ? 'border-bottom:3px solid #ffe382;' : '';
          return `<span style="color:${col};${border}padding:0 2px;">${escapeHtml(ch)}</span>`;
        })
        .join('');

      backdrop.innerHTML = `
        <div class="gk-panel gk-modal-compact" style="width:min(640px,94vw);gap:14px;text-align:center;">
          <div class="gk-modal-header" style="margin-bottom:0;text-align:left;">
            <div>
              <h2 class="gk-modal-title">WEAK-KEY SPARRING DRILL (${wordIdx + 1}/${drillWords.length})</h2>
              <div style="font-size:12px;color:var(--gk-muted);">${escapeHtml(biome.name)} · ${escapeHtml(layoutSpec.shortLabel)}</div>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="close">[ESC] Exit</button>
          </div>

          <div style="background:#121b26;border:2px solid #5ce1ff;border-radius:10px;padding:22px 16px;">
            <div class="gk-mono" style="font-size:38px;font-weight:900;letter-spacing:0.1em;">${lettersHtml}</div>
            <div class="gk-mono" style="margin-top:12px;display:inline-block;padding:4px 12px;border-radius:999px;background:#192c3b;border:1.5px solid #63d8ff;font-size:12px;font-weight:800;color:#d6f5ff;">
              🤚 ${escapeHtml(fingerGuide.summary)}
            </div>
          </div>

          <div class="gk-mono" style="display:flex;justify-content:space-around;font-size:12.5px;">
            <span>Accuracy: <strong style="color:${accPct >= 90 ? '#2ee877' : '#ffcf54'};">${accPct}%</strong></span>
            <span>Typos: <strong style="color:${totalTypos === 0 ? '#2ee877' : '#ff8a8a'};">${totalTypos}</strong></span>
            <span>Target: <strong style="color:#7ce8ff;">90%+ = Free Heal</strong></span>
          </div>
        </div>
      `;
    } else {
      const accPct =
        totalKeystrokes > 0
          ? Math.round(((totalKeystrokes - totalTypos) / totalKeystrokes) * 100)
          : 100;
      const elapsedMin = drillStartMs
        ? Math.max(0.03, (performance.now() - drillStartMs) / 60000)
        : 0.1;
      const wpm = Math.round((totalKeystrokes - totalTypos) / 5 / elapsedMin);

      backdrop.innerHTML = `
        <div class="gk-panel gk-modal-compact" style="width:min(640px,94vw);gap:14px;text-align:center;">
          <h2 class="gk-modal-title">${accPct >= 90 ? '★ SPARRING COMPLETE — SQUAD RESTORED!' : 'SPARRING ROUND COMPLETE'}</h2>
          <div style="background:#152532;border:2px solid ${accPct >= 90 ? '#36e883' : '#f7b538'};border-radius:8px;padding:14px;font-size:13px;font-weight:800;color:#f5efe0;">
            ${escapeHtml(summaryRewardMsg)}
          </div>
          <div class="gk-mono" style="display:flex;justify-content:space-around;font-size:13px;">
            <span>Cadence: <strong style="color:#ffd754;">${wpm} WPM</strong></span>
            <span>Accuracy: <strong style="color:${accPct >= 90 ? '#2ee877' : '#ffcf54'};">${accPct}%</strong></span>
            <span>Typos: <strong>${totalTypos}</strong></span>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="gk-btn" data-action="rerun">↻ Practice Again [R]</button>
            <button class="gk-btn" data-action="open-party">📦 Party &amp; Box</button>
            <button class="gk-btn gk-btn-primary" data-action="close">Done [ENTER]</button>
          </div>
        </div>
      `;
    }

    backdrop.querySelector('[data-action="close"]')?.addEventListener('click', cleanupAndClose);
    backdrop.querySelector('[data-action="start-drill"]')?.addEventListener('click', startNewDrill);
    backdrop.querySelector('[data-action="rerun"]')?.addEventListener('click', startNewDrill);
    backdrop.querySelector('[data-action="open-party"]')?.addEventListener('click', () => {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
      opts.onOpenPartyBox();
    });
    backdrop.querySelector('[data-action="open-coop-dojo"]')?.addEventListener('click', () => {
      if (closed || !opts.onOpenCoopDojo) return;
      closed = true;
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
      opts.onOpenCoopDojo();
    });
  };

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) cleanupAndClose();
  });

  root.appendChild(backdrop);
  render();

  return { close: cleanupAndClose };
}
