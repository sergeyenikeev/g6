import { t, type TranslationKey } from '../localization/i18n';
import { BoardRenderer, type BoardRenderModel } from '../render/boardRenderer';
import type { AppState } from '../app/reducer';
import type { GridPoint, SavePreferences, Segment } from '../core/types';
import { canonicalSegmentKey, pointKey } from '../core/geometry';

export interface ViewHandlers {
  onPlay: () => void;
  onOpenHowTo: () => void;
  onOpenSettings: () => void;
  onStartPath: () => void;
  onStartEndless: () => void;
  onBackToMenu: () => void;
  onResetContour: () => void;
  onUndoContour: () => void;
  onRetryLevel: () => void;
  onNextLevel: () => void;
  onMenuFromResult: () => void;
  onCloseOverlay: () => void;
  onTogglePreference: (key: keyof SavePreferences) => void;
  onResetProgress: () => void;
}

export class AppView {
  readonly renderer = new BoardRenderer();

  private root: HTMLElement;
  private handlers: ViewHandlers;

  constructor(root: HTMLElement, handlers: ViewHandlers) {
    this.root = root;
    this.handlers = handlers;
  }

  render(state: AppState): void {
    if (!state.booted) {
      this.root.innerHTML = `
        <div class="shell loading-screen">
          <div class="loading-card">
            <div class="loading-mark" aria-hidden="true"></div>
            <h1>${t('title')}</h1>
            <p>${t('loading.preparing')}</p>
          </div>
        </div>
      `;
      return;
    }

    this.root.innerHTML = `
      <div class="shell ${state.screen === 'game' || state.screen === 'result' ? 'shell-game' : 'shell-menu'}">
        ${renderHeader()}
        <main class="screen ${state.screen}">
          ${renderScreen(state)}
        </main>
        ${renderModalLayer(state)}
        ${renderDebug(state)}
      </div>
    `;

    bind(this.root, '[data-action="play"]', this.handlers.onPlay);
    bind(this.root, '[data-action="howto"]', this.handlers.onOpenHowTo);
    bind(this.root, '[data-action="settings"]', this.handlers.onOpenSettings);
    bind(this.root, '[data-action="path"]', this.handlers.onStartPath);
    bind(this.root, '[data-action="endless"]', this.handlers.onStartEndless);
    bind(this.root, '[data-action="menu"]', this.handlers.onBackToMenu);
    bind(this.root, '[data-action="reset"]', this.handlers.onResetContour);
    bind(this.root, '[data-action="undo"]', this.handlers.onUndoContour);
    bind(this.root, '[data-action="retry"]', this.handlers.onRetryLevel);
    bind(this.root, '[data-action="next"]', this.handlers.onNextLevel);
    bind(this.root, '[data-action="result-menu"]', this.handlers.onMenuFromResult);
    bind(this.root, '[data-action="overlay-close"]', this.handlers.onCloseOverlay);
    bind(this.root, '[data-action="reset-progress"]', this.handlers.onResetProgress);

    bind(this.root, '[data-toggle="soundEnabled"]', () => this.handlers.onTogglePreference('soundEnabled'));
    bind(this.root, '[data-toggle="musicEnabled"]', () => this.handlers.onTogglePreference('musicEnabled'));
    bind(this.root, '[data-toggle="adsEnabled"]', () => this.handlers.onTogglePreference('adsEnabled'));

    const canvas = this.root.querySelector<HTMLCanvasElement>('[data-role="board-canvas"]');
    if (canvas) {
      this.renderer.attach(canvas);
      if (state.session) {
        const model: BoardRenderModel = {
          level: state.session.level,
          contour: state.session.contour,
          hoverNode: state.session.hoverNode,
          paused: state.paused,
          flash:
            state.session.noticeTone === 'error'
              ? 'error'
              : state.session.noticeTone === 'success'
                ? 'success'
                : 'idle',
          showIdeal: state.debugEnabled && new URLSearchParams(window.location.search).get('showIdeal') === '1',
        };
        this.renderer.draw(model);
      }
    }
  }

  redrawBoard(state: AppState): void {
    if (!state.session) {
      return;
    }
    const model: BoardRenderModel = {
      level: state.session.level,
      contour: state.session.contour,
      hoverNode: state.session.hoverNode,
      paused: state.paused,
      flash:
        state.session.noticeTone === 'error'
          ? 'error'
          : state.session.noticeTone === 'success'
            ? 'success'
            : 'idle',
      showIdeal: state.debugEnabled && new URLSearchParams(window.location.search).get('showIdeal') === '1',
    };
    this.renderer.draw(model);
  }

  canvas(): HTMLCanvasElement | null {
    return this.root.querySelector('[data-role="board-canvas"]');
  }

  layoutMetrics(): Record<string, DOMRect> {
    const metrics: Record<string, DOMRect> = {};
    const elements = this.root.querySelectorAll<HTMLElement>('[data-layout-role]');
    for (const element of elements) {
      metrics[element.dataset.layoutRole ?? 'unknown'] = element.getBoundingClientRect();
    }
    return metrics;
  }
}

function renderHeader(): string {
  return `
    <header class="topbar" data-layout-role="topbar">
      <div class="brand">
          <div class="brand-mark" aria-hidden="true"></div>
        <div>
          <div class="brand-title">${t('title')}</div>
          <div class="brand-subtitle">${t('menu.subtitle')}</div>
        </div>
      </div>
      <button class="ghost-button" data-action="settings" type="button">${t('menu.settings')}</button>
    </header>
  `;
}

function renderScreen(state: AppState): string {
  switch (state.screen) {
    case 'menu':
      return `
        <section class="menu-grid">
          <div class="hero-card">
            <h1>${t('title')}</h1>
            <p>${t('menu.subtitle')}</p>
            <div class="hero-actions">
              <button class="primary-button" data-action="play" type="button">${t('menu.play')}</button>
              <button class="secondary-button" data-action="howto" type="button">${t('menu.how')}</button>
            </div>
          </div>
          <div class="stats-card">
            <div class="stat">
              <span>${t('menu.pathProgress')}</span>
              <strong>${state.save.pathUnlocked}</strong>
            </div>
            <div class="stat">
              <span>${t('menu.endlessBest')}</span>
              <strong>${state.save.endlessBestScore}</strong>
            </div>
            <p class="desktop-note">${t('menu.desktopOnly')}</p>
          </div>
        </section>
      `;
    case 'mode':
      return `
        <section class="mode-grid">
          <article class="mode-card" data-layout-role="path-card">
            <h2>${t('menu.path')}</h2>
            <p>${t('mode.pathText')}</p>
            <button class="primary-button" data-action="path" type="button">${t('menu.path')}</button>
          </article>
          <article class="mode-card" data-layout-role="endless-card">
            <h2>${t('menu.endless')}</h2>
            <p>${t('mode.endlessText')}</p>
            <button class="primary-button" data-action="endless" type="button">${t('menu.endless')}</button>
          </article>
          <button class="ghost-button inline-back" data-action="menu" type="button">${t('mode.back')}</button>
        </section>
      `;
    case 'game':
    case 'result':
      return state.session
        ? renderGame(state)
        : `<section class="empty-state"><p>${t('status.fieldUnavailable')}</p></section>`;
    default:
      return '';
  }
}

function renderGame(state: AppState): string {
  const session = state.session!;
  const completedRequiredNodes = countCompletedRequiredNodes(session.level.requiredNodes, session.contour);
  const completedRequiredEdges = countCompletedRequiredEdges(session.level.requiredEdges, session.contour);
  return `
    <section class="play-layout">
      <div class="board-panel" data-layout-role="board-panel">
        <canvas data-role="board-canvas" aria-label="${t('aria.board')}"></canvas>
        ${state.result ? renderResultCard(state) : ''}
        ${state.paused ? `<div class="pause-chip">${t('status.paused')}</div>` : ''}
      </div>
      <aside class="side-panel" data-layout-role="side-panel">
        <div class="side-card">
          <div class="eyebrow">${session.mode === 'path' ? t('game.level') : t('game.series')}</div>
          <h2>${session.level.title}</h2>
          <p>${session.level.hint ?? t('game.ready')}</p>
        </div>
        <div class="side-card metrics-card">
          <div class="metric">
            <span>${t('game.score')}</span>
            <strong>${session.totalScore}</strong>
          </div>
          <div class="metric metric-notice">
            <span>${t('game.compactness')}</span>
            <strong>${session.notice}</strong>
          </div>
          ${
            session.level.precisionGoal
              ? `<div class="metric">
                  <span>${t('game.wasteLimit')}</span>
                  <strong>${session.level.precisionGoal.extraArea}/${session.level.precisionGoal.extraPerimeter}</strong>
                </div>`
              : ''
          }
          ${
            session.level.requiredNodes.length > 0
              ? `<div class="metric">
                  <span>${t('game.requiredNodes')}</span>
                  <strong>${completedRequiredNodes}/${session.level.requiredNodes.length}</strong>
                </div>`
              : ''
          }
          ${
            session.level.requiredEdges.length > 0
              ? `<div class="metric">
                  <span>${t('game.requiredEdges')}</span>
                  <strong>${completedRequiredEdges}/${session.level.requiredEdges.length}</strong>
                </div>`
              : ''
          }
        </div>
        <div class="side-card legend-card">
          <div class="legend-row"><span class="legend-dot blue"></span>${t('game.hintTargets')}</div>
          <div class="legend-row"><span class="legend-dot red"></span>${t('game.hintHazards')}</div>
          <div class="legend-row"><span class="legend-dot gray"></span>${t('game.hintWalls')}</div>
          ${
            session.level.blockedNodes.length > 0
              ? `<div class="legend-row"><span class="legend-dot black"></span>${t('game.hintBlockedNodes')}</div>`
              : ''
          }
          ${
            session.level.requiredNodes.length > 0
              ? `<div class="legend-row"><span class="legend-dot yellow"></span>${t('game.hintRequiredNodes')}</div>`
              : ''
          }
          ${
            session.level.requiredEdges.length > 0
              ? `<div class="legend-row"><span class="legend-dot orange"></span>${t('game.hintRequiredEdges')}</div>`
              : ''
          }
        </div>
        ${
          state.result
            ? ''
            : `<div class="button-stack">
                <button class="secondary-button" data-action="undo" type="button">${t('game.undo')}</button>
                <button class="secondary-button" data-action="reset" type="button">${t('game.reset')}</button>
                <button class="ghost-button" data-action="menu" type="button">${t('game.menu')}</button>
              </div>`
        }
      </aside>
    </section>
  `;
}

function countCompletedRequiredNodes(requiredNodes: GridPoint[], contour: GridPoint[]): number {
  const contourNodes = new Set(contour.map(pointKey));
  return requiredNodes.filter((node) => contourNodes.has(pointKey(node))).length;
}

function countCompletedRequiredEdges(requiredEdges: Segment[], contour: GridPoint[]): number {
  const contourEdges = new Set<string>();
  for (let index = 0; index < contour.length - 1; index += 1) {
    const from = contour[index];
    const to = contour[index + 1];
    if (from && to) {
      contourEdges.add(canonicalSegmentKey({ from, to }));
    }
  }
  return requiredEdges.filter((edge) => contourEdges.has(canonicalSegmentKey(edge))).length;
}

function renderResultCard(state: AppState): string {
  const result = state.result!;
  return `
    <div class="result-card" data-layout-role="result-card">
      <div class="eyebrow">${t('result.win')}</div>
      <h3>${result.title}</h3>
      <div class="result-grid">
        <div><span>${t('game.score')}</span><strong>${result.score}</strong></div>
        <div><span>${t('game.medal')}</span><strong>${t(`medals.${result.medal}` as TranslationKey)}</strong></div>
        <div><span>${t('result.area')}</span><strong>${result.area}</strong></div>
        <div><span>${t('result.perimeter')}</span><strong>${result.perimeter}</strong></div>
        ${
          result.requiredNodesTotal > 0
            ? `<div><span>${t('game.requiredNodes')}</span><strong>${result.requiredNodesCompleted}/${result.requiredNodesTotal}</strong></div>`
            : ''
        }
        ${
          result.requiredEdgesTotal > 0
            ? `<div><span>${t('game.requiredEdges')}</span><strong>${result.requiredEdgesCompleted}/${result.requiredEdgesTotal}</strong></div>`
            : ''
        }
      </div>
      <p class="result-extra">${result.extraArea + result.extraPerimeter === 0 ? t('result.perfect') : `${t('result.extra')}: ${result.extraArea}/${result.extraPerimeter}`}</p>
      <div class="hero-actions">
        <button class="secondary-button" data-action="retry" type="button">${t('result.retry')}</button>
        <button class="primary-button" data-action="next" type="button">${t('result.next')}</button>
        <button class="ghost-button" data-action="result-menu" type="button">${t('result.menu')}</button>
      </div>
    </div>
  `;
}

function renderOverlay(state: AppState): string {
  if (state.overlay === 'none') {
    return '';
  }

  if (state.overlay === 'howto') {
    return `
      <div class="overlay-backdrop">
        <section class="overlay-card" data-layout-role="overlay-card">
          <h2>${t('help.title')}</h2>
          <p>${t('help.line1')}</p>
          <p>${t('help.line2')}</p>
          <p>${t('help.line3')}</p>
          <p>${t('help.line4')}</p>
          <p>${t('help.line5')}</p>
          <p>${t('help.line6')}</p>
          <p>${t('help.line7')}</p>
          <button class="primary-button" data-action="overlay-close" type="button">${t('help.close')}</button>
        </section>
      </div>
    `;
  }

  return `
    <div class="overlay-backdrop">
      <section class="overlay-card" data-layout-role="overlay-card">
        <h2>${t('settings.title')}</h2>
        <button class="toggle-row" type="button" data-toggle="soundEnabled">
          <span>${t('settings.sound')}</span>
          <strong>${state.save.preferences.soundEnabled ? t('common.on') : t('common.off')}</strong>
        </button>
        <button class="toggle-row" type="button" data-toggle="musicEnabled">
          <span>${t('settings.music')}</span>
          <strong>${state.save.preferences.musicEnabled ? t('common.on') : t('common.off')}</strong>
        </button>
        <button class="toggle-row" type="button" data-toggle="adsEnabled">
          <span>${t('settings.ads')}</span>
          <strong>${state.save.preferences.adsEnabled ? t('common.on') : t('common.off')}</strong>
        </button>
        <div class="hero-actions">
          <button class="secondary-button" data-action="reset-progress" type="button">${t('settings.resetProgress')}</button>
          <button class="primary-button" data-action="overlay-close" type="button">${t('settings.close')}</button>
        </div>
      </section>
    </div>
  `;
}

function renderModalLayer(state: AppState): string {
  if (!state.desktopSupported) {
    return `
      <div class="overlay-backdrop">
        <section class="overlay-card unsupported-card" data-layout-role="unsupported-card" data-role="desktop-guard">
          <h2>${t('unsupported.title')}</h2>
          <p>${t('unsupported.line1')}</p>
          <p>${t('unsupported.line2')}</p>
          <p>${t('unsupported.line3')}</p>
        </section>
      </div>
    `;
  }

  return renderOverlay(state);
}

function renderDebug(state: AppState): string {
  if (!state.debugEnabled) {
    return '';
  }
  return `
    <aside class="debug-panel">
      <div>${t('debug.mode')}: ${state.sdkMode}</div>
      <div>${t('debug.screen')}: ${state.screen}</div>
      <div>${t('debug.pause')}: ${state.paused ? t('common.yes') : t('common.no')}</div>
      <div>${t('debug.ads')}: ${state.adPolicy.pending ? t('debug.pending') : t('debug.ready')}</div>
    </aside>
  `;
}

function bind(root: HTMLElement, selector: string, handler: () => void): void {
  const element = root.querySelector<HTMLElement>(selector);
  if (element) {
    element.addEventListener('click', handler);
  }
}
