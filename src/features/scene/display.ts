import type { landingQuality } from "./landingQuality";
import { lowPower, pixels, visibleFrames } from "./frames";
import * as T from "three";
export function display(
  canvas: HTMLCanvasElement,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  fail: () => void,
  quality?: ReturnType<typeof landingQuality>,
) {
  const low = lowPower();
  let pause: (() => void) | undefined;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: quality?.antialias ?? !low,
  });
  let budget = low ? 550000 : 1700000,
    count = 0,
    start = 0;
  // Changing the drawing buffer clears it. Never do that between a render
  // and its presentation, e.g. when Safari animates the address bar.
  let pendingSize = true;
  function resize() {
    pendingSize = false;
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    const ratio = quality?.ratio(w, h) ?? pixels(w, h, budget);
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    ) {
      renderer.setDrawingBufferSize(w, h, ratio);
    }
  }
  const observer = new ResizeObserver(() => {
    pendingSize = true;
  });
  observer.observe(canvas);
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
            if (quality?.sample(time)) pendingSize = true;
            if (!count) start = time;
            if (++count === 60) {
              if (
                time - start > 3000 &&
                (quality?.atMinimum ?? budget <= 250000)
              )
                return stop();
              if (!quality && time - start > 1150) {
                budget = Math.max(
                  250000,
                  Math.min(budget, canvas.width * canvas.height) * 0.7,
                );
                pendingSize = true;
              }
              count = 0;
            }
            if (pendingSize) resize();
            frame(time / 1000);
            renderer.render(scene, camera);
            if (!canvas.dataset.ready) canvas.dataset.ready = "true";
          } catch {
            stop();
          }
        },
        () => {
          quality?.reset();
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
