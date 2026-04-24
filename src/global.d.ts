interface KonturTestApi {
  state?: () => {
    screen: string;
    paused: boolean;
    desktopSupported?: boolean;
    session?: {
      level: {
        blockedNodes: Array<{ x: number; y: number }>;
        requiredNodes: Array<{ x: number; y: number }>;
        requiredEdges: Array<{
          from: { x: number; y: number };
          to: { x: number; y: number };
        }>;
      };
    } | null;
  };
  layout?: () => Record<string, DOMRect>;
  strings?: () => unknown;
  solveCurrentLevel?: () => boolean;
  idealPixels?: () => Array<{ x: number; y: number }>;
  sdkDiagnostics?: () => Record<string, unknown>;
  audioDiagnostics?: () => Record<string, unknown>;
  setMockAdScenario?: (delayMs: number, shown: boolean) => void;
}

interface Window {
  __konturTestApi?: KonturTestApi;
}
