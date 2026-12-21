import type { PassportView, Planet, Stamp } from "@/features/passport/types";
import logo from "./logo-dekids.png";

type Ink = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export type Art = { logo: HTMLImageElement };
export type Spread = { planet?: Planet; offset: number; reserve?: number };
export const W = 640,
  H = 1060;
const night = "#130e40",
  mint = "#bfff36",
  blue = "#99faff",
  plum = "#423885";
const tau = 2 * Math.PI;
export function date(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: iso.length === 10 ? "UTC" : "America/Mexico_City",
  });
}
export function spreads(view: PassportView): Spread[] {
  const sheets: Spread[] = [{ offset: 0 }];
  for (const planet of view.planets) {
    const title = [planet.artKey, planet.name, planet.experienceName]
      .join(" ")
      .toLowerCase();
    if (title.includes("restart")) continue;
    for (let offset = 0; offset < planet.stamps.length; offset += 2)
      sheets.push({ planet, offset });
  }
  // Keep two unissued spreads after the chronological record, without fake stamps.
  const next = sheets.length * 2 + 1;
  sheets.push({ offset: 0, reserve: next }, { offset: 0, reserve: next + 2 });
  return sheets;
}
async function load(src: string | { src: string }) {
  const img = new Image();
  img.src = typeof src === "string" ? src : src.src;
  await img.decode();
  return img;
}
export async function assets(): Promise<Art> {
  return { logo: await load(logo) };
}
function seed(id: string) {
  let n = 999;
  for (const ch of id) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
function gradient(c: Ink, colors: string[], x = 0, y = 0, w = W, h = H) {
  const g = c.createLinearGradient(x, y, w, h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function text(
  c: Ink,
  value: string,
  y: number,
  size: number,
  color: Paint,
  x = 320,
  width = 530,
  font = "system-ui",
  weight = 700,
) {
  c.font = weight + " " + size + "px " + font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(value, x, y, width);
}
function ring(
  c: Ink,
  x: number,
  y: number,
  r: number,
  color: Paint,
  width = 2,
  height = r,
  angle = 0,
) {
  c.beginPath();
  c.ellipse(x, y, r, height, angle, 0, tau);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function star(c: Ink, x: number, y: number, r: number, ink: Paint) {
  c.fillStyle = ink;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? r * 0.25 : r;
    c.lineTo(
      x + length * Math.cos((i * tau) / 8),
      y + length * Math.sin((i * tau) / 8),
    );
  }
  c.closePath();
  c.fill();
}
function box(
  c: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  ink: Paint,
  width = 2,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke();
}
function stars(c: Ink, id: string) {
  const rand = seed(id);
  for (let i = 0; i < 230; i++) {
    c.globalAlpha = 0.25 + 0.7 * rand();
    star(
      c,
      rand() * W,
      rand() * H,
      i % 17 ? 1 + rand() * 3 : 6 + rand() * 8,
      blue,
    );
  }
  c.globalAlpha = 1;
}
function foil(c: Ink) {
  return gradient(c, [
    "#e2ffff",
    "#81ecff",
    "#f6cbff",
    "#eaffb3",
    "#68e4ff",
    "#fdd2ff",
    "#d8ffff",
  ]);
}
function brand(c: Ink, img: HTMLImageElement, x: number, y: number, w: number) {
  const h = (w * img.naturalHeight) / img.naturalWidth;
  c.save();
  c.shadowBlur = 6;
  c.shadowOffsetY = 5;
  c.shadowColor = "#070122bb";
  c.drawImage(img, x - w / 2, y - h / 2, w, h);
  c.restore();
}
function cover(c: Ink, view: PassportView, art: Art) {
  c.fillStyle = gradient(c, ["#322178", "#100a38", "#3c1a85", "#130b36"]);
  c.fillRect(0, 0, W, H);
  const metal = foil(c);
  stars(c, "Dekids");
  c.save();
  c.setLineDash([7, 6]);
  c.lineCap = "round";
  box(c, 51, 23, 565, 1015, 34, "#05031c", 5);
  box(c, 51, 21, 565, 1015, 34, "#c7b4ffb0", 2.5);
  c.restore();
  box(c, 56, 32, 552, 996, 26, "#ad9eff99");
  c.fillStyle = gradient(
    c,
    ["#050925", "#7063ba", "#261449", "#0c0830", "#a495ff55"],
    0,
    0,
    47,
    0,
  );
  c.fillRect(0, 0, 47, H);
  c.setLineDash([7, 6]);
  c.strokeStyle = "#fff8";
  c.beginPath();
  c.moveTo(37, 0);
  c.lineTo(37, H);
  c.stroke();
  c.setLineDash([]);
  brand(c, art.logo, 332, 171, 215);
  text(c, "PASAPORTE", 356, 78, "#060320", 332, 486);
  text(c, "PASAPORTE", 351, 78, metal, 332, 486);
  text(
    c,
    "I N T E R P L A N E T A R I O",
    419,
    25,
    blue,
    332,
    470,
    "monospace",
  );
  c.save();
  c.translate(332, 664);
  ring(c, 0, 0, 179, metal, 3);
  c.setLineDash([2, 10]);
  ring(c, 0, 0, 166, metal, 8);
  c.setLineDash([]);
  ring(c, 0, 0, 139, metal, 2);
  ring(c, 0, 0, 235, metal, 6, 52, -0.47);
  ring(c, 0, 0, 225, metal, 1.5, 67, -0.47);
  for (let i = 0; i < 4; i++) {
    star(c, 0, -180, 19, metal);
    c.rotate(Math.PI / 2);
  }
  // Engraved meridians inside the orbital seal.
  c.fillStyle = night;
  c.beginPath();
  c.arc(0, 0, 115, 0, tau);
  c.fill();
  c.rotate(-0.47);
  ring(c, 0, 0, 114, metal, 6);
  for (const radius of [39, 82]) ring(c, 0, 0, radius, metal, 3, 114);
  for (const y of [-66, -36, 0, 36, 66])
    ring(c, 0, y, Math.sqrt(114 ** 2 - y * y), metal, 3, 11);
  star(c, 87, -75, 34, metal);
  star(c, -108, 58, 17, metal);
  c.restore();
  text(c, view.code, 921, 42, metal, 332, 480, "monospace");
  for (let j = 0; j < 31; j++) {
    c.fillStyle = metal;
    c.fillRect(210 + j * 8, 962, j % 3 ? 2 : 5, 20);
  }
}
type Outline = Pick<
  Ink,
  "moveTo" | "lineTo" | "bezierCurveTo" | "arc" | "closePath"
>;
function badgeShape(c: Ink, shape: Planet["stampShape"]) {
  c.beginPath();
  traceBadge(c, shape);
}
export function traceBadge(c: Outline, shape: Planet["stampShape"]) {
  if (shape === "shield") {
    c.moveTo(-0.85, -0.82);
    c.lineTo(0.85, -0.82);
    c.bezierCurveTo(0.86, 0.4, 0.71, 0.64, 0, 1);
    c.bezierCurveTo(-0.71, 0.64, -0.86, 0.4, -0.85, -0.82);
  } else if (shape === "drop") {
    c.moveTo(0, -1);
    c.bezierCurveTo(2, 1.5, -2, 1.5, 0, -1);
  } else if (shape === "circle") c.arc(0, 0, 1, 0, tau);
  else {
    const count = shape === "hex" ? 6 : shape === "star" ? 10 : 4;
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count - Math.PI / 2,
        r = count === 10 && i % 2 ? 0.68 : 1;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  c.closePath();
}
export function badge(
  c: Ink,
  planet: Planet,
  stamp: Stamp,
  x: number,
  y: number,
  r: number,
) {
  const rand = seed(planet.artKey + stamp.sessionId);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  const ink = gradient(
    c,
    ["#bffaff", "#7869ed", "#ffceee", "#fbffad", "#6cfaed", "#806bf9"],
    -1,
    -1,
    1,
    1,
  );
  badgeShape(c, planet.stampShape);
  c.shadowColor = "#20125588";
  c.shadowOffsetY = r * 0.07;
  c.shadowBlur = r * 0.085;
  c.fillStyle = plum;
  c.fill();
  c.shadowColor = "transparent";
  for (let depth = 5; depth >= 1; depth--) {
    c.save();
    c.translate(0, depth * 0.01);
    badgeShape(c, planet.stampShape);
    c.fillStyle = depth % 2 ? "#34236e" : "#967bca";
    c.fill();
    c.restore();
  }
  badgeShape(c, planet.stampShape);
  c.fillStyle = ink;
  c.fill();
  c.lineWidth = 0.025;
  c.strokeStyle = night;
  c.stroke();
  c.save();
  c.scale(0.91, 0.91);
  badgeShape(c, planet.stampShape);
  c.strokeStyle = "#fff";
  c.lineWidth = 0.022;
  c.stroke();
  c.restore();
  c.scale(0.005, 0.005);
  const size =
    planet.stampShape === "drop" || planet.stampShape === "diamond" ? 0.8 : 1;
  c.scale(size, size);
  c.beginPath();
  c.arc(0, 0, 121, 0, tau);
  c.fillStyle = night;
  c.fill();
  ring(c, 0, 0, 112, "#cceaff", 2);
  c.setLineDash([2, 7]);
  ring(c, 0, 0, 102, blue, 4);
  c.setLineDash([]);
  for (let i = 0; i < 13; i++)
    star(c, rand() * 142 - 71, rand() * 115 - 68, 2 + rand() * 5, "#fff");
  const metal = gradient(
    c,
    [mint, blue, "#f4b5ff", planet.color],
    -68,
    -60,
    53,
    53,
  );
  if (planet.artKey.toLowerCase().includes("antigravedad")) {
    c.save();
    c.rotate(0.36);
    c.beginPath();
    c.moveTo(-19, 29);
    c.quadraticCurveTo(-41, -21, 0, -78);
    c.quadraticCurveTo(41, -21, 19, 29);
    c.lineTo(42, 50);
    c.lineTo(15, 42);
    c.lineTo(-15, 42);
    c.lineTo(-42, 50);
    c.closePath();
    c.fillStyle = metal;
    c.fill();
    ring(c, 0, -14, 11, night, 7);
    star(c, 0, 61, 16, mint);
    c.restore();
  } else {
    c.fillStyle = metal;
    c.beginPath();
    c.arc(0, 0, 54, 0, tau);
    c.fill();
    ring(c, 0, 0, 84, "white", 6, 17, -0.35 - rand() * 0.5);
  }
  star(c, Math.cos(rand() * tau) * 65, -51, 13, "#ffffcd");
  c.restore();
}
export function cloudSeeds() {
  const random = seed("dekids-nebula");
  return Float32Array.from({ length: 2100 * 3 }, random);
}
function drawCloud(c: Ink) {
  const seeds = cloudSeeds();
  c.save();
  c.translate(320, 445);
  c.rotate(-0.4);
  for (let i = 0; i < seeds.length; i += 3) {
    const r = seeds[i] ** 0.75;
    const a =
      r * 5 + (Math.floor(seeds[i + 1] * 3) * tau) / 3 + seeds[i + 2] * 1.5;
    c.fillStyle = ["#93ffff", "#ff97ff", "#faffff"][(i % 7) % 3];
    c.globalAlpha = 0.3 + seeds[i + 1] * 0.7;
    c.beginPath();
    c.arc(
      193 * r * Math.cos(a),
      130 * r * Math.sin(a) + 48 * (seeds[i + 1] - 0.5),
      1 + 3 * seeds[i + 2] ** 4,
      0,
      tau,
    );
    c.fill();
  }
  c.restore();
}
function securityPrint(c: Ink, x: number, y: number, color: string) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = color;
  c.lineWidth = 1.4;
  for (let j = 0; j < 24; j++) {
    c.beginPath();
    for (let i = 0; i <= 360; i++) {
      const a = (i * tau) / 360;
      const r = 177 + Math.sin(18 * a + j * 0.12) * 22 + j * 3;
      c.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    c.stroke();
  }
  c.restore();
}
function hologram(c: Ink, art: Art, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r / 160, r / 160);
  const g =
    c.createConicGradient?.(0.25, 0, 0) ??
    c.createLinearGradient(-140, -130, 140, 130);
  [
    "#99faff",
    "#ae93ff",
    "#fffadb",
    "#9afbdc",
    "#93a4ff",
    "#ffbeed",
    "#fffdd9",
    "#99faff",
  ].forEach((color, i) => g.addColorStop(i / 7, color));
  c.beginPath();
  c.arc(0, 0, 160, 0, tau);
  c.fillStyle = g;
  c.fill();
  ring(c, 0, 0, 159, "#e3fcff", 3);
  ring(c, 0, 0, 148, night, 2);
  c.setLineDash([2, 8]);
  ring(c, 0, 0, 137, night, 10);
  c.setLineDash([]);
  c.beginPath();
  c.arc(0, 0, 119, 0, tau);
  c.fillStyle = "#171044";
  c.fill();
  brand(c, art.logo, 0, 0, 178);
  c.restore();
}
function stationery(c: Ink) {
  c.fillStyle = gradient(c, ["#d4e1fc", "#fffdf1", "#f5effb", "#cceeee"]);
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) ring(c, 652, 1100, 170 + i * 15, "#6249a321", 1);
  box(c, 26, 26, 588, 1008, 22, "#554e8e69");
  box(c, 35, 35, 570, 990, 18, "#554e8e33");
}
function emptySpread(c: Ink, art: Art, number: number) {
  stationery(c);
  text(c, "ANTIGRAVEDAD", 119, 48, plum);
  for (const y of [348, 727]) {
    securityPrint(c, 320, y, "#6249a312");
    c.setLineDash([7, 11]);
    ring(c, 320, y, 139, "#55468b66", 4);
    c.setLineDash([]);
    star(c, 320, y, 32, "#714ba938");
  }
  text(
    c,
    String(number).padStart(2, "0"),
    964,
    37,
    plum,
    320,
    100,
    "monospace",
  );
  if (number % 2 === 0) hologram(c, art, 511, 920, 68);
}
export function page(
  view: PassportView,
  spread: Spread,
  side: "cover" | "left" | "right",
  art: Art,
  spatial = false,
) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  if (side === "cover") {
    cover(c, view, art);
    return canvas;
  }
  const left = side === "left",
    p = spread.planet,
    tone = p?.color || "#7152fd",
    stamps = p?.stamps ?? [];
  if (spread.reserve) emptySpread(c, art, spread.reserve + (left ? 0 : 1));
  else if (left) {
    c.fillStyle = gradient(c, [night, tone, night]);
    c.fillRect(0, 0, W, H);
    c.fillStyle = gradient(c, ["#0c053cbb", "#17063718", "#080824da"]);
    c.fillRect(0, 0, W, H);
    stars(c, p?.artKey || "ID");
    box(c, 21, 21, 598, 1018, 28, "#c0e8ff85");
    if (!p) {
      text(c, "CREDENCIAL", 116, 43, blue, 316, 460, "monospace");
      securityPrint(c, 316, 353, "#b8eaff55");
      hologram(c, art, 316, 353, 168);
      text(c, view.alias || "Explorador", 591, 68, "white");
      text(c, view.code, 685, 58, mint, 312, 534, "monospace");
      text(c, "Desde el " + date(view.since), 766, 42, blue);
      const visits = view.planets.filter((v) => v.visited).length;
      const count = view.planets.reduce((n, v) => n + v.stamps.length, 0);
      box(c, 60, 832, 503, 164, 36, "#b9ecff77");
      [visits, count].forEach((n, i) => {
        text(c, String(n), 885, 62, "white", 185 + 248 * i);
        text(c, i ? "Sellos" : "Planetas", 951, 39, blue, 185 + 248 * i);
      });
    } else {
      hologram(c, art, 316, 134, 86);
      text(c, p.name, 286, 71, "#fff", 312, 536);
      if (spatial && p.visited) {
        const shade = c.createRadialGradient(320, 590, 0, 320, 590, 223);
        shade.addColorStop(0, "#03011abb");
        shade.addColorStop(1, "#03011a00");
        c.fillStyle = shade;
        c.fillRect(90, 350, 460, 480);
      } else {
        const g = c.createRadialGradient(254, 490, 9, 320, 565, 188);
        g.addColorStop(0, blue);
        g.addColorStop(0.42, tone);
        g.addColorStop(1, night);
        c.fillStyle = p.visited ? g : "#110c2a";
        c.beginPath();
        c.arc(314, 568, 174, 0, tau);
        c.fill();
        ring(c, 314, 568, 233, p.visited ? foil(c) : "#d9deff88", 7, 44, -0.35);
      }
      text(
        c,
        p.visited ? "Explorado" : "Bloqueado",
        860,
        50,
        p.visited ? mint : blue,
      );
      text(
        c,
        "PLANETA  " + String(view.planets.indexOf(p) + 1).padStart(2, "0"),
        951,
        34,
        blue,
        314,
        520,
        "monospace",
      );
    }
  } else {
    stationery(c);
    text(c, p ? "Sellos · " + stamps.length : "Origen", 113, 62, night);
    if (!p) {
      securityPrint(c, 320, 445, "#5533be33");
      const g = c.createRadialGradient(320, 445, 0, 320, 445, 227);
      g.addColorStop(0, "#5a39cb");
      g.addColorStop(0.55, "#291662");
      g.addColorStop(0.94, "#080727");
      g.addColorStop(1, "#6042a5");
      c.fillStyle = g;
      c.beginPath();
      c.arc(320, 445, 227, 0, tau);
      c.fill();
      ring(c, 320, 445, 230, foil(c), 8);
      c.setLineDash([3, 11]);
      ring(c, 320, 445, 246, plum, 4);
      c.setLineDash([]);
      if (!spatial) drawCloud(c);
      text(c, "Conoce a tu Deki", 790, 56, night);
      text(c, "próximamente", 860, 56, plum);
    } else
      for (let i = 0; i < 2; i++) {
        const stamp = stamps[spread.offset + i],
          y = 333 + i * 398;
        if (stamp) badge(c, p, stamp, 320, y, 151);
        else {
          c.setLineDash([13, 11]);
          ring(c, 320, y, 121, "#59478e77", 5);
          c.setLineDash([]);
          star(c, 320, y, 45, "#56478044");
        }
        text(
          c,
          stamp ? date(stamp.date) : "",
          y + 191,
          42,
          stamp ? night : plum,
        );
      }
    if (p?.nextSession)
      text(c, "Próxima · " + date(p.nextSession.date), 985, 36, plum);
  }
  c.fillStyle = left
    ? gradient(c, ["#0000", "#0e063099"], 536, 0, W, 0)
    : gradient(c, ["#1a0a4d77", "#0000"], 0, 0, 93, 0);
  c.fillRect(0, 0, W, H);
  return canvas;
}
