export type AdTrigger = 'level-complete' | 'return-menu' | 'next-level';

export interface AdPolicyState {
  lastShownAt: number;
  levelsSinceLastAd: number;
  pending: boolean;
}

export interface AdEligibilityContext {
  now: number;
  adsEnabled: boolean;
  trigger: AdTrigger;
}

export const AD_COOLDOWN_MS = 90_000;
export const AD_LEVEL_INTERVAL = 3;

export function createAdPolicyState(): AdPolicyState {
  return {
    lastShownAt: 0,
    levelsSinceLastAd: 0,
    pending: false,
  };
}

export function registerLevelCompletion(state: AdPolicyState): AdPolicyState {
  return {
    ...state,
    levelsSinceLastAd: state.levelsSinceLastAd + 1,
  };
}

export function canShowInterstitial(state: AdPolicyState, context: AdEligibilityContext): boolean {
  if (!context.adsEnabled || state.pending) {
    return false;
  }
  if (context.now - state.lastShownAt < AD_COOLDOWN_MS) {
    return false;
  }
  if (context.trigger === 'return-menu') {
    return state.levelsSinceLastAd >= Math.max(1, AD_LEVEL_INTERVAL - 1);
  }
  return state.levelsSinceLastAd >= AD_LEVEL_INTERVAL;
}

export function markAdPending(state: AdPolicyState): AdPolicyState {
  return {
    ...state,
    pending: true,
  };
}

export function markAdResolved(state: AdPolicyState, shown: boolean, now: number): AdPolicyState {
  return shown
    ? {
        lastShownAt: now,
        levelsSinceLastAd: 0,
        pending: false,
      }
    : {
        ...state,
        pending: false,
      };
}
