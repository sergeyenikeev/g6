import { afterEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: query === '(pointer: fine)',
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    },
  }),
});

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: () =>
    ({
      setTransform() {},
      clearRect() {},
      createLinearGradient() {
        return {
          addColorStop() {},
        };
      },
      fillRect() {},
      save() {},
      restore() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      arc() {},
      fill() {},
      translate() {},
      rotate() {},
      fillText() {},
      strokeRect() {},
      setLineDash() {},
    }) satisfies Partial<CanvasRenderingContext2D>,
});

afterEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
});
