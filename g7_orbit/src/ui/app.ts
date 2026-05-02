import { AdsService } from '../ads/adsService';
import { getRingRotations, rotateRing, setRingRotations } from '../core/rings';
import { evaluateRoutes } from '../core/routes';
import { getRank, rankValue } from '../core/scoring';
import type { Level, Rank } from '../core/types';
import { dailySeed } from '../generator/prng';
import { generateLevel } from '../generator/levelGenerator';
import { manualLevels } from '../levels/manualLevels';
import { setLanguage, t } from '../localization/i18n';
import { logger } from '../logging/logger';
import { CanvasRenderer } from '../render/canvasRenderer';
import type { SdkAdapter } from '../sdk/yandexSdk';
import { StorageService } from '../storage/storage';
import { AudioService } from '../audio/audio';

type Screen = 'menu' | 'level-select' | 'game' | 'result' | 'how-to' | 'settings' | 'pause' | 'timed-result';
type Mode = 'levels' | 'timed' | 'daily';

export class OrbitApp {
  private root: HTMLElement;
  private screen: Screen = 'menu';
  private mode: Mode = 'levels';
  private currentLevelIndex = 0;
  private level: Level = manualLevels[0];
  private history: number[][] = [];
  private moves = 0;
  private hoverRing: number | null = null;
  private renderer?: CanvasRenderer;
  private canvas?: HTMLCanvasElement;
  private pulse = 0;
  private storage = new StorageService();
  private audio = new AudioService();
  private ads: AdsService;
  private timedSolved = 0;
  private timedEnd = 0;
  private timerId?: number;
  private sdkReadySent = false;

  constructor(root: HTMLElement, private readonly sdk: SdkAdapter) {
    this.root = root;
    this.audio.configure(this.storage.snapshot.settings.sound, this.storage.snapshot.settings.music);
    this.ads = new AdsService(sdk, this.storage, undefined, () => this.audio.pause(), () => this.audio.resume());
    window.addEventListener('resize', () => {
      logger.info('layout', 'resize');
      this.render();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        logger.info('game', 'tab hidden');
        this.sdk.gameplayStop();
        this.audio.pause();
      } else {
        logger.info('game', 'tab visible');
        if (this.screen === 'game') this.sdk.gameplayStart();
        this.audio.resume();
      }
    });
    document.addEventListener('keydown', (event) => this.onKey(event));
  }

  async start(): Promise<void> {
    await this.sdk.init();
    setLanguage(this.sdk.getLanguage());
    this.showMenu();
    requestAnimationFrame(() => this.signalReady());
  }

  private signalReady(): void {
    if (this.sdkReadySent) return;
    this.sdkReadySent = true;
    this.sdk.ready();
  }

  private render(): void {
    if (this.screen === 'game') this.draw();
  }

  private showMenu(): void {
    this.sdk.gameplayStop();
    this.audio.startMusic();
    this.screen = 'menu';
    this.root.innerHTML = `
      <main class="screen menu-screen">
        <section class="menu-brand">
          <div class="orbit-mark" aria-hidden="true">${this.markupMiniOrbit()}</div>
          <h1>${t('title')}</h1>
          <p>${t('slogan')}</p>
        </section>
        <nav class="menu-actions" aria-label="Главное меню">
          ${this.button(t('play'), 'data-action="levels" class="primary"')}
          ${this.button(t('timed'), 'data-action="timed"')}
          ${this.button(t('daily'), 'data-action="daily"')}
          ${this.button(t('howTo'), 'data-action="how-to"')}
          ${this.button(t('settings'), 'data-action="settings"')}
        </nav>
      </main>`;
    this.bindRootActions();
  }

  private showLevelSelect(): void {
    this.screen = 'level-select';
    const save = this.storage.snapshot;
    const unlocked = save.unlockedLevel;
    this.root.innerHTML = `
      <main class="screen">
        <header class="topbar">
          <h1>${t('levels')}</h1>
          ${this.button(t('menu'), 'data-action="menu"')}
        </header>
        <section class="level-grid" aria-label="${t('chooseLevel')}">
          ${manualLevels
            .map((level, index) => {
              const open = index + 1 <= unlocked;
              const progress = save.levels[level.id];
              const rank = progress ? this.rankText(progress.bestRank) : open ? t('opened') : t('closed');
              return `<button class="level-card ${open ? '' : 'is-locked'}" data-level="${index}" ${open ? '' : 'disabled'}>
                <span>${index + 1}</span><strong>${rank}</strong>
              </button>`;
            })
            .join('')}
        </section>
      </main>`;
    this.bindRootActions();
    this.root.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((button) => {
      button.addEventListener('click', () => this.startLevel(Number(button.dataset.level), 'levels'));
    });
  }

  private startLevel(index: number, mode: Mode): void {
    this.mode = mode;
    this.currentLevelIndex = index;
    this.level = mode === 'levels' ? manualLevels[index] : mode === 'daily' ? generateLevel(dailySeed(), 1) : generateLevel(Date.now(), index + 1);
    if (mode === 'daily') this.level.title = t('daily');
    this.history = [];
    this.moves = 0;
    this.hoverRing = null;
    this.screen = 'game';
    logger.info('level', 'start level', { id: this.level.id, mode });
    this.sdk.gameplayStart();
    this.audio.resume();
    this.renderGame();
  }

  private startTimed(): void {
    this.mode = 'timed';
    this.timedSolved = 0;
    this.timedEnd = Date.now() + 180_000;
    this.startLevel(0, 'timed');
    this.timerId = window.setInterval(() => {
      if (this.mode !== 'timed' || this.screen !== 'game') return;
      if (Date.now() >= this.timedEnd) this.finishTimed();
      else this.updateHud();
    }, 250);
  }

  private renderGame(): void {
    this.root.innerHTML = `
      <main class="screen game-screen">
        <header class="game-hud">
          <div class="hud-title">
            <strong>${this.level.title}</strong>
            <span>${this.mode === 'timed' ? t('timedGoal') : this.mode === 'daily' ? t('dailyGoal') : t('goal')}</span>
          </div>
          <div class="hud-stat"><span>${t('moves')}</span><strong data-hud="moves">${this.moves}</strong></div>
          <div class="hud-stat"><span>${this.mode === 'timed' ? t('timeLeft') : t('best')}</span><strong data-hud="best">${this.bestText()}</strong></div>
          <div class="hud-actions">
            ${this.button(t('undo'), 'data-action="undo"')}
            ${this.button(t('restart'), 'data-action="restart"')}
            ${this.button(t('pause'), 'data-action="pause"')}
          </div>
        </header>
        <section class="play-area">
          <canvas class="game-canvas" aria-label="${t('goal')}"></canvas>
        </section>
      </main>`;
    this.canvas = this.root.querySelector('canvas')!;
    this.renderer = new CanvasRenderer(this.canvas);
    this.bindRootActions();
    this.bindCanvas();
    this.draw();
  }

  private bindCanvas(): void {
    if (!this.canvas) return;
    this.canvas.addEventListener('mousemove', (event) => {
      const ring = this.renderer?.getRingAt(event.clientX, event.clientY, this.level) ?? null;
      if (ring !== this.hoverRing) {
        this.hoverRing = ring;
        if (ring !== null) this.audio.play('hover');
        this.draw();
      }
    });
    this.canvas.addEventListener('mouseleave', () => {
      this.hoverRing = null;
      this.draw();
    });
    this.canvas.addEventListener('click', (event) => {
      void this.audio.unlock();
      const ring = this.renderer?.getRingAt(event.clientX, event.clientY, this.level) ?? this.hoverRing;
      if (ring === null) return;
      this.rotateSelected(ring, event.shiftKey ? -1 : 1);
    });
    this.canvas.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      const ring = this.renderer?.getRingAt(event.clientX, event.clientY, this.level) ?? this.hoverRing;
      if (ring === null) return;
      this.rotateSelected(ring, -1);
    });
  }

  private rotateSelected(ring: number, direction: 1 | -1): void {
    if (this.level.rings[ring]?.locked) {
      this.audio.play('locked');
      return;
    }
    this.history.push(getRingRotations(this.level));
    this.level = rotateRing(this.level, ring, direction);
    this.moves += 1;
    logger.info('rings', 'ring rotated', { ring, direction });
    this.audio.play('turn');
    this.draw();
    this.updateHud();
    const route = evaluateRoutes(this.level);
    if (route.solved) {
      this.audio.play('light');
      window.setTimeout(() => this.completeLevel(), 420);
    }
  }

  private completeLevel(): void {
    if (this.screen !== 'game') return;
    const rank = getRank(this.moves, this.level.parMoves);
    this.audio.play('complete');
    this.sdk.gameplayStop();
    logger.info('level', 'complete level', { id: this.level.id, moves: this.moves, rank });
    if (this.mode === 'levels') {
      this.storage.update((data) => {
        const old = data.levels[this.level.id];
        const better = !old || this.moves < old.bestMoves || rankValue(rank) > rankValue(old.bestRank);
        if (better) data.levels[this.level.id] = { completed: true, bestMoves: this.moves, bestRank: rank };
        data.unlockedLevel = Math.max(data.unlockedLevel, Math.min(manualLevels.length, this.currentLevelIndex + 2));
        data.completedLevels = Math.max(data.completedLevels, Object.values(data.levels).filter((item) => item.completed).length);
      });
      this.showResult(rank);
    } else if (this.mode === 'daily') {
      const key = new Date().toISOString().slice(0, 10);
      this.storage.update((data) => {
        const old = data.daily[key];
        if (!old || this.moves < old.moves) data.daily[key] = { moves: this.moves, rank };
      });
      this.showResult(rank);
    } else {
      this.timedSolved += 1;
      if (Date.now() >= this.timedEnd) this.finishTimed();
      else this.startLevel(this.timedSolved, 'timed');
    }
  }

  private showResult(rank: Rank): void {
    this.screen = 'result';
    const isLast = this.currentLevelIndex >= manualLevels.length - 1;
    this.root.innerHTML = `
      <main class="screen result-screen">
        <section class="result-panel">
          <div class="mini-success" aria-hidden="true">${this.markupMiniOrbit()}</div>
          <h1>${t('completed')}</h1>
          <p>${this.rankText(rank)}</p>
          <div class="result-stats">
            <div><span>${t('moves')}</span><strong>${this.moves}</strong></div>
            <div><span>${t('best')}</span><strong>${this.bestText()}</strong></div>
          </div>
          <div class="result-actions">
            ${this.mode === 'levels' && !isLast ? this.button(t('next'), 'data-action="next" class="primary"') : ''}
            ${this.button(t('restart'), 'data-action="restart"')}
            ${this.button(t('menu'), 'data-action="menu"')}
          </div>
        </section>
      </main>`;
    this.bindRootActions();
  }

  private async nextLevel(): Promise<void> {
    await this.ads.maybeShow('level-complete');
    this.startLevel(Math.min(this.currentLevelIndex + 1, manualLevels.length - 1), 'levels');
  }

  private finishTimed(): void {
    if (this.timerId) window.clearInterval(this.timerId);
    this.timerId = undefined;
    this.sdk.gameplayStop();
    this.storage.update((data) => {
      data.timedBest = Math.max(data.timedBest, this.timedSolved);
    });
    void this.ads.maybeShow('timed-finished');
    this.screen = 'timed-result';
    this.root.innerHTML = `
      <main class="screen result-screen">
        <section class="result-panel">
          <h1>${t('runResult')}</h1>
          <p>${t('solved')}: ${this.timedSolved}</p>
          <div class="result-stats"><div><span>${t('bestRun')}</span><strong>${this.storage.snapshot.timedBest}</strong></div></div>
          <div class="result-actions">
            ${this.button(t('timed'), 'data-action="timed" class="primary"')}
            ${this.button(t('menu'), 'data-action="menu"')}
          </div>
        </section>
      </main>`;
    this.bindRootActions();
  }

  private showHowTo(): void {
    this.screen = 'how-to';
    this.root.innerHTML = `
      <main class="screen info-screen">
        <header class="topbar"><h1>${t('howTo')}</h1>${this.button(t('menu'), 'data-action="menu"')}</header>
        <section class="info-layout">
          <div class="how-orbit" aria-hidden="true">${this.markupMiniOrbit()}</div>
          <ol class="info-list">
            <li>${t('controlMouse')}</li>
            <li>${t('controlReverse')}</li>
            <li>${t('controlGoal')}</li>
            <li>${t('controlScore')}</li>
            <li>${t('controlPause')}</li>
          </ol>
        </section>
      </main>`;
    this.bindRootActions();
  }

  private showSettings(): void {
    this.screen = 'settings';
    const save = this.storage.snapshot;
    this.root.innerHTML = `
      <main class="screen info-screen">
        <header class="topbar"><h1>${t('settings')}</h1>${this.button(t('menu'), 'data-action="menu"')}</header>
        <section class="settings-list">
          ${this.toggle('sound', t('sound'), save.settings.sound)}
          ${this.toggle('music', t('music'), save.settings.music)}
          <div class="settings-note"><strong>${t('controls')}</strong><span>${t('undo')}, ${t('restart')}, ${t('pause')}</span></div>
          ${this.button(t('resetProgress'), 'data-action="reset-progress" class="danger"')}
        </section>
      </main>`;
    this.bindRootActions();
  }

  private showPause(): void {
    if (this.screen !== 'game') return;
    this.sdk.gameplayStop();
    this.audio.pause();
    this.screen = 'pause';
    const gameMarkup = this.root.innerHTML;
    this.root.innerHTML = `${gameMarkup}<div class="modal-shade"><section class="pause-modal">
      <h1>${t('pause')}</h1>
      ${this.button(t('continue'), 'data-action="resume" class="primary"')}
      ${this.button(t('restart'), 'data-action="restart"')}
      ${this.button(t('settings'), 'data-action="settings"')}
      ${this.button(t('menu'), 'data-action="menu"')}
    </section></div>`;
    this.bindRootActions();
  }

  private resumeFromPause(): void {
    this.screen = 'game';
    this.sdk.gameplayStart();
    this.audio.resume();
    this.renderGame();
  }

  private undo(): void {
    const previous = this.history.pop();
    if (!previous) return;
    this.level = setRingRotations(this.level, previous);
    this.moves = Math.max(0, this.moves - 1);
    this.audio.play('undo');
    this.draw();
    this.updateHud();
  }

  private restart(): void {
    if (this.mode === 'levels') this.startLevel(this.currentLevelIndex, 'levels');
    else if (this.mode === 'daily') this.startLevel(0, 'daily');
    else this.startLevel(this.timedSolved, 'timed');
  }

  private draw(): void {
    if (!this.renderer) return;
    const route = evaluateRoutes(this.level);
    this.pulse = route.solved ? 1 : Math.max(0, this.pulse - 0.04);
    this.renderer.render({ level: this.level, hoverRing: this.hoverRing, solvedPulse: this.pulse });
  }

  private updateHud(): void {
    const moves = this.root.querySelector('[data-hud="moves"]');
    if (moves) moves.textContent = String(this.moves);
    const best = this.root.querySelector('[data-hud="best"]');
    if (best) best.textContent = this.mode === 'timed' ? this.formatTime(Math.max(0, this.timedEnd - Date.now())) : this.bestText();
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.screen === 'game') this.showPause();
      else if (this.screen === 'pause') this.resumeFromPause();
    }
    const key = event.key.toLowerCase();
    if (this.screen === 'game' && (key === 'z' || key === 'я')) this.undo();
    if (this.screen === 'game' && (key === 'r' || key === 'к')) this.restart();
    if (this.screen === 'game' && this.hoverRing !== null && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      this.rotateSelected(this.hoverRing, event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  private bindRootActions(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        void this.audio.unlock();
        this.audio.play('button');
        const action = button.dataset.action;
        if (action === 'levels') this.showLevelSelect();
        if (action === 'timed') this.startTimed();
        if (action === 'daily') this.startLevel(0, 'daily');
        if (action === 'how-to') this.showHowTo();
        if (action === 'settings') this.showSettings();
        if (action === 'menu') this.showMenu();
        if (action === 'pause') this.showPause();
        if (action === 'resume') this.resumeFromPause();
        if (action === 'undo') this.undo();
        if (action === 'restart') this.restart();
        if (action === 'next') void this.nextLevel();
        if (action === 'reset-progress') {
          if (window.confirm(t('confirmReset'))) {
            this.storage.reset();
            this.showSettings();
          }
        }
        if (action === 'toggle-sound') this.toggleSetting('sound');
        if (action === 'toggle-music') this.toggleSetting('music');
      });
    });
  }

  private toggleSetting(key: 'sound' | 'music'): void {
    const save = this.storage.update((data) => {
      data.settings[key] = !data.settings[key];
    });
    this.audio.configure(save.settings.sound, save.settings.music);
    this.showSettings();
  }

  private bestText(): string {
    if (this.mode === 'daily') {
      const key = new Date().toISOString().slice(0, 10);
      const daily = this.storage.snapshot.daily[key];
      return daily ? String(daily.moves) : t('noBest');
    }
    const progress = this.storage.snapshot.levels[this.level.id];
    return progress ? String(progress.bestMoves) : t('noBest');
  }

  private rankText(rank: Rank): string {
    return t(rank);
  }

  private formatTime(ms: number): string {
    const total = Math.ceil(ms / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  private button(label: string, attrs: string): string {
    return `<button ${attrs}>${label}</button>`;
  }

  private toggle(key: 'sound' | 'music', label: string, enabled: boolean): string {
    return `<button class="setting-row" data-action="toggle-${key}"><span>${label}</span><strong>${enabled ? t('on') : t('off')}</strong></button>`;
  }

  private markupMiniOrbit(): string {
    return `<svg viewBox="0 0 180 180" role="img" aria-label="${t('title')}">
      <circle cx="90" cy="90" r="18" fill="#ffe48a"/>
      <circle cx="90" cy="90" r="42" fill="none" stroke="#24475c" stroke-width="12"/>
      <circle cx="90" cy="90" r="66" fill="none" stroke="#24475c" stroke-width="12"/>
      <path d="M90 90 L90 48 A42 42 0 0 1 132 90 L156 90" fill="none" stroke="#ffe48a" stroke-width="10" stroke-linecap="round"/>
      <circle cx="158" cy="90" r="10" fill="#67d4ff"/>
    </svg>`;
  }
}
