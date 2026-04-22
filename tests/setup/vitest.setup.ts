import { afterEach } from 'vitest';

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
