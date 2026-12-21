import * as T from "three";
import { createDeki } from "./model";
import { buildWorld } from "./origen";
import { loadDisplay } from "./display";
import type { Status } from "./levels";
import { loadIceGame } from "./iceGame";
export async function prepare() {
  const [create, { display }] = await Promise.all([
    loadIceGame(),
    loadDisplay(),
  ]);
  return (
    canvas: HTMLCanvasElement,
    color: string | undefined,
    input: { jump: boolean; level: number; reset: boolean },
    report: (n: Status) => void,
    fail: () => void,
  ) => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(40, 1, 0.05, 300);
    const screen = display(canvas, scene, camera, fail);
    const surface = new T.Group(),
      world = buildWorld(surface);
    world.lake.getRenderTarget().setSize(320, 240);
    world.setPlaying(true);
    const { body } = createDeki(color);
    scene.add(surface, body);
    camera.position.set(0, 3, 10);
    body.position.y = 1.4;
    camera.lookAt(body.position);
    scene.fog = new T.FogExp2(0x1d083d, 0.009);
    const start = () =>
      create(surface, canvas, camera, body, report, input.level);
    let game = start();
    let last = 0;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    screen.run((t) => {
      if (input.reset) {
        game.dispose();
        input.reset = false;
        body.rotation.set(0, 0, 0);
        body.scale.setScalar(1);
        game = start();
        last = t;
      }
      game.frame(
        last ? t - last : 0,
        motion.matches,
        input.jump,
        canvas.clientWidth || 1,
        canvas.clientHeight || 1,
      );
      input.jump = false;
      last = t;
      world.update(motion.matches ? 0 : t, camera.position, -1);
    });
    return () => {
      game.dispose();
      world.lake.dispose();
      screen.dispose();
    };
  };
}
