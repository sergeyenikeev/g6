import { describe, expect, it } from 'vitest';

import { isDesktopRuntimeSupported } from '../../src/core/runtimeSupport';

function createEnv(options?: {
  width?: number;
  height?: number;
  coarse?: boolean;
  fine?: boolean;
  hoverNone?: boolean;
  maxTouchPoints?: number;
}) {
  const settings = {
    width: 1280,
    height: 720,
    coarse: false,
    fine: true,
    hoverNone: false,
    maxTouchPoints: 0,
    ...options,
  };

  return {
    innerWidth: settings.width,
    innerHeight: settings.height,
    navigator: {
      maxTouchPoints: settings.maxTouchPoints,
    },
    matchMedia: (query: string) => ({
      matches:
        (query === '(pointer: coarse)' && settings.coarse) ||
        (query === '(pointer: fine)' && settings.fine) ||
        (query === '(hover: none)' && settings.hoverNone),
    }),
  };
}

describe('runtime desktop support', () => {
  it('allows a regular desktop viewport with a fine pointer', () => {
    expect(isDesktopRuntimeSupported(createEnv())).toBe(true);
  });

  it('rejects a viewport that is smaller than the desktop minimum', () => {
    expect(isDesktopRuntimeSupported(createEnv({ width: 1000, height: 560 }))).toBe(false);
  });

  it('rejects a coarse touch-only environment', () => {
    expect(
      isDesktopRuntimeSupported(
        createEnv({
          coarse: true,
          fine: false,
          hoverNone: true,
          maxTouchPoints: 5,
        }),
      ),
    ).toBe(false);
  });
});
