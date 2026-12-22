import Phaser from 'phaser';
import type { ElementType, MonsterDefinition, PlayerSaveData } from '../types';
import { contentRegistry } from '../data/registry';
import { createNewSave, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles } from '../ui/Overlays';

interface ManualPage {
  title: string;
  body: string;
  voClip: string;
}

const FALLBACK_MANUAL_PAGES: ManualPage[] = [
  {
    title: 'Welcome to Home-Row Meadows',
    body: 'Glyphkin are living creatures forged from letters and words. Rest your index fingers on F and J, explore with WASD or Arrow keys, and walk up to visible wild Glyphkin to begin an Active Typing Battle!',
    voClip: 'manual_p1',
  },
  {
    title: 'Type to Cast & Parry',
    body: 'In battle, your keyboard is your sole controller. Type any of the three glowing word cards to strike—no menus or mouse clicks needed! When the crimson Parry bar flashes, type the parry word quickly to deflect damage and gain +20% Flow.',
    voClip: 'manual_p2',
  },
  {
    title: 'Soul-Binding & Pristine Bonds',
    body: 'Lower a wild Glyphkin to 30% HP or less, then type CATCH to begin the 3-word Soul-Binding ritual inside the shrinking ring. Finish all three words with zero typos to forge a shimmering Pristine Bond (+5% Speed)!',
    voClip: 'manual_p3',
  },
  {
    title: 'Scribe Dojo & Scribe Master Typorex',
    body: 'Visit the Scribe Dojo cottage anytime and press SPACE to heal your party to 100% HP and swap Reserve Box partners. Catch 3 wild Glyphkin (4 total in your Lexidex) or win 5 battles to unlock the Northeast Gate and challenge Scribe Master Typorex!',
    voClip: 'manual_p4',
  },
];

const ELEMENT_PILL: Record<ElementType, { bg: string; border: string; text: string }> = {
  Ember: { bg: '#682414', border: '#ff7b3b', text: '#ffd3b6' },
  Tide: { bg: '#153b63', border: '#48b3ff', text: '#c2ecff' },
  Volt: { bg: '#5a450c', border: '#ffd43b', text: '#fff3b8' },
  Terra: { bg: '#1f4a21', border: '#65c957', text: '#cbf5c2' },
  Gloom: { bg: '#321f63', border: '#9c7cff', text: '#dfd3ff' },
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeVoClip(raw: unknown, pageIndex: number): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim();
    const file = trimmed.split('/').pop() ?? trimmed;
    return file.replace(/\.(ogg|mp3|wav)$/i, '');
  }
  return `manual_p${pageIndex + 1}`;
}

function parseManualJson(raw: unknown): ManualPage[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.pages)) {
      list = obj.pages;
    } else if (Array.isArray(obj.sections)) {
      list = obj.sections;
    }
  }

  const parsed: ManualPage[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = String(rec.title ?? rec.heading ?? `Page ${i + 1}`);
    const body = String(rec.body ?? rec.text ?? rec.content ?? rec.script ?? '');
    const voClip = normalizeVoClip(rec.voClip ?? rec.vo ?? rec.audio ?? rec.clipId, i);
    if (body.trim()) {
      parsed.push({ title, body, voClip });
    }
  }

  return parsed.length > 0 ? parsed : FALLBACK_MANUAL_PAGES;
}

function ensureTitleStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById('gk-title-css')) return;

  const style = document.createElement('style');
  style.id = 'gk-title-css';
  style.textContent = `
    .gk-title-root {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      pointer-events: auto;
      z-index: 30;
    }
    .gk-title-layout {
      width: min(940px, 94vw);
      display: grid;
      grid-template-columns: 270px 1fr;
      gap: 22px;
      align-items: center;
    }
    @media (max-width: 760px) {
      .gk-title-layout {
        grid-template-columns: 1fr;
        max-width: 520px;
      }
      .gk-cover-column {
        display: none;
      }
    }
    .gk-cover-frame {
      padding: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .gk-cover-art {
      width: 244px;
      aspect-ratio: 2 / 3;
      border-radius: 5px;
      border: 2px solid var(--gk-charcoal);
      background: linear-gradient(180deg, #3c6e8f 0%, #6ba854 68%, #d4b072 100%);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .gk-cover-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gk-crest-panel {
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .gk-logo-title {
      margin: 0;
      font-size: 46px;
      line-height: 1;
      font-weight: 900;
      letter-spacing: 0.12em;
      color: #ffe399;
      text-shadow:
        0 3px 0 #704917,
        0 6px 0 #12171f;
    }
    .gk-logo-sub {
      margin-top: 6px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--gk-emerald);
    }
    .gk-continue-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
      padding: 10px 14px;
    }
    .gk-starter-shell {
      width: min(940px, 95vw);
      max-height: 92vh;
      overflow-y: auto;
      padding: 20px 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .gk-starter-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }
    @media (max-width: 760px) {
      .gk-starter-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-starter-card {
      background: linear-gradient(180deg, #243143 0%, #19222f 100%);
      border: 3px solid #596c84;
      box-shadow: inset 0 0 0 2px var(--gk-charcoal), 0 4px 0 rgba(12, 16, 22, 0.72);
      border-radius: 8px;
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      text-align: center;
      color: var(--gk-ivory);
      transition: transform 110ms ease, border-color 140ms ease;
    }
    .gk-starter-card:hover {
      transform: translateY(-2px);
      border-color: var(--gk-brass-light);
    }
    .gk-starter-card.selected {
      border-color: var(--gk-emerald);
      background: linear-gradient(180deg, #27404a 0%, #1a2a33 100%);
      box-shadow:
        inset 0 0 0 2px var(--gk-charcoal),
        0 0 0 2px rgba(46, 232, 119, 0.3),
        0 4px 0 rgba(12, 16, 22, 0.8);
    }
    .gk-starter-stage {
      width: 112px;
      height: 112px;
      border-radius: 8px;
      background: radial-gradient(circle at 50% 68%, rgba(255, 235, 173, 0.24), #131b26 75%);
      border: 2px solid #445770;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .gk-starter-card.selected .gk-starter-stage {
      border-color: var(--gk-emerald);
    }
    .gk-starter-canvas {
      width: 96px;
      height: 96px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .gk-toggle-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      background: #17212e;
      border: 2px solid #42556d;
      border-radius: 7px;
      padding: 10px 14px;
    }
    .gk-toggle-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      cursor: pointer;
      color: var(--gk-ivory);
    }
  `;
  document.head.appendChild(style);
}

interface FloatingRune {
  text: Phaser.GameObjects.Text;
  baseY: number;
  phase: number;
  speed: number;
}

interface SunMote {
  dot: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  phase: number;
}

export class TitleScene extends Phaser.Scene {
  private overlayEl: HTMLDivElement | null = null;
  private existingSave: PlayerSaveData | null = null;
  private viewMode: 'main' | 'starter' = 'main';
  private selectedStarterId = 'gk_001';
  private cozyMode = false;
  private adaptiveTempo = true;
  private manualOpen = false;
  private manualPages: ManualPage[] = FALLBACK_MANUAL_PAGES;
  private manualPageIdx = 0;
  private manualLoaded = false;

  private floatingRunes: FloatingRune[] = [];
  private sunMotes: SunMote[] = [];
  private spriteAnimTimer: number | null = null;
  private spriteAnimTick = 0;
  private spriteCanvases = new Map<
    string,
    { canvas: HTMLCanvasElement; atlasImg: HTMLImageElement | null; iconImg: HTMLImageElement | null }
  >();
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private cleanedUp = false;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    this.cleanedUp = false;
    this.viewMode = 'main';
    this.manualOpen = false;
    this.selectedStarterId = 'gk_001';
    this.cozyMode = false;
    this.adaptiveTempo = true;

    gameRuntime.setScreen('title');
    ensureTitleStyles();
    this.buildSunlitAtmosphere();
    void soundManager.playMusic('title_dojo');

    const root = document.getElementById('hud-overlay-root') ?? document.body;
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'gk-title-root';
    root.appendChild(this.overlayEl);

    this.keydownHandler = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.keydownHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.renderDom();

    // Load IndexedDB save asynchronously and refresh Continue button cleanly
    void saveStore.loadSave().then((save) => {
      if (this.cleanedUp) return;
      this.existingSave = save && save.party.length > 0 ? save : null;
      if (this.existingSave) {
        soundManager.setMuted(this.existingSave.settings.muted);
        soundManager.setVolume(this.existingSave.settings.masterVolume);
      }
      this.renderDom();
    });
  }

  private buildSunlitAtmosphere(): void {
    const { width, height } = this.scale;
    this.floatingRunes = [];
    this.sunMotes = [];

    const bg = this.add.graphics();
    // Warm sunlit sky-to-horizon gradient bands
    const bands = [
      { color: 0x4f93c9, y: 0, h: height * 0.24 },
      { color: 0x73b6d9, y: height * 0.24, h: height * 0.18 },
      { color: 0xb6dba6, y: height * 0.42, h: height * 0.14 },
      { color: 0xf4dc96, y: height * 0.52, h: height * 0.1 },
    ];
    for (const b of bands) {
      bg.fillStyle(b.color, 1);
      bg.fillRect(0, b.y, width, b.h + 2);
    }

    // Soft warm sun glow behind distant rolling hills
    bg.fillStyle(0xfff1b8, 0.42);
    bg.fillCircle(width * 0.72, height * 0.34, Math.min(width, height) * 0.24);
    bg.fillStyle(0xfff8d6, 0.55);
    bg.fillCircle(width * 0.72, height * 0.34, Math.min(width, height) * 0.12);

    // Distant rolling meadow hills
    bg.fillStyle(0x5e9c47, 1);
    bg.fillEllipse(width * 0.2, height * 0.72, width * 0.72, height * 0.44);
    bg.fillEllipse(width * 0.82, height * 0.74, width * 0.68, height * 0.46);

    // Foreground sunlit Home-Row grassland
    bg.fillStyle(0x74b046, 1);
    bg.fillEllipse(width * 0.52, height * 0.9, width * 1.18, height * 0.48);

    // Winding dirt path silhouette
    bg.fillStyle(0xd5b37c, 0.85);
    bg.fillEllipse(width * 0.5, height * 0.94, width * 0.52, height * 0.18);

    // Subtle floating Home-Row rune keycaps across the sky
    const glyphs = ['A', 'S', 'D', 'F', 'J', 'K', 'L', ';'];
    glyphs.forEach((ch, i) => {
      const gx = ((i + 0.6) / glyphs.length) * width;
      const gy = height * (0.14 + (i % 3) * 0.08);
      const txt = this.add
        .text(gx, gy, ch, {
          fontFamily: 'Cascadia Mono, Consolas, monospace',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#fff3c4',
          stroke: '#2b3d28',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setAlpha(0.32);
      this.floatingRunes.push({
        text: txt,
        baseY: gy,
        phase: i * 0.85,
        speed: 1.1 + (i % 3) * 0.25,
      });
    });

    // Warm sunlit pollen / dust motes
    for (let i = 0; i < 24; i++) {
      const dot = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(2, 4),
        0xfff3b0,
        0.48
      );
      this.sunMotes.push({
        dot,
        vx: Phaser.Math.FloatBetween(6, 18),
        vy: Phaser.Math.FloatBetween(-12, -4),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;
    const t = time / 1000;
    const { width, height } = this.scale;

    for (const r of this.floatingRunes) {
      r.text.y = r.baseY + Math.sin(t * r.speed + r.phase) * 9;
    }
    for (const m of this.sunMotes) {
      m.dot.x += m.vx * dt;
      m.dot.y += m.vy * dt;
      m.dot.alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
      if (m.dot.x > width + 10) m.dot.x = -10;
      if (m.dot.y < -10) m.dot.y = height + 10;
    }
  }

  private getStarters(): MonsterDefinition[] {
    const starters = contentRegistry.listStarters();
    if (starters.length >= 3) return starters.slice(0, 3);
    const ids = ['gk_001', 'gk_004', 'gk_007'];
    return ids
      .map((id) => contentRegistry.getMonster(id))
      .filter((m): m is MonsterDefinition => Boolean(m));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.cleanedUp) return;

    if (this.manualOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeManual();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.setManualPage(this.manualPageIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.setManualPage(this.manualPageIdx - 1);
      }
      return;
    }

    if (this.viewMode === 'starter') {
      const starters = this.getStarters();
      const idx = Math.max(
        0,
        starters.findIndex((s) => s.id === this.selectedStarterId)
      );
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const next = starters[(idx + 1) % starters.length];
        if (next) this.selectStarter(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const prev = starters[(idx + starters.length - 1) % starters.length];
        if (prev) this.selectStarter(prev.id);
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        const chosen = starters[Number(e.key) - 1];
        if (chosen) this.selectStarter(chosen.id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void this.beginNewAdventure();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.viewMode = 'main';
        this.stopStarterCanvasTimer();
        soundManager.playSfx('ui_click');
        this.renderDom();
      }
    }
  }

  private selectStarter(monsterId: string): void {
    this.selectedStarterId = monsterId;
    const def = contentRegistry.getMonster(monsterId);
    soundManager.playSfx('ui_click');
    soundManager.playCry(monsterId, def?.cryUrl);
    this.updateStarterSelectionDom();
  }

  private async continueAdventure(): Promise<void> {
    if (!this.existingSave) return;
    soundManager.playSfx('door_open');
    gameRuntime.setSave(this.existingSave);
    await saveStore.save(this.existingSave);
    this.scene.start('OverworldScene');
  }

  private async beginNewAdventure(): Promise<void> {
    const starter =
      contentRegistry.getMonster(this.selectedStarterId) ??
      this.getStarters()[0] ??
      contentRegistry.listMonsters()[0];
    if (!starter) return;

    const newSave = createNewSave(starter, {
      playerName: 'Scribe',
      cozyMode: this.cozyMode,
      adaptiveTempo: this.adaptiveTempo,
    });

    soundManager.setMuted(newSave.settings.muted);
    soundManager.setVolume(newSave.settings.masterVolume);
    soundManager.playSfx('door_open');
    gameRuntime.setSave(newSave);
    await saveStore.save(newSave);
    this.scene.start('OverworldScene');
  }

  private async openManual(): Promise<void> {
    soundManager.playSfx('ui_click');
    this.manualOpen = true;
    this.manualPageIdx = 0;

    if (!this.manualLoaded) {
      this.manualLoaded = true;
      try {
        const res = await fetch('./manual.json');
        if (res.ok) {
          const json: unknown = await res.json();
          this.manualPages = parseManualJson(json);
        }
      } catch {
        this.manualPages = FALLBACK_MANUAL_PAGES;
      }
    }

    if (this.cleanedUp) return;
    this.renderDom();
    const first = this.manualPages[0];
    if (first) {
      void soundManager.playVo(first.voClip);
    }
  }

  private setManualPage(nextIdx: number): void {
    const clamped = Math.max(0, Math.min(this.manualPages.length - 1, nextIdx));
    if (clamped === this.manualPageIdx) return;
    this.manualPageIdx = clamped;
    soundManager.playSfx('ui_click');
    this.renderDom();
    const page = this.manualPages[this.manualPageIdx];
    if (page) {
      void soundManager.playVo(page.voClip);
    }
  }

  private closeManual(): void {
    this.manualOpen = false;
    soundManager.stopVo();
    soundManager.playSfx('ui_click');
    this.renderDom();
  }

  private stopStarterCanvasTimer(): void {
    if (this.spriteAnimTimer !== null) {
      window.clearInterval(this.spriteAnimTimer);
      this.spriteAnimTimer = null;
    }
    this.spriteCanvases.clear();
  }

  private drawStarterPreviewFrame(monsterId: string): void {
    const entry = this.spriteCanvases.get(monsterId);
    if (!entry) return;
    const { canvas, atlasImg, iconImg } = entry;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    const isSelected = monsterId === this.selectedStarterId;
    const bounceOffset = isSelected && this.spriteAnimTick % 2 === 1 ? -4 : 0;

    if (atlasImg && atlasImg.complete && atlasImg.naturalWidth >= 128) {
      // Compiled atlas layout: 136x136 with 2px padding (idle: 2,2; happy: 70,70)
      const pad = atlasImg.naturalWidth >= 136 ? 2 : 0;
      const cell = 64;
      const useHappy = isSelected && this.spriteAnimTick % 4 >= 2;
      const sx = useHappy ? pad * 3 + cell : pad;
      const sy = useHappy ? pad * 3 + cell : pad;
      ctx.drawImage(atlasImg, sx, sy, cell, cell, 0, bounceOffset, 64, 64);
      return;
    }

    if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
      ctx.drawImage(iconImg, 8, 8 + bounceOffset, 48, 48);
    }
  }

  private hydrateStarterCanvases(): void {
    this.stopStarterCanvasTimer();
    if (!this.overlayEl) return;

    const starters = this.getStarters();
    for (const s of starters) {
      const canvas = this.overlayEl.querySelector<HTMLCanvasElement>(
        `canvas[data-starter-canvas="${s.id}"]`
      );
      if (!canvas) continue;

      const entry: {
        canvas: HTMLCanvasElement;
        atlasImg: HTMLImageElement | null;
        iconImg: HTMLImageElement | null;
      } = {
        canvas,
        atlasImg: null,
        iconImg: null,
      };
      this.spriteCanvases.set(s.id, entry);

      const atlasImg = new Image();
      atlasImg.onload = () => {
        entry.atlasImg = atlasImg;
        this.drawStarterPreviewFrame(s.id);
      };
      atlasImg.onerror = () => {
        const iconImg = new Image();
        iconImg.onload = () => {
          entry.iconImg = iconImg;
          this.drawStarterPreviewFrame(s.id);
        };
        iconImg.src = s.iconUrl || `./assets/icons/${s.id}.webp`;
      };
      atlasImg.src = s.spriteUrl || `./assets/monsters/${s.id}.webp`;
    }

    this.spriteAnimTick = 0;
    this.spriteAnimTimer = window.setInterval(() => {
      this.spriteAnimTick += 1;
      for (const id of this.spriteCanvases.keys()) {
        this.drawStarterPreviewFrame(id);
      }
    }, 340);
  }

  private updateStarterSelectionDom(): void {
    if (!this.overlayEl) return;
    this.overlayEl.querySelectorAll<HTMLElement>('[data-starter-card]').forEach((card) => {
      const id = card.dataset.starterCard;
      card.classList.toggle('selected', id === this.selectedStarterId);
    });
    const def = contentRegistry.getMonster(this.selectedStarterId);
    const beginBtn = this.overlayEl.querySelector<HTMLButtonElement>('[data-action="begin-adventure"]');
    if (beginBtn && def) {
      beginBtn.textContent = `Begin Adventure with ${def.name}`;
    }
    for (const id of this.spriteCanvases.keys()) {
      this.drawStarterPreviewFrame(id);
    }
  }

  private renderMainView(): string {
    const save = this.existingSave;
    const lead = save?.party[0];
    const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : null;
    const caughtCount = save ? saveStore.getCaughtCount(save) : 0;
    const totalDex = Math.max(120, contentRegistry.listMonsters().length);

    const continueHtml =
      save && lead
        ? `
          <button class="gk-btn gk-btn-primary gk-continue-btn" data-action="continue">
            <div class="gk-icon-box" style="width:46px;height:46px;border-color:#7ee39b;">
              <img
                src="${escapeHtml(leadDef?.iconUrl || `./assets/icons/${lead.monsterId}.webp`)}"
                alt="${escapeHtml(leadDef?.name ?? lead.monsterId)}"
                class="gk-pixel"
                style="width:42px;height:42px;"
                onerror="this.style.display='none';"
              />
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:15px;font-weight:800;letter-spacing:0.05em;">CONTINUE ADVENTURE</div>
              <div class="gk-mono" style="font-size:12px;color:#d6ffe3;margin-top:2px;">
                ${escapeHtml(leadDef?.name ?? lead.monsterId)} · Lv.${lead.level} · Lexidex ${caughtCount}/${totalDex}
                ${save.flags.homeRowSeal ? ' · ★ Seal' : ''}
              </div>
            </div>
          </button>
        `
        : '';

    return `
      <div class="gk-title-layout">
        <div class="gk-panel gk-cover-frame gk-cover-column">
          <div class="gk-cover-art">
            <img
              src="./assets/cover_2x3.webp"
              alt="Glyphkin Cover Art"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"
            />
            <div style="display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;text-align:center;width:100%;height:100%;">
              <div style="font-size:22px;font-weight:900;letter-spacing:0.12em;color:#fff3c4;text-shadow:0 2px 0 #12171f;">GLYPHKIN</div>
              <div style="display:flex;gap:8px;align-items:flex-end;">
                <img src="./assets/icons/gk_001.webp" alt="Ashkit" class="gk-pixel" style="width:56px;height:56px;" />
                <img src="./assets/icons/gk_004.webp" alt="Flaskit" class="gk-pixel" style="width:62px;height:62px;" />
                <img src="./assets/icons/gk_007.webp" alt="Pebblin" class="gk-pixel" style="width:56px;height:56px;" />
              </div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:#18242e;background:rgba(255,245,214,0.85);padding:4px 10px;border-radius:4px;">HOME-ROW MEADOWS EDITION</div>
            </div>
          </div>
          <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);letter-spacing:0.06em;">
            HOME-ROW MEADOWS · 120 LEXIDEX
          </div>
        </div>

        <div class="gk-panel gk-crest-panel">
          <div>
            <h1 class="gk-logo-title">GLYPHKIN</h1>
            <div class="gk-logo-sub">Typing Monster-Catcher RPG</div>
            <p style="margin:10px 0 0;font-size:13.5px;line-height:1.5;color:#d6e1ee;">
              Roam sunlit Home-Row Meadows, cast elemental words without touching the mouse, parry attacks, and capture wild Glyphkin with clean touch typing.
            </p>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${continueHtml}
            <button class="gk-btn ${save ? 'gk-btn-amber' : 'gk-btn-primary'}" style="padding:12px 18px;font-size:15px;" data-action="new-adventure">
              ${save ? 'NEW ADVENTURE (PICK STARTER)' : 'NEW ADVENTURE'}
            </button>
            <button class="gk-btn" style="padding:10px 18px;font-size:13.5px;" data-action="open-manual">
              Manual (Read-Aloud)
            </button>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid rgba(184,138,74,0.35);font-size:12px;color:var(--gk-muted);">
            <span>
              <span class="gk-keycap">W</span>
              <span class="gk-keycap">A</span>
              <span class="gk-keycap">S</span>
              <span class="gk-keycap">D</span> Move ·
              <span class="gk-keycap">SPACE</span> Interact
            </span>
            <span class="gk-mono">100% Standalone · Offline Save</span>
          </div>
        </div>
      </div>
    `;
  }

  private renderStarterView(): string {
    const starters = this.getStarters();
    const selectedDef =
      starters.find((s) => s.id === this.selectedStarterId) ?? starters[0];

    const cardsHtml = starters
      .map((s) => {
        const isSelected = s.id === this.selectedStarterId;
        const pill = ELEMENT_PILL[s.element] ?? ELEMENT_PILL.Ember;
        const stats: Array<[string, number]> = [
          ['HP', s.baseStats.hp],
          ['ATK', s.baseStats.atk],
          ['DEF', s.baseStats.def],
          ['SPD', s.baseStats.spd],
        ];

        return `
          <div
            class="gk-starter-card ${isSelected ? 'selected' : ''}"
            data-starter-card="${escapeHtml(s.id)}"
            role="button"
            tabindex="0"
          >
            <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
              <span class="gk-mono" style="font-size:11px;color:var(--gk-muted);">#${String(
                s.dexNumber
              ).padStart(3, '0')}</span>
              <span class="gk-el-badge" style="background:${pill.bg};border-color:${pill.border};color:${pill.text};">${escapeHtml(
          s.element
        )}</span>
              <span class="gk-keycap" style="min-width:22px;height:22px;font-size:11px;">${escapeHtml(
                s.glyph
              )}</span>
            </div>

            <div class="gk-starter-stage">
              <canvas
                class="gk-starter-canvas"
                width="64"
                height="64"
                data-starter-canvas="${escapeHtml(s.id)}"
              ></canvas>
            </div>

            <div>
              <div style="font-size:18px;font-weight:800;letter-spacing:0.04em;">${escapeHtml(
                s.name
              )}</div>
              <div class="gk-mono" style="font-size:11px;color:var(--gk-brass-light);">Word: "${escapeHtml(
                s.baseWord
              )}"</div>
            </div>

            <p style="margin:0;font-size:12px;line-height:1.4;color:#cad8e8;min-height:46px;">
              ${escapeHtml(s.description)}
            </p>

            <div style="width:100%;display:flex;flex-direction:column;gap:4px;margin-top:auto;">
              ${stats
                .map(
                  ([lbl, val]) => `
                  <div class="gk-stat-row" style="font-size:11px;">
                    <span class="gk-mono" style="text-align:left;color:var(--gk-muted);">${lbl}</span>
                    <div class="gk-stat-bar-bg">
                      <div class="gk-stat-bar-fill" style="width:${Math.min(
                        100,
                        Math.round((val / 80) * 100)
                      )}%;"></div>
                    </div>
                    <span class="gk-mono" style="text-align:right;font-weight:700;">${val}</span>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="gk-panel gk-starter-shell">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 class="gk-modal-title" style="font-size:22px;">CHOOSE YOUR STARTER GLYPHKIN</h2>
            <div style="font-size:12.5px;color:var(--gk-muted);margin-top:2px;">
              Click a partner to hear its cry, then press Begin Adventure!
            </div>
          </div>
          <button class="gk-btn gk-btn-sm" data-action="back-main">Back</button>
        </div>

        <div class="gk-starter-grid">${cardsHtml}</div>

        <div class="gk-toggle-bar">
          <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;">
            <label class="gk-toggle-label">
              <input type="checkbox" id="gk-opt-cozy" ${
                this.cozyMode ? 'checked' : ''
              } style="width:17px;height:17px;accent-color:var(--gk-emerald);" />
              <span><strong>Cozy Mode</strong> <span style="color:var(--gk-muted);font-size:12px;">(Relaxed, no ATB timer)</span></span>
            </label>
            <label class="gk-toggle-label">
              <input type="checkbox" id="gk-opt-adaptive" ${
                this.adaptiveTempo ? 'checked' : ''
              } style="width:17px;height:17px;accent-color:var(--gk-emerald);" />
              <span><strong>Adaptive Tempo</strong> <span style="color:var(--gk-muted);font-size:12px;">(Scales to your WPM)</span></span>
            </label>
          </div>

          <button class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:15px;" data-action="begin-adventure">
            Begin Adventure with ${escapeHtml(selectedDef?.name ?? 'Ashkit')}
          </button>
        </div>
      </div>
    `;
  }

  private renderManualModal(): string {
    if (!this.manualOpen) return '';
    const page = this.manualPages[this.manualPageIdx] ?? FALLBACK_MANUAL_PAGES[0];
    const isFirst = this.manualPageIdx <= 0;
    const isLast = this.manualPageIdx >= this.manualPages.length - 1;

    return `
      <div class="gk-modal-backdrop" data-action="manual-backdrop">
        <div class="gk-panel gk-modal-compact" style="gap:14px;">
          <div class="gk-modal-header" style="margin-bottom:0;">
            <div>
              <h2 class="gk-modal-title">SCRIBE FIELD MANUAL</h2>
              <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);">
                Page ${this.manualPageIdx + 1} of ${this.manualPages.length}
              </div>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="manual-close">Close</button>
          </div>

          <div style="background:#182331;border:1px solid #445a73;border-radius:7px;padding:14px 16px;">
            <h3 style="margin:0 0 8px;font-size:17px;color:var(--gk-emerald);">${escapeHtml(
              page.title
            )}</h3>
            <p style="margin:0;font-size:14px;line-height:1.6;color:var(--gk-ivory);">${escapeHtml(
              page.body
            )}</p>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;">
              <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="manual-play-vo">Read Aloud</button>
              <button class="gk-btn gk-btn-sm" data-action="manual-stop-vo">Stop Audio</button>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="gk-btn gk-btn-sm" data-action="manual-prev" ${
                isFirst ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''
              }>Prev</button>
              <button class="gk-btn gk-btn-sm gk-btn-primary" data-action="manual-next" ${
                isLast ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''
              }>Next</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderDom(): void {
    if (!this.overlayEl || this.cleanedUp) return;

    const mainHtml =
      this.viewMode === 'main' ? this.renderMainView() : this.renderStarterView();

    this.overlayEl.innerHTML = mainHtml + this.renderManualModal();

    if (this.viewMode === 'main') {
      this.stopStarterCanvasTimer();
      this.overlayEl.querySelector('[data-action="continue"]')?.addEventListener('click', () => {
        void this.continueAdventure();
      });
      this.overlayEl
        .querySelector('[data-action="new-adventure"]')
        ?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          this.viewMode = 'starter';
          this.renderDom();
          // Play initial selected starter cry to immediately delight the player
          const def = contentRegistry.getMonster(this.selectedStarterId);
          soundManager.playCry(this.selectedStarterId, def?.cryUrl);
        });
      this.overlayEl.querySelector('[data-action="open-manual"]')?.addEventListener('click', () => {
        void this.openManual();
      });
    } else {
      this.hydrateStarterCanvases();
      this.overlayEl.querySelector('[data-action="back-main"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.viewMode = 'main';
        this.stopStarterCanvasTimer();
        this.renderDom();
      });

      this.overlayEl.querySelectorAll<HTMLElement>('[data-starter-card]').forEach((card) => {
        const id = card.dataset.starterCard;
        if (!id) return;
        card.addEventListener('click', () => this.selectStarter(id));
        card.addEventListener('dblclick', () => {
          this.selectedStarterId = id;
          void this.beginNewAdventure();
        });
      });

      const cozyInput = this.overlayEl.querySelector<HTMLInputElement>('#gk-opt-cozy');
      cozyInput?.addEventListener('change', () => {
        this.cozyMode = cozyInput.checked;
        soundManager.playSfx('ui_click');
      });

      const adaptiveInput = this.overlayEl.querySelector<HTMLInputElement>('#gk-opt-adaptive');
      adaptiveInput?.addEventListener('change', () => {
        this.adaptiveTempo = adaptiveInput.checked;
        soundManager.playSfx('ui_click');
      });

      this.overlayEl
        .querySelector('[data-action="begin-adventure"]')
        ?.addEventListener('click', () => {
          void this.beginNewAdventure();
        });
    }

    if (this.manualOpen) {
      this.overlayEl.querySelector('[data-action="manual-close"]')?.addEventListener('click', () => {
        this.closeManual();
      });
      this.overlayEl
        .querySelector('[data-action="manual-backdrop"]')
        ?.addEventListener('pointerdown', (e) => {
          if (e.target === e.currentTarget) {
            this.closeManual();
          }
        });
      this.overlayEl
        .querySelector('[data-action="manual-play-vo"]')
        ?.addEventListener('click', () => {
          const page = this.manualPages[this.manualPageIdx];
          if (page) void soundManager.playVo(page.voClip);
        });
      this.overlayEl
        .querySelector('[data-action="manual-stop-vo"]')
        ?.addEventListener('click', () => {
          soundManager.stopVo();
        });
      this.overlayEl.querySelector('[data-action="manual-prev"]')?.addEventListener('click', () => {
        this.setManualPage(this.manualPageIdx - 1);
      });
      this.overlayEl.querySelector('[data-action="manual-next"]')?.addEventListener('click', () => {
        this.setManualPage(this.manualPageIdx + 1);
      });
    }
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.stopStarterCanvasTimer();
    soundManager.stopVo();
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }
}
