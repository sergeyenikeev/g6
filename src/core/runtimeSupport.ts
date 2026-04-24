export interface RuntimeSupportEnv {
  innerWidth: number;
  innerHeight: number;
  navigator?: {
    maxTouchPoints?: number;
  };
  matchMedia?: (query: string) => { matches: boolean } | undefined;
}

export const MIN_DESKTOP_WIDTH = 1024;
export const MIN_DESKTOP_HEIGHT = 576;

export function isDesktopRuntimeSupported(env: RuntimeSupportEnv): boolean {
  if (env.innerWidth < MIN_DESKTOP_WIDTH || env.innerHeight < MIN_DESKTOP_HEIGHT) {
    return false;
  }

  const coarsePointer = env.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const finePointer = env.matchMedia?.('(pointer: fine)')?.matches ?? false;
  const noHover = env.matchMedia?.('(hover: none)')?.matches ?? false;
  const touchOnly = Boolean(env.navigator?.maxTouchPoints && env.navigator.maxTouchPoints > 0) && !finePointer;

  return !(touchOnly || (coarsePointer && noHover && !finePointer));
}
