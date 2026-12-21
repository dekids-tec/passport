import { visibleFrames } from "../scene";
import type { Pose, createBook } from "./model";
import { assets, page, type Spread } from "./artwork";
import type { PassportView } from "@/features/passport/types";

export function bind(
  stage: HTMLDivElement,
  view: PassportView,
  list: Spread[],
  initial: number,
  changed: (index: number) => void,
) {
  const canvas = stage.querySelector("canvas")!;
  const flat = stage.querySelectorAll("canvas")[1];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const state: Pose = {
    from: initial,
    to: initial,
    progress: 0,
    corner: 0,
    yaw: 0,
    pitch: 0,
    spin: 0,
    light: 0.73,
    pulse: 0,
    focus: 0,
  };
  let stopFrames: (() => void) | undefined, stopMedal: (() => void) | undefined;
  let engine: ReturnType<typeof createBook> | undefined;
  let dead = false,
    time = 0,
    last = 0,
    flatIndex = -2,
    dirty = true,
    slow = 0;
  let speed = 0,
    goal = 0,
    angle = 0,
    look = 0,
    rotation = 0,
    auto = false;
  let drag: {
    x: number;
    y: number;
    id: number;
    last: number;
    at: number;
    angle: number;
    horizontal: boolean;
  } | null = null;
  let suppress = false;
  const flags = new AbortController(),
    opt = { signal: flags.signal };
  let art: Awaited<ReturnType<typeof assets>> | undefined;
  function drawStatic() {
    if (!art || flatIndex === state.from) return;
    const index = state.from;
    const ctx = flat.getContext("2d");
    if (!ctx) return;
    flat.width = index < 0 ? 640 : 1280;
    flat.height = 1060;
    if (index < 0) ctx.drawImage(page(view, list[0], "cover", art), 0, 0);
    else {
      ctx.drawImage(page(view, list[index], "left", art), 0, 0);
      ctx.drawImage(page(view, list[index], "right", art), 640, 0);
    }
    flatIndex = index;
    stage.dataset.render = "flat";
  }
  function finish(i: number) {
    const old = state.from;
    state.from = state.to = i;
    state.progress = 0;
    state.focus = 0;
    speed = goal = 0;
    auto = false;
    angle = look = state.yaw = state.pitch = 0;
    dirty = true;
    if (!engine) drawStatic();
    if (i !== old) changed(i);
  }
  function fallback() {
    stopMedal?.();
    stopFrames?.();
    flatIndex = -2;
    engine?.dispose();
    engine = undefined;
    if (auto) finish(goal ? state.to : state.from);
    drawStatic();
  }
  function go(i: number) {
    if (i === state.from || i < -1 || i >= list.length || auto) return;
    if (motion.matches || !engine) {
      finish(i);
      return;
    }
    state.to = i;
    state.corner = 0.56;
    goal = 1;
    auto = true;
    speed = 0.32;
    angle = look = 0;
  }
  function render(now: number) {
    if (dead || !engine) return;
    const delta = last ? (now - last) / 1000 : 0;
    if (!dirty && delta < 1 / 65 && last) return;
    if (delta > 0.084 && delta < 0.4) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 28) return fallback();
    last = now;
    const dt = Math.min(delta, 0.05);
    time += dt;
    state.focus = Math.max(0, state.focus - dt * 0.46);
    state.pulse = Math.max(0, state.pulse - dt * 0.64);
    dirty = false;
    if (auto) {
      // Nearly critical damping. One spring handles both completion and snap-back.
      const spring = state.from < 0 || state.to < 0 ? 7.6 : 10.8;
      for (let j = 0; j < 4; j++) {
        speed +=
          ((spring * spring * (goal - state.progress) - spring * 1.75 * speed) *
            dt) /
          4;
        state.progress = Math.min(
          1,
          Math.max(0, state.progress + (speed * dt) / 4),
        );
      }
      if (Math.abs(state.progress - goal) < 0.002)
        finish(goal ? state.to : state.from);
    }
    const k = 1 - Math.exp(-dt * 13);
    state.yaw += (angle - state.yaw) * k;
    state.pitch += (look - state.pitch) * k;
    state.spin += (rotation - state.spin) * k;
    try {
      engine.frame(state, time);
      if (stage.dataset.render !== "3d") stage.dataset.render = "3d";
    } catch {
      fallback();
    }
  }
  canvas.addEventListener("webglcontextlost", fallback, opt);
  motion.addEventListener("change", fallback, opt);
  const lightMode =
    motion.matches ||
    (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData;
  const deadline = setTimeout(() => {
    if (!dead && !engine) drawStatic();
  }, 1200);
  const modulePromise = lightMode ? null : import("./model").catch(() => null);
  void assets()
    .then(async (images) => {
      if (dead) return;
      art = images;
      const bookModule = await modulePromise;
      if (dead) return;
      clearTimeout(deadline);
      if (!bookModule || motion.matches) {
        drawStatic();
        return;
      }
      const { createBook } = bookModule;
      engine = createBook(canvas, view, list, images);
      stopFrames = visibleFrames(stage, render, () => {
        last = 0;
      });
    })
    .catch(() => {
      if (!dead) fallback();
    });
  function tilt(e: DeviceOrientationEvent) {
    if (drag || auto || motion.matches || e.gamma === null) return;
    angle = Math.max(-0.45, Math.min(0.45, e.gamma * 0.012));
    state.light = 0.73 + angle;
  }
  window.addEventListener("deviceorientation", tilt, opt);
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (auto || !e.isPrimary || e.button !== 0) return;
      suppress = false;
      drag = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        at: e.timeStamp,
        last: e.clientX,
        angle: state.yaw,
        horizontal: false,
      };
    },
    opt,
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      if (auto || !e.isPrimary) return;
      const rect = stage.getBoundingClientRect(),
        u = (e.clientX - rect.left) / rect.width;
      if (!motion.matches) state.light = u * 1.43;
      if (!drag) {
        if (!motion.matches && e.pointerType === "mouse") {
          angle = (u - 0.5) * 0.55;
          look = (e.clientY - rect.top) / rect.height - 0.5;
        }
        return;
      }
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.horizontal) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.horizontal = true;
        stage.setPointerCapture(e.pointerId);
        suppress = true;
        if (state.from >= 0) {
          const next = state.from + (dx < 0 ? 1 : -1);
          if (next >= -1 && next < list.length) state.to = next;
        }
      }
      dirty = true;
      if (state.from < 0) {
        angle = Math.max(
          -1.16,
          Math.min(1.16, drag.angle + (dx / rect.width) * 3.5),
        );
        look = (dy / rect.height) * 3;
      } else if (state.to !== state.from) {
        const sign = Math.sign(state.from - state.to);
        state.progress = Math.min(
          0.995,
          Math.max(0, (sign * dx) / (rect.width * 0.72)),
        );
        state.corner = Math.max(
          -1,
          Math.min(1, ((drag.y - rect.top) / rect.height) * 2 - 1),
        );
        speed =
          (sign * (e.clientX - drag.last) * 1000) /
          Math.max(8, e.timeStamp - drag.at) /
          rect.width;
        drag.last = e.clientX;
        drag.at = e.timeStamp;
      }
    },
    opt,
  );
  function release(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.horizontal && state.to !== state.from) {
      const flick =
        e.timeStamp - drag.at < 100 && speed > 0.52 && state.progress > 0.08;
      goal = e.type === "pointerup" && (flick || state.progress > 0.33) ? 1 : 0;
      speed = Math.max(-1.6, Math.min(2, speed));
      if (!engine || motion.matches) finish(goal ? state.to : state.from);
      else auto = true;
    }
    angle = look = 0;
    drag = null;
  }
  stage.addEventListener("pointerup", release, opt);
  stage.addEventListener("pointercancel", release, opt);
  stage.addEventListener("lostpointercapture", release, opt);
  stage.addEventListener(
    "pointerleave",
    () => {
      if (!drag) angle = look = 0;
    },
    opt,
  );
  stage.addEventListener(
    "click",
    (e) => {
      if ((suppress && e.detail) || auto) {
        e.stopPropagation();
        suppress = false;
      }
    },
    { ...opt, capture: true },
  );
  return {
    go,
    medal(
      poster: HTMLCanvasElement,
      shape: import("../passport/types").Planet["stampShape"],
    ) {
      let cancelled = false;
      const current = engine;
      if (!current) return;
      void import("./medal")
        .then(({ mountMedal }) => {
          if (cancelled || dead || engine !== current) return;
          stopFrames?.();
          const restore = () => {
            current.invalidate();
            stopMedal = undefined;
            if (!dead && engine === current)
              stopFrames = visibleFrames(stage, render, () => {
                last = 0;
              });
          };
          try {
            const close = mountMedal(poster, shape, current.renderer);
            stopMedal = () => {
              close();
              restore();
            };
          } catch {
            restore();
          }
        })
        .catch(() => {
          /* keep the printed stamp */
        });
      return () => {
        cancelled = true;
        stopMedal?.();
      };
    },
    scatter() {
      state.pulse = 1;
    },
    rotate() {
      if (!state.focus) state.focus = 1;
      rotation += Math.PI * 1.3;
    },
    dispose() {
      dead = true;
      clearTimeout(deadline);
      stopMedal?.();
      stopFrames?.();
      flags.abort();

      engine?.dispose();
    },
  };
}
