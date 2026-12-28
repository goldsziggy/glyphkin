import type { BiomeId, PlayerSaveData } from '../types';
import type { DojoChallengeKind, DojoChallengeSnapshot } from '../multiplayer/types';
import { buildDojoDrillWords } from './DojoDrillModal';
import { computeWordWpm } from '../combat/formulas';
import { grantCopperNibs } from '../economy/economyEngine';
import { saveStore } from '../storage/saveStore';
import { soundManager } from '../audio/soundManager';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenDojoMultiplayerModalOptions {
  save: PlayerSaveData;
  biomeId: BiomeId;
  initialChallenge?: DojoChallengeSnapshot | null;
  defaultKind?: DojoChallengeKind;
  onClose: (healedSquad: boolean) => void;
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openDojoMultiplayerModal(opts: OpenDojoMultiplayerModalOptions): OverlayHandle {
  ensureOverlayStyles();
  let challenge: DojoChallengeSnapshot | null =
    opts.initialChallenge ?? multiplayerClient.getActiveDojoChallenge();
  let selectedKind: DojoChallengeKind = opts.defaultKind ?? 'sprint';
  let wordIdx = 0;
  let typed = '';
  let typos = 0;
  let startedAtMs: number | null = null;
  let totalCharsTyped = 0;
  let rewardClaimed = false;
  let healedSquad = false;
  let closed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.dataset.testid = 'mp-dojo-modal';
  (document.getElementById('hud-overlay-root') ?? document.body).appendChild(backdrop);

  const close = () => {
    if (closed) return;
    closed = true;
    unsub();
    window.removeEventListener('keydown', onKeyDown, true);
    if (challenge && challenge.phase !== 'finished') {
      multiplayerClient.leaveDojoChallenge(challenge.challengeId);
    }
    backdrop.remove();
    opts.onClose(healedSquad);
  };

  const getMyRunnerIndex = (): number => {
    if (!challenge) return -1;
    const selfId = multiplayerClient.getSelfPeerId();
    return challenge.runners.findIndex((r) => r.peerId === selfId);
  };

  const isMyTurnToType = (): boolean => {
    if (!challenge || challenge.phase !== 'active') return false;
    const myIdx = getMyRunnerIndex();
    if (myIdx < 0) return false;
    const runner = challenge.runners[myIdx];
    if (runner.finishedAtMs !== null) return false;
    if (challenge.kind === 'relay') {
      return challenge.activeRelayRunnerIndex === myIdx;
    }
    return true;
  };

  const getCurrentTargetWord = (): string => {
    if (!challenge) return '';
    if (challenge.kind === 'relay') {
      const myIdx = Math.max(0, getMyRunnerIndex());
      const offset = myIdx * challenge.relayWordsPerLeg;
      return challenge.words[(offset + wordIdx) % challenge.words.length] ?? '';
    }
    return challenge.words[wordIdx] ?? '';
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (closed) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (!isMyTurnToType() || !challenge) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    e.preventDefault();
    e.stopPropagation();

    const target = getCurrentTargetWord();
    if (!target) return;
    if (startedAtMs === null) startedAtMs = Date.now();
    const expected = target[typed.length];
    if (expected && e.key.toLowerCase() === expected.toLowerCase()) {
      typed += expected;
      totalCharsTyped += 1;
      soundManager.playSfx('key_thock', { gain: 0.7 });
      if (typed.length >= target.length) {
        wordIdx += 1;
        typed = '';
        const myRunner = challenge.runners[getMyRunnerIndex()];
        const totalWords = myRunner?.totalWords ?? challenge.words.length;
        const elapsedMs = Math.max(600, Date.now() - startedAtMs);
        const wpm = computeWordWpm(totalCharsTyped, elapsedMs);
        const finished = wordIdx >= totalWords;
        soundManager.playSfx(finished ? 'capture_fanfare' : 'combo_chime', { gain: 0.85 });
        multiplayerClient.sendDojoProgress(
          challenge.challengeId,
          wordIdx,
          typos,
          wpm,
          finished
        );
      }
    } else {
      typos += 1;
      soundManager.playSfx('typo_thud', { gain: 0.65 });
    }
    render();
  };
  window.addEventListener('keydown', onKeyDown, true);

  const claimRewardIfFinished = () => {
    if (!challenge || challenge.phase !== 'finished' || rewardClaimed) return;
    rewardClaimed = true;
    healedSquad = true;
    for (const m of opts.save.party) {
      m.currentHp = m.maxHp;
      m.inkBlotHp = 0;
    }
    const payout = challenge.kind === 'relay' && !challenge.relaySuccess ? 15 : challenge.rewardNibs;
    grantCopperNibs(opts.save, payout);
    void saveStore.save(opts.save);
  };

  const render = () => {
    const selfId = multiplayerClient.getSelfPeerId();
    const room = multiplayerClient.getRoom();

    if (!challenge) {
      backdrop.innerHTML = `
        <div class="gk-panel gk-modal-shell" style="max-width:580px;">
          <div class="gk-modal-header">
            <h2 class="gk-modal-title">🏁 SCRIBE DOJO · CO-OP TYPING CHALLENGES</h2>
            <button type="button" class="gk-btn gk-btn-sm" data-act="close">Close (ESC)</button>
          </div>
          <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:12px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <button type="button" class="gk-btn ${selectedKind === 'sprint' ? 'gk-btn-primary' : ''}" data-pick-kind="sprint" style="padding:14px;text-align:left;">
                <div style="font-weight:800;font-size:14px;">🏁 Head-to-Head Sprint</div>
                <div style="font-size:11.5px;opacity:0.86;margin-top:4px;">Race friends on the exact same seeded 10-word list! Accuracy-weighted WPM crown.</div>
              </button>
              <button type="button" class="gk-btn ${selectedKind === 'relay' ? 'gk-btn-primary' : ''}" data-pick-kind="relay" style="padding:14px;text-align:left;">
                <div style="font-weight:800;font-size:14px;">🤝 Co-Op Baton Relay</div>
                <div style="font-size:11.5px;opacity:0.86;margin-top:4px;">Chain 5-word legs back-to-back as a team to beat the Dojo timer for Nibs &amp; free heal!</div>
              </button>
            </div>
            <button type="button" class="gk-btn gk-btn-amber" style="width:100%;" data-act="create-dojo" ${!room ? 'disabled' : ''}>
              ${room ? `✨ Open ${selectedKind === 'relay' ? 'Co-Op Relay' : 'Typing Sprint'} Lobby for Room ${escapeHtml(room.roomCode)}` : 'Join a Multiplayer Room First'}
            </button>
          </div>
        </div>
      `;

      backdrop.querySelector('[data-act="close"]')?.addEventListener('click', close);
      backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-kind]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedKind = btn.dataset.pickKind === 'relay' ? 'relay' : 'sprint';
          soundManager.playSfx('ui_click');
          render();
        });
      });
      backdrop.querySelector('[data-act="create-dojo"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        const wordCount = selectedKind === 'relay' ? 20 : 10;
        const words = buildDojoDrillWords(opts.save, opts.biomeId, wordCount);
        const targetMs = selectedKind === 'relay' ? 75_000 : 90_000;
        multiplayerClient.startDojoChallenge(selectedKind, opts.biomeId, words, targetMs);
      });
      return;
    }

    const myIdx = getMyRunnerIndex();
    const isStarter = challenge.runners[0]?.peerId === selfId;
    const canType = isMyTurnToType();
    const targetWord = getCurrentTargetWord();

    const sortedRunners =
      challenge.phase === 'finished'
        ? [...challenge.runners].sort((a, b) => b.score - a.score)
        : challenge.runners;

    const lanesHtml = sortedRunners
      .map((r, rankIdx) => {
        const pct = Math.round((r.wordsCompleted / Math.max(1, r.totalWords)) * 100);
        const hasBaton =
          challenge?.kind === 'relay' &&
          challenge.phase === 'active' &&
          challenge.runners[challenge.activeRelayRunnerIndex]?.peerId === r.peerId;
        return `
          <div style="padding:8px 10px;border-radius:8px;background:rgba(12,21,34,0.9);border:1.5px solid ${hasBaton ? '#ffd754' : r.peerId === selfId ? '#63d8ff' : 'rgba(114,158,212,0.35)'};">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;">
              <span>${challenge?.phase === 'finished' ? `#${rankIdx + 1} ` : ''}${hasBaton ? '🔥 BATON · ' : ''}${escapeHtml(r.peerName)} ${r.peerId === selfId ? '(You)' : ''}</span>
              <span class="gk-mono" style="color:#ffd754;">${r.wordsCompleted}/${r.totalWords} · ${Math.round(r.wpm)} WPM · ${r.accuracyPct}% Acc</span>
            </div>
            <div style="height:8px;background:rgba(255,255,255,0.12);border-radius:999px;overflow:hidden;margin-top:5px;">
              <div style="height:100%;width:${pct}%;background:${r.finishedAtMs !== null ? '#4ade80' : '#63d8ff'};transition:width 0.14s;"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const centerHtml =
      challenge.phase === 'lobby'
        ? `
          <div style="text-align:center;padding:12px;border-radius:9px;background:rgba(16,32,50,0.9);border:1px solid rgba(99,216,255,0.4);">
            <div style="font-size:14px;font-weight:800;color:#7ef7ff;">
              Waiting for Scribes (${challenge.runners.length} joined)
            </div>
            <div style="font-size:12px;color:#c7dcf2;margin-top:4px;">
              Friends in your room received a "Join Dojo" banner!
            </div>
            ${
              isStarter
                ? `<button type="button" class="gk-btn gk-btn-primary" style="margin-top:10px;" data-act="begin-dojo">▶ Start ${challenge.kind === 'relay' ? 'Co-Op Relay' : 'Typing Sprint'}!</button>`
                : `<div class="gk-mono" style="font-size:11.5px;color:#ffd754;margin-top:8px;">Waiting for ${escapeHtml(challenge.runners[0]?.peerName ?? 'host')} to start...</div>`
            }
          </div>
        `
        : challenge.phase === 'countdown'
          ? `<div style="text-align:center;font-size:30px;font-weight:900;color:#ffd754;padding:18px;">READY... ${Math.max(1, Math.ceil(challenge.countdownMs / 1000))}</div>`
          : challenge.phase === 'active'
            ? canType
              ? `
                <div style="text-align:center;padding:14px;border-radius:10px;background:rgba(10,18,30,0.94);border:2px solid #4ade80;">
                  <div class="gk-mono" style="font-size:11.5px;color:#7ef7ff;">
                    WORD ${wordIdx + 1}/${challenge.runners[myIdx]?.totalWords ?? challenge.words.length} · TIME ${(challenge.elapsedMs / 1000).toFixed(1)}s
                  </div>
                  <div class="gk-mono" style="font-size:32px;font-weight:900;letter-spacing:0.08em;margin-top:6px;">
                    <span style="color:#4ade80;">${escapeHtml(typed)}</span><span style="color:#f8fafc;">${escapeHtml(targetWord.slice(typed.length))}</span>
                  </div>
                </div>
              `
              : `
                <div style="text-align:center;padding:14px;border-radius:10px;background:rgba(15,24,38,0.9);border:1.5px solid #ffd754;color:#ffe69c;">
                  ${
                    challenge.kind === 'relay'
                      ? `⏳ Cheering on ${escapeHtml(challenge.runners[challenge.activeRelayRunnerIndex]?.peerName ?? 'teammate')}! Get ready for the baton!`
                      : '✅ Finished! Cheering on the rest of your room...'
                  }
                </div>
              `
            : `
              <div style="text-align:center;padding:14px;border-radius:10px;background:rgba(18,52,36,0.92);border:2px solid #4ade80;">
                <div style="font-size:17px;font-weight:900;color:#d6ffe3;">
                  ${
                    challenge.kind === 'relay'
                      ? challenge.relaySuccess
                        ? `🏆 RELAY CLEARED IN ${(challenge.elapsedMs / 1000).toFixed(1)}s!`
                        : '⏱️ RELAY TIME EXPIRED — Great Practice!'
                      : `🏆 SPRINT WINNER: ${escapeHtml(sortedRunners[0]?.peerName ?? 'Scribe')}!`
                  }
                </div>
                <div style="font-size:12.5px;color:#c7f7d8;margin-top:4px;">
                  Full squad healed &amp; purified FREE + Copper Nibs stipend awarded!
                </div>
              </div>
            `;

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:680px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">🏁 SCRIBE DOJO · ${challenge.kind === 'relay' ? 'CO-OP BATON RELAY' : 'TYPING SPRINT'}</h2>
            <div class="gk-mono" style="font-size:11px;color:#9cc2e8;">
              Seed #${challenge.seed} · Target ${(challenge.targetTimeMs / 1000).toFixed(0)}s · Elapsed ${(challenge.elapsedMs / 1000).toFixed(1)}s
            </div>
          </div>
          <button type="button" class="gk-btn gk-btn-sm" data-act="close">Close (ESC)</button>
        </div>
        <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:12px;">
          ${centerHtml}
          <div style="display:flex;flex-direction:column;gap:7px;">${lanesHtml}</div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="close"]')?.addEventListener('click', close);
    backdrop.querySelector('[data-act="begin-dojo"]')?.addEventListener('click', () => {
      if (!challenge) return;
      soundManager.playSfx('ui_click');
      multiplayerClient.beginDojoChallenge(challenge.challengeId);
    });
  };

  const unsub = multiplayerClient.onDojoChallengeUpdate((next) => {
    if (closed) return;
    challenge = next;
    if (next.phase === 'finished') claimRewardIfFinished();
    render();
  });

  render();
  return { close };
}
