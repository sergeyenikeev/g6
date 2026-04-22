interface KonturTestApi {
  state?: () => { screen: string; paused: boolean };
  layout?: () => Record<string, DOMRect>;
  strings?: () => unknown;
  solveCurrentLevel?: () => boolean;
  idealPixels?: () => Array<{ x: number; y: number }>;
  sdkDiagnostics?: () => Record<string, unknown>;
  setMockAdScenario?: (delayMs: number, shown: boolean) => void;
}

interface Window {
  __konturTestApi?: KonturTestApi;
}
