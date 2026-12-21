import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function passport() {
  const book = new T.Group();
  const cover = new T.MeshStandardMaterial({
    color: 0x5932d4,
    emissive: 0x20054a,
    roughness: 0.27,
    metalness: 0.42,
  });
  const paper = new T.MeshStandardMaterial({
    color: 0xcdefff,
    roughness: 0.52,
  });
  for (const z of [-0.11, 0.11]) {
    const lid = new T.Mesh(
      new RoundedBoxGeometry(1.48, 1.97, 0.068, 3, 0.034),
      cover,
    );
    lid.position.z = z;
    book.add(lid);
  }
  const pages = new T.Mesh(
    new RoundedBoxGeometry(1.41, 1.9, 0.17, 3, 0.05),
    paper,
  );
  const spine = new T.Mesh(
    new RoundedBoxGeometry(0.15, 1.97, 0.29, 3, 0.065),
    cover,
  );
  spine.position.x = -0.68;
  book.add(pages, spine);
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const foil = ctx.createLinearGradient(0, 0, 384, 512);
  ["#76f6ff", "#ecfdff", "#b3aaff", "#ecff82", "#bbfaff"].forEach((c, i) =>
    foil.addColorStop(i / 4, c),
  );
  ctx.fillStyle = ctx.strokeStyle = foil;
  ctx.lineWidth = 3;
  ctx.strokeRect(39, 18, 325, 476);
  ctx.textAlign = "center";
  ctx.font = "bold 38px system-ui";
  ctx.fillText("PASAPORTE", 202, 88);
  ctx.font = "bold 29px monospace";
  ctx.fillText("D E K I D S", 202, 446);
  ctx.beginPath();
  ctx.arc(202, 256, 116, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(202, 256, 155, 45, -0.46, 0, Math.PI * 2);
  ctx.stroke();
  const print = new T.CanvasTexture(canvas);
  print.colorSpace = T.SRGBColorSpace;
  const title = new T.Mesh(
    new T.PlaneGeometry(1.46, 1.95),
    new T.MeshBasicMaterial({
      map: print,
      transparent: true,
      depthWrite: false,
    }),
  );
  title.position.z = 0.15;
  book.add(title);
  return { book, dispose: () => print.dispose() };
}
