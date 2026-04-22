import { describe, expect, it } from 'vitest';

import {
  canShowInterstitial,
  createAdPolicyState,
  markAdPending,
  markAdResolved,
  registerLevelCompletion,
} from '../../src/ads/adPolicy';

describe('ad policy', () => {
  it('blocks ads until enough levels are completed', () => {
    let state = createAdPolicyState();
    state = registerLevelCompletion(state);
    state = registerLevelCompletion(state);

    expect(
      canShowInterstitial(state, {
        now: 200_000,
        adsEnabled: true,
        trigger: 'next-level',
      }),
    ).toBe(false);
  });

  it('allows ads after the interval and cooldown', () => {
    let state = createAdPolicyState();
    state = registerLevelCompletion(state);
    state = registerLevelCompletion(state);
    state = registerLevelCompletion(state);

    expect(
      canShowInterstitial(state, {
        now: 200_000,
        adsEnabled: true,
        trigger: 'next-level',
      }),
    ).toBe(true);
  });

  it('resets counters after a shown ad', () => {
    const state = markAdResolved(markAdPending(createAdPolicyState()), true, 300_000);
    expect(state.pending).toBe(false);
    expect(state.levelsSinceLastAd).toBe(0);
    expect(state.lastShownAt).toBe(300_000);
  });
});
