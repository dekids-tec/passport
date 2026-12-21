import { lowPower } from "./frames";
import * as T from "three";
import { display } from "./display";
import { buildWorld } from "./origen";
import { createSpace } from "./space";
import { canopy, portal } from "./landingSky";
import { cast } from "./landingCast";

export function journey(
  canvas: HTMLCanvasElement,
  fail: () => void,
  target: HTMLButtonElement,
) {
  const root = canvas.closest("main")!;
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 320),
    scene = new T.Scene();
  const screen = display(
    canvas,
    scene,
    camera,
    fail,
    lowPower() ? 310000 : 1300000,
  );
  const ice = new T.Group(),
    world = buildWorld(ice);
  const sky = canopy(),
    gate = portal(),
    actors = cast();
  // Replace the two background spheres for this flight only.
  function hideSky(layer: T.Group) {
    for (const child of layer.children)
      if (
        child instanceof T.Mesh &&
        child.geometry instanceof T.SphereGeometry &&
        child.geometry.parameters.radius > 90
      )
        child.visible = false;
  }
  hideSky(ice);
  let backdrop: ReturnType<typeof createSpace> | undefined;
  function universe() {
    if (!backdrop) {
      backdrop = createSpace();
      hideSky(backdrop.group);
      backdrop.group.visible = false;
      scene.add(backdrop.group);
    }
    return backdrop;
  }
  const small = lowPower();
  world.lake.getRenderTarget().setSize(small ? 224 : 448, small ? 144 : 288);
  if (small) {
    const reflect = world.lake.onBeforeRender.bind(world.lake);
    let pass = 0;
    world.lake.onBeforeRender = (...args) => {
      if (pass++ % 3 === 0) reflect(...args);
    };
  }
  const key = new T.DirectionalLight(0x9aeaff, 2.3);
  key.position.set(1, 5, 4);
  scene.add(
    sky,
    ice,
    gate.group,
    actors.group,
    key,
    new T.HemisphereLight(0xe6bfff, 0x552299, 1.16),
  );
  // Keep the shader light counts stable across the portal.
  const iceLights = ice.children
    .filter((child): child is T.Light => child instanceof T.Light)
    .map((light) => {
      scene.add(light);
      return { light, intensity: light.intensity };
    });
  const fog = new T.FogExp2(0x451489, 0.029);
  const meadowFog = new T.FogExp2(0x7545bc, 0.026);
  const clearFog = new T.FogExp2(0x451489, 0);
  const sections = Array.from(root.querySelectorAll("section"));
  let stops: number[] = [],
    topOffset = 0,
    viewHeight = 1,
    viewWidth = 1;
  function measure() {
    const top = root.getBoundingClientRect().top;
    topOffset = top + window.scrollY;
    viewHeight = canvas.clientHeight;
    viewWidth = canvas.clientWidth;
    const limit = Math.max(1, root.offsetHeight - viewHeight);
    stops = sections.map((section) =>
      Math.min(limit, section.getBoundingClientRect().top - top),
    );
  }
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  observer.observe(canvas);
  sections.forEach((el) => observer.observe(el));
  measure();
  function position() {
    const scroll = window.scrollY - topOffset;
    const i = stops.findIndex((start) => start > scroll);
    if (i < 0) return stops.length - 1;
    if (!i) return 0;
    const distance = stops[i] - stops[i - 1];
    return (
      i -
      T.MathUtils.smootherstep(
        stops[i] - scroll,
        0,
        Math.min(distance, viewHeight),
      )
    );
  }
  let p = position(),
    last = 0,
    age = 99,
    time = 0,
    x = 0,
    y = 0,
    mx = 0,
    my = 0;
  let pointerX = 0.5,
    left = 0.35,
    right = 0.65;
  function receiver() {
    return pointerX < left ? -1 : pointerX > right ? 1 : 0;
  }
  function move(e: PointerEvent) {
    pointerX = e.clientX / innerWidth;
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }
  function react(e: MouseEvent) {
    if (root.dataset.chapter === "1") {
      if (e.detail) pointerX = e.clientX / innerWidth;
      actors.direct(receiver());
    } else age = 0;
  }
  function choose(e: KeyboardEvent) {
    if (
      root.dataset.chapter !== "1" ||
      !["ArrowLeft", "ArrowRight"].includes(e.key)
    )
      return;
    e.preventDefault();
    pointerX = T.MathUtils.clamp(
      0.5 + 0.5 * (receiver() + (e.key === "ArrowLeft" ? -1 : 1)),
      0,
      1,
    );
  }
  target.addEventListener("keydown", choose);
  target.addEventListener("click", react);
  window.addEventListener("pointermove", move);
  const smooth = T.MathUtils.smootherstep;
  const projected = new T.Vector3();
  let lastTransform = "",
    previousSize = 0,
    previousFlash = "",
    prepared = false;
  let idle = 0;
  const defer = (job: () => void) => {
    if ("requestIdleCallback" in window)
      idle = window.requestIdleCallback(job, { timeout: 1300 });
    else idle = setTimeout(job, 150) as unknown as number;
  };
  screen.run((now) => {
    const w = viewWidth,
      h = viewHeight;
    if (!w || !h) return;
    const dt = last ? Math.min(0.06, now - last) : 0;
    last = now;
    if (!prepared && canvas.dataset.ready) {
      prepared = true;
      defer(() => {
        actors.warm();
        defer(() => {
          universe();
          void screen.warm().catch(() => {});
        });
      });
    }
    time += dt;
    age += dt;
    const t = time;
    const ease = 1 - Math.exp(-dt * 12);
    x += (mx - x) * ease;
    y += (my - y) * ease;
    p += (position() - p) * ease;
    const aspect = w / h,
      mobile = aspect <= 0.92 || w <= 700;
    const side = mobile ? 0 : 0.228 * Math.cos(p * Math.PI);
    const transit = Math.sin(p * Math.PI),
      dive = transit * transit;
    const friends = 1 - smooth(Math.abs(p - 1), 0.04, 0.78);
    const launch = smooth(p, 0.14, 0.77);
    const outer = p > 0.53;
    const z = -Math.max(0, p - 0.56) * 36;
    const focus = outer ? 0 : 1.69 + launch * 17;
    const arrival = (1 - smooth(t, 0, 2.35)) * (1 - smooth(p, 0, 0.28));
    const fov = 40 + 13 * dive + arrival * 7;
    // Keep the three players and the full arc of their passes inside the stage.
    const close = mobile
      ? Math.max(10.9, 4.96 / aspect)
      : Math.max(6.6, 8.4 / aspect);
    const wide = Math.max(9.85, 12.23 / aspect);
    const explain = 1 - smooth(Math.abs(p - 2), 0.1, 0.7);
    const radius =
      T.MathUtils.lerp(close, wide, friends) +
      dive * 1.7 +
      arrival * 6 +
      explain * (mobile ? 2.5 : 0.94) +
      Math.sin(Math.PI * Math.min(1, age / 1.24)) * 0.65;
    const angle = 0.75 * arrival + 0.37 * transit + 0.085 * x;
    const elevation =
      0.095 + 0.37 * arrival - 0.18 * dive + 0.048 * y + friends * 0.139;
    camera.position.set(
      radius * Math.sin(angle) * Math.cos(elevation),
      focus + Math.sin(elevation) * radius,
      z + radius * Math.cos(angle) * Math.cos(elevation),
    );
    camera.lookAt(0, focus, z);
    camera.rotateZ(transit * 0.108);
    camera.fov = fov;
    camera.setViewOffset(
      w,
      h,
      -w * side * (1 - friends),
      mobile ? h * (0.222 - 0.185 * friends) : 0,
      w,
      h,
    );
    camera.updateMatrixWorld();
    ice.visible = !outer;
    for (const { light, intensity } of iceLights)
      light.intensity = outer ? 0 : intensity;
    ice.matrixWorldAutoUpdate = !outer;
    scene.fog = outer ? clearFog : fog;
    sky.position.copy(camera.position);
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.chapter.value = p;
    if (backdrop) backdrop.group.visible = outer;
    gate.group.visible = friends < 0.87;
    if (friends > 0.05) {
      meadowFog.density = 0.029 * friends;
      scene.fog = meadowFog;
    }
    if (outer) {
      const space = universe();
      space.group.visible = true;
      space.update(t, aspect, z);
      space.trails.material.opacity = 0.035 + 0.76 * dive;
      const { ambar, marea, aura, origen } = space.planets;
      // Keep the players silhouetted against open sky. The camera passes each planet on the way down.
      ambar.position.set(15, 8, -33);
      ambar.scale.setScalar(0.5);
      for (const planet of [ambar, marea, origen])
        planet.visible = friends < 0.83;
      aura.visible = true;
      marea.position.set(-19, -9, -72);
      marea.scale.setScalar(0.69);
      aura.position.set(11 + friends * 3, 6 + friends * 3, -104);
      aura.scale.setScalar(1.26);
      origen.position.set(-18, -16, -159);
      origen.scale.setScalar(0.97);
    } else world.update(t, camera.position, age < 1.3 ? age : -1);
    actors.group.position.set(0, focus, z);
    actors.update(t, dt, p, age, x, y);
    gate.group.position.set(0, focus, z - 1.32);
    gate.group.rotation.set(
      0.07 + transit * 0.38,
      Math.sin(t * 0.34) * 0.24 + transit * 0.46,
      0,
    );
    gate.group.scale.setScalar(1 + friends * 0.62 + 0.35 * dive);
    if (gate.group.visible) gate.update(t, age);
    projected
      .copy(actors.host.position)
      .add(actors.group.position)
      .project(camera);
    if (root.dataset.chapter === "1") {
      // Split the pitch halfway between projected players on any aspect ratio.
      const center = projected.x;
      left =
        0.5 +
        0.25 *
          (center +
            projected.set(-2.46, focus - 0.5, z + 0.26).project(camera).x);
      right =
        0.5 +
        0.25 *
          (center +
            projected.set(2.46, focus - 0.5, z + 0.26).project(camera).x);
      const side = receiver();
      actors.aim(side);
      const name = side < 0 ? "Piko" : side > 0 ? "Zumi" : "Deki";
      if (root.dataset.receiver !== name) root.dataset.receiver = name;
      if (previousSize) {
        lastTransform = "";
        previousSize = 0;
        target.style.removeProperty("width");
        target.style.removeProperty("transform");
      }
    } else {
      const buttonSize =
        (h * 1.39) / (radius * Math.tan((fov * Math.PI) / 360));
      const size = Math.round(buttonSize);
      if (previousSize !== size) {
        target.style.width = size + "px";
        previousSize = size;
      }
      const transform =
        "translate3d(" +
        Math.round(((1 + projected.x) * w - buttonSize) / 2) +
        "px," +
        Math.round(((1 - projected.y) * h - buttonSize) / 2) +
        "px,0)";
      if (transform !== lastTransform) {
        target.style.transform = transform;
        lastTransform = transform;
      }
    }
    const flash = (1 - smooth(Math.abs(p - 0.53), 0.004, 0.13)).toFixed(3);
    if (flash !== previousFlash) {
      previousFlash = flash;
      canvas.parentElement!.style.setProperty("--flash", flash);
    }
  });
  return () => {
    if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle);
    else clearTimeout(idle);
    observer.disconnect();
    target.removeEventListener("keydown", choose);
    target.removeEventListener("click", react);
    window.removeEventListener("pointermove", move);
    target.style.removeProperty("width");
    target.style.removeProperty("transform");
    actors.dispose();
    world.lake.dispose();
    screen.dispose();
  };
}
