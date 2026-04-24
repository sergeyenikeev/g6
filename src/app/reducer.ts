import type { AdPolicyState } from '../ads/adPolicy';
import type {
  GridPoint,
  LevelResultSnapshot,
  Mode,
  Overlay,
  PreparedLevel,
  SaveData,
  Screen,
} from '../core/types';

export type NoticeTone = 'neutral' | 'success' | 'error';

export interface SessionState {
  mode: Mode;
  levelIndex: number;
  level: PreparedLevel;
  contour: GridPoint[];
  hoverNode: GridPoint | null;
  notice: string;
  noticeTone: NoticeTone;
  totalScore: number;
  endlessSeed: number | null;
}

export interface AppState {
  booted: boolean;
  readySent: boolean;
  desktopSupported: boolean;
  screen: Screen;
  overlay: Overlay;
  paused: boolean;
  save: SaveData;
  sdkMode: 'boot' | 'mock' | 'yandex';
  debugEnabled: boolean;
  adPolicy: AdPolicyState;
  session: SessionState | null;
  result: LevelResultSnapshot | null;
}

export type AppAction =
  | {
      type: 'boot';
      save: SaveData;
      sdkMode: AppState['sdkMode'];
      debugEnabled: boolean;
      adPolicy: AdPolicyState;
    }
  | { type: 'open-menu' }
  | { type: 'open-mode' }
  | { type: 'set-overlay'; overlay: Overlay }
  | { type: 'set-desktop-support'; supported: boolean }
  | { type: 'set-pause'; paused: boolean }
  | { type: 'set-ready-sent' }
  | { type: 'set-save'; save: SaveData }
  | { type: 'set-ad-policy'; adPolicy: AdPolicyState }
  | {
      type: 'start-session';
      session: SessionState;
    }
  | {
      type: 'update-contour';
      contour: GridPoint[];
      notice?: string;
      noticeTone?: NoticeTone;
    }
  | {
      type: 'set-hover';
      hoverNode: GridPoint | null;
    }
  | {
      type: 'set-notice';
      notice: string;
      noticeTone: NoticeTone;
    }
  | {
      type: 'complete-level';
      result: LevelResultSnapshot;
      totalScore: number;
    };

export function createInitialState(): AppState {
  return {
    booted: false,
    readySent: false,
    desktopSupported: true,
    screen: 'loading',
    overlay: 'none',
    paused: false,
    save: {
      version: 1,
      preferences: {
        soundEnabled: true,
        musicEnabled: true,
        adsEnabled: true,
      },
      pathUnlocked: 1,
      pathBestScores: {},
      pathMedals: {},
      endlessBestScore: 0,
      endlessBestSeed: null,
    },
    sdkMode: 'boot',
    debugEnabled: false,
    adPolicy: {
      lastShownAt: 0,
      levelsSinceLastAd: 0,
      pending: false,
    },
    session: null,
    result: null,
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'boot':
      return {
        ...state,
        booted: true,
        screen: 'menu',
        save: action.save,
        sdkMode: action.sdkMode,
        debugEnabled: action.debugEnabled,
        adPolicy: action.adPolicy,
      };
    case 'open-menu':
      return {
        ...state,
        screen: 'menu',
        overlay: 'none',
        result: null,
        session: null,
      };
    case 'open-mode':
      return {
        ...state,
        screen: 'mode',
        overlay: 'none',
        result: null,
      };
    case 'set-overlay':
      return {
        ...state,
        overlay: action.overlay,
      };
    case 'set-desktop-support':
      return {
        ...state,
        desktopSupported: action.supported,
      };
    case 'set-pause':
      return {
        ...state,
        paused: action.paused,
      };
    case 'set-ready-sent':
      return {
        ...state,
        readySent: true,
      };
    case 'set-save':
      return {
        ...state,
        save: action.save,
      };
    case 'set-ad-policy':
      return {
        ...state,
        adPolicy: action.adPolicy,
      };
    case 'start-session':
      return {
        ...state,
        screen: 'game',
        overlay: 'none',
        paused: false,
        session: action.session,
        result: null,
      };
    case 'update-contour':
      return {
        ...state,
        session: state.session
          ? {
              ...state.session,
              contour: action.contour,
              notice: action.notice ?? state.session.notice,
              noticeTone: action.noticeTone ?? state.session.noticeTone,
            }
          : null,
      };
    case 'set-hover':
      return {
        ...state,
        session: state.session
          ? {
              ...state.session,
              hoverNode: action.hoverNode,
            }
          : null,
      };
    case 'set-notice':
      return {
        ...state,
        session: state.session
          ? {
              ...state.session,
              notice: action.notice,
              noticeTone: action.noticeTone,
            }
          : null,
      };
    case 'complete-level':
      return {
        ...state,
        screen: 'result',
        result: action.result,
        session: state.session
          ? {
              ...state.session,
              contour: state.session.level.idealContour,
              totalScore: action.totalScore,
              notice: action.result.medal === 'золото' ? 'Почти идеально.' : 'Контур сохранён.',
              noticeTone: 'success',
            }
          : null,
      };
    default:
      return state;
  }
}
