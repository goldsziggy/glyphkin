import { soundManager } from '../audio/soundManager';

export interface CreditsModalHandle {
  close: () => void;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CORE_LPC_AUTHORS =
  'Benjamin K. Smith (BenCreating), bluecarrot16, TheraHedwig, Evert, MuffinElZangano, Durrani, Pierre Vigier (pvigier), ElizaWy, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike), JaidynReiman, Mark Weyer, thecilekli, Marcel van de Steeg (MadMarcel), Joe White, Nila122';

/**
 * Opens an in-game Credits & Open-Source License Attribution modal
 * (satisfies OGA-BY 3.0 visible end-user attribution & Steam compliance).
 */
export function openCreditsModal(onClose?: () => void): CreditsModalHandle {
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Glyphkin Credits and Licenses');

  let closed = false;
  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
    onClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      soundManager.playSfx('ui_click');
      cleanup();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-shell" style="max-width:780px;">
      <div class="gk-modal-header">
        <h2 class="gk-modal-title">CREDITS &amp; OPEN LICENSES</h2>
        <button class="gk-btn gk-btn-sm" data-action="close-credits">Close (ESC)</button>
      </div>
      <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:14px;font-size:12.5px;line-height:1.5;color:#dbe7f4;">
        <div style="background:#17212e;border:1px solid #3c4f67;border-radius:7px;padding:12px 14px;">
          <div style="font-size:15px;font-weight:900;color:#ffe399;letter-spacing:0.06em;">GLYPHKIN v3.0 — THE UNBOUND ARCHIPELAGO</div>
          <div style="margin-top:4px;color:#b8c8db;">
            Standalone Typing Monster-Catcher RPG &amp; Tactical Roguelite · 560 Glyphkin · 10 Regions · 40 Playable Maps · 100% Offline Ready.
          </div>
        </div>

        <div>
          <h3 class="gk-section-heading">Character Sprites — Universal LPC Revised (OGA-BY 3.0 &amp; CC0)</h3>
          <p style="margin:6px 0;">
            All 28 playable Explorer presets, Sanctuary Keepers, Scribe Master Gym Leaders, and Apprentice Trainers are composited exclusively from permissive <strong>Universal LPC Revised</strong> layers licensed under <strong>OGA-BY 3.0</strong> or <strong>CC0</strong> (no copyleft-only layers).
          </p>
          <p style="margin:6px 0;color:#b8c8db;">
            <strong>Contributors:</strong> ${escapeHtml(CORE_LPC_AUTHORS)}.
          </p>
          <div style="font-size:11.5px;color:#9db2c8;">
            Generated from sanderfrenken/Universal-LPC-Spritesheet-Character-Generator sheet definitions. Full layer-by-layer manifest ships in <span class="gk-mono">CREDITS.md</span>.
          </div>
        </div>

        <div>
          <h3 class="gk-section-heading">Living Overworld Tile Atlas (CC0-1.0 Public Domain)</h3>
          <ul style="margin:6px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:4px;">
            <li><strong>Ninja Adventure Asset Pack</strong> (CC0-1.0) — Pixel-Boy &amp; AAA</li>
            <li><strong>16×16 Puny World</strong> (CC0-1.0) — Merchant Shade (terraced cliff &amp; path conventions)</li>
            <li><strong>Glyphkin Custom Regional Animated Props</strong> (CC0-1.0) — Glyphkin Project</li>
          </ul>
        </div>

        <div>
          <h3 class="gk-section-heading">Engine, Desktop Runtime &amp; Audio Credits</h3>
          <ul style="margin:6px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:4px;">
            <li><strong>Phaser 3</strong> (MIT License) — 2D HTML5/WebGL Game Framework</li>
            <li><strong>Tauri v2</strong> (Apache-2.0 / MIT) — Lightweight Native Desktop Wrapper (WebView2 / Steam compatible)</li>
            <li><strong>Voice Narration, Soundscapes &amp; Art Disclosure:</strong> Character voice narration, select sound effects, music tracks, and illustrated assets were created with AI-assisted tools (including ElevenLabs voice synthesis and generative illustration workflows) and hand-edited/mastered for Glyphkin.</li>
          </ul>
        </div>

        <details style="background:#141d28;border:1px solid #304157;border-radius:6px;padding:8px 12px;">
          <summary style="cursor:pointer;font-weight:700;color:#ffe399;">View Full Raw CREDITS.md Attribution Table</summary>
          <pre data-role="raw-credits" style="margin:10px 0 0;max-height:220px;overflow:auto;white-space:pre-wrap;font-size:11px;line-height:1.4;color:#bfd0e2;font-family:var(--gk-mono,monospace);">Loading CREDITS.md...</pre>
        </details>
      </div>
    </div>
  `;

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      soundManager.playSfx('ui_click');
      cleanup();
    }
  });

  backdrop.querySelector('[data-action="close-credits"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    cleanup();
  });

  // Lazily load full CREDITS.md from local bundle (100% offline relative path)
  void fetch('./CREDITS.md')
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error('missing'))))
    .then((text) => {
      if (closed) return;
      const pre = backdrop.querySelector<HTMLPreElement>('[data-role="raw-credits"]');
      if (pre) pre.textContent = text;
    })
    .catch(() => {
      if (closed) return;
      const pre = backdrop.querySelector<HTMLPreElement>('[data-role="raw-credits"]');
      if (pre) pre.textContent = 'Full attribution table is included in CREDITS.md alongside the game files.';
    });

  root.appendChild(backdrop);
  return { close: cleanup };
}
