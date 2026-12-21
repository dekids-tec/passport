import * as T from "three";
import { display } from "./display";
import { createDeki } from "./model";
export function host(canvas: HTMLCanvasElement, fail: () => void) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.05, 40);
  const screen = display(canvas, scene, camera, fail);
  const { body, arms, eyes } = createDeki();
  scene.add(body);
  let now = 0,
    x = 0,
    y = 0,
    tap = -10;
  const button = canvas.parentElement!;
  function follow(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    x = (e.clientX - rect.left) / rect.width - 0.5;
    y = (e.clientY - rect.top) / rect.height - 0.5;
  }
  function jump() {
    tap = now;
  }
  button.addEventListener("click", jump);
  button.addEventListener("pointermove", follow);
  screen.run((t) => {
    now = t;
    const mood = canvas.dataset.mood,
      wave = mood === "wave",
      talk = mood === "explain",
      party = mood === "celebrate";
    camera.aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    camera.position.z = 5.25 / Math.min(camera.aspect || 1, 1);
    camera.updateProjectionMatrix();
    const age = t - tap,
      bounce = Math.max(0, 1 - age) * Math.sin(Math.min(age, 1) * Math.PI),
      beat = Math.sin(t * 3);
    body.position.y =
      -0.14 +
      0.065 * beat +
      0.7 * bounce +
      (party ? 0.31 * Math.abs(Math.sin(t * 5)) : 0);
    body.rotation.y += (x * 0.9 + 0.18 * Math.sin(t) - body.rotation.y) * 0.08;
    body.rotation.x = y * 0.52 + (talk ? 0.12 * Math.sin(t * 6) : 0);
    body.rotation.z =
      0.08 * beat + (party ? 0.23 * Math.sin(t * 5) : 0) + bounce * 0.38;
    arms[1].rotation.z = wave
      ? 2.25 + 0.52 * Math.sin(t * 8)
      : party
        ? 2.45
        : talk
          ? 1.5 + 0.35 * beat
          : 0.76;
    arms[1].position.y = party || wave ? 0.28 : -0.1;
    arms[0].rotation.z = party ? -2.3 : -0.76;
    arms[0].position.y = party ? 0.28 : -0.16;
    for (const { eye, shine, glint } of eyes) {
      const blink = Math.cos(t * 1.87) > 0.992;
      eye.scale.y = blink ? 0.018 : 0.144;
      shine.visible = glint.visible = !blink;
    }
  });
  return () => {
    screen.dispose();
    button.removeEventListener("click", jump);
    button.removeEventListener("pointermove", follow);
  };
}
