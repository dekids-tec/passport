import { lowPower, pixels, visibleFrames } from "./frames";
import * as T from "three";
export function display(
  canvas: HTMLCanvasElement,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  fail: () => void,
  maximum = Infinity,
) {
  const low = lowPower();
  let pause: (() => void) | undefined;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !low,
  });
  let budget = Math.min(maximum, low ? 550000 : 1700000),
    count = 0,
    start = 0;
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    renderer.setPixelRatio(pixels(w, h, budget));
    renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function stop() {
    pause?.();
    delete canvas.dataset.ready;
    fail();
  }
  canvas.addEventListener("webglcontextlost", stop);
  renderer.debug.onShaderError = stop;
  return {
    warm() {
      return renderer.compileAsync(scene, camera);
    },
    run(frame: (time: number) => void) {
      pause = visibleFrames(
        canvas,
        (time) => {
          try {
            if (!count) start = time;
            if (++count === 60) {
              if (time - start > 1150) {
                if (budget <= 250000 && time - start > 3000) return stop();
                budget = Math.max(
                  250000,
                  Math.min(budget, canvas.width * canvas.height) * 0.7,
                );
                resize();
              }
              count = 0;
            }
            frame(time / 1000);
            renderer.render(scene, camera);
            if (!canvas.dataset.ready) canvas.dataset.ready = "true";
          } catch {
            stop();
          }
        },
        () => {
          count = 0;
        },
      );
    },
    dispose() {
      pause?.();
      observer.disconnect();

      canvas.removeEventListener("webglcontextlost", stop);
      scene.traverse((obj) => {
        if (
          obj instanceof T.Mesh ||
          obj instanceof T.Points ||
          obj instanceof T.Line
        ) {
          obj.geometry.dispose();
          obj.material.dispose();
          if (obj instanceof T.InstancedMesh) obj.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
