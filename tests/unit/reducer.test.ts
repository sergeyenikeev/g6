import { describe, expect, it } from 'vitest';

import { createAdPolicyState } from '../../src/ads/adPolicy';
import { createDefaultSave } from '../../src/storage/saveStore';
import { appReducer, createInitialState } from '../../src/app/reducer';
import { PATH_LEVELS } from '../../src/levels/pathLevels';

describe('app reducer', () => {
  it('boots into menu', () => {
    const next = appReducer(createInitialState(), {
      type: 'boot',
      save: createDefaultSave(),
      sdkMode: 'mock',
      debugEnabled: true,
      adPolicy: createAdPolicyState(),
    });

    expect(next.booted).toBe(true);
    expect(next.screen).toBe('menu');
  });

  it('starts a session and completes a level', () => {
    const session = {
      mode: 'path' as const,
      levelIndex: 0,
      level: PATH_LEVELS[0]!,
      contour: [],
      hoverNode: null,
      notice: 'Старт',
      noticeTone: 'neutral' as const,
      totalScore: 0,
      endlessSeed: null,
    };

    const started = appReducer(createInitialState(), {
      type: 'start-session',
      session,
    });

    const completed = appReducer(started, {
      type: 'complete-level',
      totalScore: 1500,
      notice: 'Почти идеально.',
      result: {
        levelId: 'p01',
        mode: 'path',
        title: 'Первый срез',
        score: 1500,
        stageScore: 1500,
        medal: 'золото',
        area: 4,
        perimeter: 8,
        extraArea: 0,
        extraPerimeter: 0,
        requiredNodesCompleted: 0,
        requiredNodesTotal: 0,
        requiredEdgesCompleted: 0,
        requiredEdgesTotal: 0,
        nextUnlocked: 2,
      },
    });

    expect(completed.screen).toBe('result');
    expect(completed.result?.score).toBe(1500);
  });
});
