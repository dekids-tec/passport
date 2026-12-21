import { visibleFrames, pixels } from "../scene";
import * as T from "three";
import type { Planet } from "@/features/passport/types";
import { traceBadge } from "./artwork";

// The illustration and the bevel share one contour, including the custom shapes.
export function mountMedal(
  poster: HTMLCanvasElement,
  shape: Planet["stampShape"],
  renderer: T.WebGLRenderer,
) {
  const outline = new T.Shape();
  traceBadge(
    {
      moveTo: (x, y) => outline.moveTo(x, -y),
      lineTo: (x, y) => outline.lineTo(x, -y),
      bezierCurveTo: (a, b, c, d, x, y) =>
        outline.bezierCurveTo(a, -b, c, -d, x, -y),
      arc: () => outline.absarc(0, 0, 1, 0, Math.PI * 2, false),
      closePath: () => outline.closePath(),
    },
    shape,
  );
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.1, 12);
  camera.position.z = 4.36;
  const geometry = new T.ExtrudeGeometry(outline, {
    depth: 0.105,
    bevelThickness: 0.023,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 36,
  });
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + (uv.getX(i) * 288) / 680, (353 + uv.getY(i) * 288) / 680);
  geometry.translate(0, 0, -0.0525);
  const texture = new T.CanvasTexture(poster);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.29,
    metalness: 0.18,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0xb9a3ff,
    roughness: 0.22,
    metalness: 0.6,
  });
  const medal = new T.Mesh(geometry, [face, edge]);
  scene.add(medal, new T.HemisphereLight(0xffffff, 0xc9bcff, 2.8));
  const key = new T.DirectionalLight(0xffffef, 1.9);
  key.position.set(-2, 3, 4);
  const rim = new T.DirectionalLight(0x81faff, 4);
  rim.position.set(4, 1, 1);
  scene.add(key, rim);
  const canvas = renderer.domElement;
  let x = 0,
    y = 0,
    start = 0;
  const move = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    x = (event.clientX - box.left) / box.width - 0.5;
    y = (event.clientY - box.top) / box.height - 0.5;
  };
  const reset = () => {
    x = y = 0;
  };
  const parent = canvas.parentElement!;
  const next = canvas.nextSibling;
  const resize = () => {
    const w = poster.clientWidth || 1;
    renderer.setPixelRatio(pixels(w, w, 420000));
    renderer.setSize(w, w, false);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(poster);
  const draw = (time: number) => {
    if (!start) start = time;
    const t = (time - start) * 0.001;
    medal.rotation.y +=
      (x * 1.8 +
        0.21 * Math.sin(t * 1.7) -
        0.78 * Math.exp(-4 * t) -
        medal.rotation.y) *
      0.16;
    medal.rotation.x +=
      (y * 1.25 + 0.12 * Math.cos(t * 1.9) - medal.rotation.x) * 0.16;
    medal.scale.setScalar(1 - 0.2 * Math.exp(-7 * t));
    renderer.render(scene, camera);
    poster.style.visibility = "hidden";
  };
  resize();
  poster.after(canvas);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", reset);
  const stop = visibleFrames(poster, draw);
  return () => {
    stop();
    resizeObserver.disconnect();
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", reset);
    poster.style.visibility = "";
    parent.insertBefore(canvas, next);
    geometry.dispose();
    texture.dispose();
    edge.dispose();
    face.dispose();
  };
}
