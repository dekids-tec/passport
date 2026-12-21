import * as T from "three";
import { createDeki } from "./model";

import { createSpace } from "./space";
import { buildWorld } from "./origen";
import { display } from "./display";
export function animateDeki(
  canvas: HTMLCanvasElement,
  slot: HTMLElement,
  finish: () => void,
  fail: () => void,
) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 300);
  const screen = display(canvas, scene, camera, fail);
  const surface = new T.Group();
  const world = buildWorld(surface);
  const fog = new T.FogExp2(0x1d083d, 0.034);
  const space = createSpace();
  scene.add(surface, space.group);
  const { body, eyes, arms } = createDeki();
  scene.add(body);
  let width = 1,
    height = 1,
    centerX = 0,
    centerY = 0,
    size = 1;
  const observer = new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    width = bounds.width || 1;
    height = bounds.height || 1;
    size = box.width || 1;
    centerX = bounds.left + width / 2 - box.left - size / 2;
    centerY = bounds.top + height / 2 - box.top - size / 2;
    world.lake
      .getRenderTarget()
      .setSize(Math.ceil(width * 0.32), Math.ceil(height * 0.32));
  });
  observer.observe(canvas);
  observer.observe(slot);
  const controls = canvas.parentElement!;
  const clamp = T.MathUtils.clamp;
  const yaw = 0,
    pitch = 0.045,
    distanceScale = 1;
  let flightStart = 0;
  let finished = false;
  const ease = T.MathUtils.smootherstep;
  const launchEnd = 2.7,
    descentStart = 9.5,
    duration = 13;
  const cameraTarget = new T.Vector3();
  const start = performance.now() / 1000;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  screen.run((t) => {
    const wave = motion.matches ? 0 : Math.sin(t * 2.1);
    const flying = canvas.dataset.flight === "true" && !motion.matches;
    if (!flying) {
      flightStart = 0;
      finished = false;
    } else if (!flightStart) {
      flightStart = t;
    }
    const seconds = flying ? t - flightStart : 0;
    const inSpace = seconds >= launchEnd && seconds < descentStart;
    const framing = ease(seconds, 0, 1.25) - ease(seconds, 11.3, duration);
    const ascent = ease(seconds, 0.95, 3.4);
    const descent = ease(seconds, 9, 11.6);
    const airborne = ascent - descent;
    const entry =
      motion.matches || flying ? 0 : Math.max(0, 1 - (t - start) / 1.7) ** 3;
    surface.visible = !inSpace;
    space.group.visible = inSpace;
    scene.fog = inSpace ? null : fog;
    const fov =
      40 +
      16 * airborne +
      10 * (ease(seconds, 7, 9.3) - ease(seconds, 9.5, 10.8));
    camera.fov = fov;
    const aspect = width / height;
    const normalRadius =
      ((height * 3.44) / (size * 2 * Math.tan((20 * Math.PI) / 180))) *
      distanceScale;
    const bounce = Math.sin(Math.PI * ease(seconds, 11.4, 12.15));
    const squash = Math.sin(Math.PI * ease(seconds, 0.45, 1.1)) + 0.62 * bounce;
    const roll = Math.sin(seconds * 1.73);
    if (inSpace) {
      // Travel through two orbital passes before entering the atmosphere.
      const u = (seconds - launchEnd) / (descentStart - launchEnd);
      const z = -130 * (0.74 * u + 0.26 * u * u * u);
      const bank = Math.sin(u * Math.PI * 2);
      const spread = clamp(aspect, 0.45, 1);
      body.position.set(1.85 * bank * spread, -1.2 + 0.55 * roll, z);
      camera.position.set(
        body.position.x * 0.65,
        1.3 + roll * 0.4,
        z + 13 + 3 * (1 - spread),
      );
      cameraTarget.set(-bank * spread, 0.6, z - 3);
      camera.lookAt(cameraTarget);
      camera.rotateZ(bank * 0.12);
      space.update(seconds, aspect, z);
    } else {
      const angle =
        yaw + entry * 0.55 + airborne * (seconds < launchEnd ? 1.26 : -1.6);
      const elevation = pitch + airborne * (seconds < launchEnd ? -0.43 : 0.69);
      const radius =
        T.MathUtils.lerp(normalRadius + entry * 2, 6, framing) + airborne * 5;
      const focus = 1.55 + airborne * 16;
      camera.position.set(
        radius * Math.cos(elevation) * Math.sin(angle),
        focus + radius * Math.sin(elevation),
        radius * Math.cos(elevation) * Math.cos(angle),
      );
      camera.lookAt(0, focus, 0);
      world.update(motion.matches ? 0 : t, camera.position, seconds - 11.65);
      body.position.set(
        0,
        focus - 0.13 + wave * 0.043 + 0.24 * squash - 0.32 * bounce,
        0,
      );
    }
    camera.setViewOffset(
      width,
      height,
      centerX * (1 - framing),
      centerY * (1 - framing),
      width,
      height,
    );
    if (flying) {
      const cut = Math.min(
        Math.abs(seconds - launchEnd),
        Math.abs(seconds - descentStart),
      );
      controls.style.setProperty(
        "--atmosphere",
        String(1 - ease(cut, 0.065, 0.57)),
      );
      body.rotation.y =
        Math.PI * (ease(seconds, 1.1, 2.65) - ease(seconds, 9.6, 11.45)) +
        0.21 * roll * airborne;
      body.rotation.x = -0.46 * airborne;
    }
    body.rotation.z = 0.075 + wave * 0.033 + roll * 0.29 * airborne;
    body.scale.set(1 + 0.14 * squash, 1 - 0.23 * squash + 0.012 * wave, 1);
    arms[1].rotation.z = 2.16 + wave * 0.23 - 0.8 * airborne;
    arms[1].position.y = 0.25;
    const blink = Math.cos(t * 1.87) > 0.992;
    for (const { eye, shine, glint } of eyes) {
      eye.scale.y = blink ? 0.018 : 0.144;
      shine.visible = glint.visible = !blink;
    }
    if (!finished && seconds >= duration) {
      finished = true;
      finish();
    }
  });
  return () => {
    observer.disconnect();
    world.lake.dispose();
    screen.dispose();
  };
}
