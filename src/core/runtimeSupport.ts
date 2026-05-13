export interface RuntimeSupportEnv {
  innerWidth: number;
  innerHeight: number;
}

export const MIN_DESKTOP_WIDTH = 1024;
export const MIN_DESKTOP_HEIGHT = 576;

export function isDesktopRuntimeSupported(env: RuntimeSupportEnv): boolean {
  return env.innerWidth >= MIN_DESKTOP_WIDTH && env.innerHeight >= MIN_DESKTOP_HEIGHT;
}
