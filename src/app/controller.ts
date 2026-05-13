import {
  canShowInterstitial,
  createAdPolicyState,
  markAdPending,
  markAdResolved,
  registerLevelCompletion,
  type AdTrigger,
} from '../ads/adPolicy';
import { AudioEngine } from '../audio/audioEngine';
import { checkStep, validateContour } from '../core/contour';
import { createEndlessLevel } from '../core/endless';
import { samePoint } from '../core/geometry';
import { isDesktopRuntimeSupported } from '../core/runtimeSupport';
import { applyScoring } from '../core/scoring';
import type { GridPoint, LevelResultSnapshot, Mode, PreparedLevel, SaveData, SavePreferences } from '../core/types';
import { installGlobalErrorHooks } from '../debug/errorHooks';
import { createLogger } from '../debug/logger';
import { PATH_LEVELS } from '../levels/pathLevels';
import { getLocalization, setLocalizationLanguage, t } from '../localization/i18n';
import { createDefaultSave, loadSave, resetSave, saveSave } from '../storage/saveStore';
import { MockYandexSdk } from '../sdk/mockYandex';
import { createPlatformSdk } from '../sdk/yandexSdk';
import { AppView } from '../ui/dom';
import { appReducer, createInitialState, type AppAction, type SessionState } from './reducer';

export class AppController {
  private state = createInitialState();
  private readonly logger;
  private readonly view: AppView;
  private sdk = null as Awaited<ReturnType<typeof createPlatformSdk>> | null;
  private readonly audio;
  private pointerDrawing = false;
  private gameplayActive = false;
  private canvasCleanup: (() => void) | null = null;

  private constructor(root: HTMLElement) {
    const debugEnabled = new URLSearchParams(window.location.search).get('debug') === '1';
    this.logger = createLogger(debugEnabled);
    this.audio = new AudioEngine(createDefaultSave().preferences, this.logger);
    this.view = new AppView(root, {
      onPlay: () => this.openModeSelect(),
      onOpenHowTo: () => this.openOverlay('howto'),
      onOpenSettings: () => this.openOverlay('settings'),
      onStartPath: () => void this.startPathMode(),
      onStartEndless: () => void this.startEndlessMode(),
      onBackToMenu: () => void this.goToMenu('return-menu'),
      onResetContour: () => this.resetContour(),
      onUndoContour: () => this.undoContour(),
      onRetryLevel: () => void this.retryLevel(),
      onNextLevel: () => void this.nextLevel(),
      onMenuFromResult: () => void this.goToMenu('return-menu'),
      onCloseOverlay: () => this.dispatch({ type: 'set-overlay', overlay: 'none' }),
      onTogglePreference: (key) => this.togglePreference(key),
      onResetProgress: () => this.resetProgress(),
    });
  }

  static async bootstrap(root: HTMLElement): Promise<AppController> {
    const controller = new AppController(root);
    await controller.init();
    return controller;
  }

  private async init(): Promise<void> {
    installGlobalErrorHooks(this.logger);
    this.view.render(this.state);
    this.sdk = await createPlatformSdk(this.logger);
    await this.sdk.init();
    const language = setLocalizationLanguage(this.sdk.getPlatformLanguage());
    document.documentElement.lang = language;
    this.logger.info('sdk', 'Локализация загружена.', {
      platformLanguage: this.sdk.getPlatformLanguage() ?? language,
      language,
      titleLength: t('title').length,
    });
    const save = loadSave();
    this.audio.setPreferences(save.preferences);
    this.dispatch({
      type: 'boot',
      save,
      sdkMode: this.sdk.mode,
      debugEnabled: this.logger.debugEnabled,
      adPolicy: createAdPolicyState(),
    });
    this.updateDesktopSupport();

    this.sdk.subscribePauseResume(
      () => this.setPaused(true),
      () => this.setPaused(false),
    );

    document.addEventListener('visibilitychange', () => {
      this.setPaused(document.hidden);
    });

    window.addEventListener('resize', () => {
      this.updateDesktopSupport();
      this.view.redrawBoard(this.state);
    });

    this.sendReadyOnce();
    this.installTestApi();
  }

  private openModeSelect(): void {
    this.dispatch({ type: 'open-mode' });
    this.previewUiAudio();
  }

  private openOverlay(overlay: 'howto' | 'settings'): void {
    this.dispatch({ type: 'set-overlay', overlay });
    this.previewUiAudio();
  }

  private previewUiAudio(): void {
    void this.audio
      .unlock()
      .then(() => {
        this.syncGameplayAndAudio();
        this.audio.play('ui');
      })
      .catch((error: unknown) => {
        this.logger.warn('audio', 'Не удалось подготовить звук интерфейса.', error);
      });
  }

  private dispatch(action: AppAction): void {
    this.state = appReducer(this.state, action);
    this.view.render(this.state);
    this.bindCanvas();
    this.syncGameplayAndAudio();
  }

  private bindCanvas(): void {
    const canvas = this.view.canvas();
    if (!canvas) {
      this.canvasCleanup?.();
      this.canvasCleanup = null;
      return;
    }

    if (this.canvasCleanup) {
      this.canvasCleanup();
      this.canvasCleanup = null;
    }

    const capturePointer = (event: PointerEvent) => {
      if (event.currentTarget instanceof HTMLCanvasElement && !event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    };
    const releasePointer = (event: PointerEvent) => {
      if (event.currentTarget instanceof HTMLCanvasElement && event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      event.preventDefault();
      capturePointer(event);
      this.handlePointerDown(event);
    };
    const onPointerMove = (event: PointerEvent) => {
      event.preventDefault();
      this.handlePointerMove(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      event.preventDefault();
      releasePointer(event);
      this.pointerDrawing = false;
    };
    const onPointerCancel = (event: PointerEvent) => {
      event.preventDefault();
      releasePointer(event);
      this.pointerDrawing = false;
    };
    const onLostPointerCapture = () => {
      this.pointerDrawing = false;
    };
    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      this.undoContour();
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('lostpointercapture', onLostPointerCapture);
    canvas.addEventListener('contextmenu', onContextMenu);
    this.canvasCleanup = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onLostPointerCapture);
      canvas.removeEventListener('contextmenu', onContextMenu);
    };
  }

  private async startPathMode(): Promise<void> {
    if (!this.state.desktopSupported) {
      return;
    }
    await this.audio.unlock();
    const levelIndex = Math.max(0, this.state.save.pathUnlocked - 1);
    this.startSession('path', getPathLevel(levelIndex), levelIndex, null, 0);
  }

  private async startEndlessMode(): Promise<void> {
    if (!this.state.desktopSupported) {
      return;
    }
    await this.audio.unlock();
    const seed = Date.now() % 100_000;
    const level = createEndlessLevel(seed, 0);
    this.startSession('endless', level, 0, seed, 0);
  }

  private startSession(
    mode: Mode,
    level: PreparedLevel,
    levelIndex: number,
    endlessSeed: number | null,
    totalScore: number,
  ): void {
    const session: SessionState = {
      mode,
      levelIndex,
      level,
      contour: [],
      hoverNode: null,
      notice: t('game.ready'),
      noticeTone: 'neutral',
      totalScore,
      endlessSeed,
    };
    this.dispatch({ type: 'start-session', session });
  }

  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    if (!this.state.session || this.state.screen !== 'game' || this.state.paused) {
      return;
    }

    void this.audio.unlock();
    const node = this.view.renderer.pickNode(event.clientX, event.clientY);
    if (!node) {
      return;
    }

    const contour = this.state.session.contour;
    if (contour.length === 0) {
      const step = checkStep(contour, node, this.state.session.level);
      if (!step.allowed) {
        this.dispatch({
          type: 'update-contour',
          contour,
          notice: messageForReason(step.reason),
          noticeTone: 'error',
        });
        return;
      }
      this.pointerDrawing = true;
      this.audio.play('ui');
      this.dispatch({
        type: 'update-contour',
        contour: [node],
        notice: t('game.ready'),
        noticeTone: 'neutral',
      });
      return;
    }

    const last = contour[contour.length - 1];
    if (last && samePoint(node, last)) {
      this.pointerDrawing = true;
    }
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.state.session || this.state.screen !== 'game') {
      return;
    }

    const session = this.state.session;
    const node = this.view.renderer.pickNode(event.clientX, event.clientY);
    const contour = session.contour;

    if (!this.pointerDrawing || !node) {
      if ((node && !this.state.session.hoverNode) || (node && this.state.session.hoverNode && !samePoint(node, this.state.session.hoverNode))) {
        this.state = appReducer(this.state, { type: 'set-hover', hoverNode: node });
        this.view.redrawBoard(this.state);
      }
      return;
    }

    if (this.state.session.hoverNode && samePoint(node, this.state.session.hoverNode)) {
      return;
    }

    this.state = appReducer(this.state, { type: 'set-hover', hoverNode: node });
    this.view.redrawBoard(this.state);

    if (contour.length === 0) {
      return;
    }

    const previousPoint = contour.length >= 2 ? contour[contour.length - 2] : null;
    if (previousPoint && samePoint(node, previousPoint)) {
      this.audio.play('undo');
      this.dispatch({
        type: 'update-contour',
        contour: contour.slice(0, -1),
        notice: t('game.ready'),
        noticeTone: 'neutral',
      });
      return;
    }

    const step = checkStep(contour, node, session.level);
    if (!step.allowed) {
      return;
    }

    const startPoint = contour[0];
    if (step.closesLoop && !startPoint) {
      return;
    }
    const nextContour = [...contour, step.closesLoop ? startPoint : node].filter(
      (point): point is GridPoint => !!point,
    );
    if (step.closesLoop) {
      this.pointerDrawing = false;
      this.resolveClosedContour(nextContour);
      return;
    }

    this.audio.play('step');
    this.dispatch({
      type: 'update-contour',
      contour: nextContour,
      notice: t('game.ready'),
      noticeTone: 'neutral',
    });
  }

  private resolveClosedContour(contour: GridPoint[]): void {
    if (!this.state.session) {
      return;
    }
    const validation = applyScoring(this.state.session.level, validateContour(contour, this.state.session.level));
    if (!validation.valid) {
      const validationNotice = messageForValidation(validation);
      this.audio.play('error');
      this.dispatch({
        type: 'update-contour',
        contour,
        notice: validationNotice,
        noticeTone: 'error',
      });
      window.setTimeout(() => {
        if (this.state.session && this.state.screen === 'game') {
          this.dispatch({
            type: 'update-contour',
            contour: [],
            notice: validationNotice,
            noticeTone: 'error',
          });
        }
      }, 380);
      return;
    }

    this.audio.play('success');
    const mode = this.state.session.mode;
    const levelIndex = this.state.session.levelIndex;
    const score = mode === 'endless' ? this.state.session.totalScore + validation.score : validation.score;
    const nextUnlocked =
      mode === 'path' ? Math.min(PATH_LEVELS.length, Math.max(this.state.save.pathUnlocked, levelIndex + 2)) : this.state.save.pathUnlocked;
    const result: LevelResultSnapshot = {
      levelId: this.state.session.level.id,
      mode,
      title: this.state.session.level.title,
      score,
      stageScore: validation.score,
      medal: validation.medal,
      area: validation.area,
      perimeter: validation.perimeter,
      extraArea: validation.extraArea,
      extraPerimeter: validation.extraPerimeter,
      requiredNodesCompleted: this.state.session.level.requiredNodes.length - validation.missedRequiredNodes,
      requiredNodesTotal: this.state.session.level.requiredNodes.length,
      requiredEdgesCompleted: this.state.session.level.requiredEdges.length - validation.missedRequiredEdges,
      requiredEdgesTotal: this.state.session.level.requiredEdges.length,
      nextUnlocked,
    };

    const updatedSave = this.mergeSaveAfterWin(result, validation.score);
    this.dispatch({ type: 'set-save', save: updatedSave });
    this.dispatch({ type: 'set-ad-policy', adPolicy: registerLevelCompletion(this.state.adPolicy) });
    this.dispatch({
      type: 'complete-level',
      result,
      totalScore: score,
      notice: result.medal === 'золото' ? t('result.perfect') : t('result.saved'),
    });
    saveSave(updatedSave);
  }

  private mergeSaveAfterWin(result: LevelResultSnapshot, levelScore: number): SaveData {
    const current = this.state.save;
    if (result.mode === 'path') {
      return {
        ...current,
        pathUnlocked: result.nextUnlocked,
        pathBestScores: {
          ...current.pathBestScores,
          [result.levelId]: Math.max(current.pathBestScores[result.levelId] ?? 0, levelScore),
        },
        pathMedals: {
          ...current.pathMedals,
          [result.levelId]: result.medal,
        },
      };
    }
    return {
      ...current,
      endlessBestScore: Math.max(current.endlessBestScore, result.score),
      endlessBestSeed:
        result.score >= current.endlessBestScore ? this.state.session?.endlessSeed ?? current.endlessBestSeed : current.endlessBestSeed,
    };
  }

  private async retryLevel(): Promise<void> {
    if (!this.state.session) {
      return;
    }
    const { mode, levelIndex, endlessSeed, totalScore } = this.state.session;
    const level =
      mode === 'path'
        ? getPathLevel(levelIndex)
        : createEndlessLevel((endlessSeed ?? Date.now()) + levelIndex, levelIndex);
    this.startSession(
      mode,
      level,
      levelIndex,
      endlessSeed,
      mode === 'endless' ? totalScore - (this.state.result?.stageScore ?? 0) : 0,
    );
  }

  private async nextLevel(): Promise<void> {
    if (!this.state.session) {
      return;
    }
    await this.withInterstitial('next-level', async () => {
      if (!this.state.session) {
        return;
      }
      const { mode, levelIndex, endlessSeed } = this.state.session;
      if (mode === 'path') {
        const nextIndex = Math.min(levelIndex + 1, PATH_LEVELS.length - 1);
        this.startSession('path', getPathLevel(nextIndex), nextIndex, null, 0);
        return;
      }
      const nextStage = levelIndex + 1;
      const seed = endlessSeed ?? Date.now();
      this.startSession('endless', createEndlessLevel(seed + nextStage, nextStage), nextStage, seed, this.state.result?.score ?? 0);
    });
  }

  private async goToMenu(trigger: AdTrigger): Promise<void> {
    await this.withInterstitial(trigger, async () => {
      this.dispatch({ type: 'open-menu' });
    });
  }

  private async withInterstitial(trigger: AdTrigger, continuation: () => Promise<void> | void): Promise<void> {
    if (!this.sdk) {
      return;
    }
    const eligible = canShowInterstitial(this.state.adPolicy, {
      now: Date.now(),
      adsEnabled: this.state.save.preferences.adsEnabled,
      trigger,
    });

    if (!eligible) {
      await continuation();
      return;
    }

    this.dispatch({ type: 'set-ad-policy', adPolicy: markAdPending(this.state.adPolicy) });
    saveSave(this.state.save);
    this.audio.pauseAll();
    this.sdk.stopGameplay();
    const result = await this.sdk.showFullscreenAdv();
    this.dispatch({
      type: 'set-ad-policy',
      adPolicy: markAdResolved(this.state.adPolicy, result.shown, Date.now()),
    });
    this.syncGameplayAndAudio();
    await continuation();
  }

  private resetContour(): void {
    if (!this.state.session || this.state.screen !== 'game') {
      return;
    }
    this.audio.play('reset');
    this.dispatch({
      type: 'update-contour',
      contour: [],
      notice: t('game.ready'),
      noticeTone: 'neutral',
    });
  }

  private undoContour(): void {
    if (!this.state.session || this.state.screen !== 'game' || this.state.session.contour.length === 0) {
      return;
    }
    this.audio.play('undo');
    this.dispatch({
      type: 'update-contour',
      contour: this.state.session.contour.slice(0, -1),
      notice: t('game.ready'),
      noticeTone: 'neutral',
    });
  }

  private togglePreference(key: keyof SavePreferences): void {
    const save = {
      ...this.state.save,
      preferences: {
        ...this.state.save.preferences,
        [key]: !this.state.save.preferences[key],
      },
    };
    this.audio.setPreferences(save.preferences);
    saveSave(save);
    this.dispatch({ type: 'set-save', save });
    this.previewUiAudio();
  }

  private resetProgress(): void {
    const save = resetSave();
    this.audio.setPreferences(save.preferences);
    this.dispatch({ type: 'set-save', save });
    this.dispatch({ type: 'set-notice', notice: t('settings.resetConfirm'), noticeTone: 'success' });
  }

  private setPaused(paused: boolean): void {
    if (this.state.paused === paused) {
      return;
    }
    this.dispatch({ type: 'set-pause', paused });
  }

  private updateDesktopSupport(): void {
    const supported = isDesktopRuntimeSupported(window);
    if (supported === this.state.desktopSupported) {
      return;
    }
    this.dispatch({ type: 'set-desktop-support', supported });
  }

  private syncGameplayAndAudio(): void {
    if (!this.sdk) {
      return;
    }
    const shouldRunGameplay =
      this.state.desktopSupported && this.state.screen === 'game' && this.state.overlay === 'none' && !this.state.paused;
    if (shouldRunGameplay && !this.gameplayActive) {
      this.sdk.startGameplay();
      this.gameplayActive = true;
    } else if (!shouldRunGameplay && this.gameplayActive) {
      this.sdk.stopGameplay();
      this.gameplayActive = false;
    }

    if (this.state.paused || !this.state.desktopSupported) {
      this.audio.pauseAll();
      return;
    }

    this.audio.resumeAmbient();
  }

  private sendReadyOnce(): void {
    if (!this.sdk || this.state.readySent) {
      return;
    }
    window.requestAnimationFrame(() => {
      if (!this.sdk || this.state.readySent) {
        return;
      }
      this.sdk.loadingReady();
      this.dispatch({ type: 'set-ready-sent' });
    });
  }

  private installTestApi(): void {
    (window as typeof window & { __konturTestApi?: unknown }).__konturTestApi = {
      state: () => this.state,
      layout: () => this.view.layoutMetrics(),
      strings: () => getLocalization().strings,
      solveCurrentLevel: () => {
        if (!this.state.session) {
          return false;
        }
        this.resolveClosedContour(this.state.session.level.idealContour);
        return true;
      },
      idealPixels: () =>
        this.state.session?.level.idealContour.map((point) => this.view.renderer.pointToPixel(point)) ?? [],
      sdkDiagnostics: () => this.sdk?.diagnostics() ?? {},
      audioDiagnostics: () => this.audio.diagnostics(),
      setMockAdScenario: (delayMs: number, shown: boolean) => {
        if (this.sdk instanceof MockYandexSdk) {
          this.sdk.setNextAdScenario(delayMs, shown);
        }
      },
    };
  }
}

function messageForValidation(validation: ReturnType<typeof validateContour>): string {
  if (validation.reason === 'missed-required-node') {
    return `${t('status.missedRequiredNode')}: ${validation.missedRequiredNodes}.`;
  }
  if (validation.reason === 'missed-required-edge') {
    return `${t('status.missedRequiredEdge')}: ${validation.missedRequiredEdges}.`;
  }
  return messageForReason(validation.reason);
}

function messageForReason(reason: ReturnType<typeof validateContour>['reason'] | undefined): string {
  switch (reason) {
    case 'missed-target':
      return t('status.missedTarget');
    case 'contains-hazard':
      return t('status.containedHazard');
    case 'too-loose':
      return t('status.tooLoose');
    case 'missed-required-node':
      return t('status.missedRequiredNode');
    case 'missed-required-edge':
      return t('status.missedRequiredEdge');
    case 'blocked-edge':
      return t('status.blockedEdge');
    case 'blocked-node':
      return t('status.blockedNode');
    case 'self-touch':
      return t('status.selfTouch');
    case 'invalid-step':
      return t('status.invalidStep');
    default:
      return t('game.ready');
  }
}

function getPathLevel(index: number): PreparedLevel {
  const level = PATH_LEVELS[Math.min(index, PATH_LEVELS.length - 1)];
  if (!level) {
    throw new Error(t('status.pathMissing'));
  }
  return level;
}
