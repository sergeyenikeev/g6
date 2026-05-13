import { describe, expect, it } from 'vitest';

import { isDesktopRuntimeSupported } from '../../src/core/runtimeSupport';

function createEnv(options?: {
  width?: number;
  height?: number;
}) {
  const settings = {
    width: 1280,
    height: 720,
    ...options,
  };

  return {
    innerWidth: settings.width,
    innerHeight: settings.height,
  };
}

describe('runtime desktop support', () => {
  it('allows a regular desktop viewport with a fine pointer', () => {
    expect(isDesktopRuntimeSupported(createEnv())).toBe(true);
  });

  it('rejects a viewport that is smaller than the desktop minimum', () => {
    expect(isDesktopRuntimeSupported(createEnv({ width: 1000, height: 560 }))).toBe(false);
  });

  it('allows a large platform viewport even when pointer detection is unreliable', () => {
    expect(isDesktopRuntimeSupported(createEnv({ width: 2880, height: 1800 }))).toBe(true);
  });
});
