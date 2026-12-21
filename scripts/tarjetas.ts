import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { qrSvg } from "../src/features/event/utils/qr";

// Genera `scripts/tarjetas.pdf`: una tarjeta por Dekidser ID, 4 por hoja carta, con marcas de corte.
//   pnpm tarjetas            lee `scripts/tarjetas.txt` (un ID por línea; sirve pegar tal cual el resultado del SQL)
//   pnpm tarjetas --ejemplo  20 IDs de ejemplo (para ver el diseño sin datos reales)
// El QR de cada tarjeta apunta a `APP_URL/p/<ID>`. El diseño es `scripts/tarjetas/tarjeta.html` y `tarjeta.css`
// (de Haiku); la hoja es `scripts/tarjetas/hoja.css`. El PDF se hace con Chrome sin pantalla (no hay dependencias nuevas).
const dir = resolve(import.meta.dirname);
const CODE = /DK-\d{3}-\d{4}/g;
const PER_PAGE = 4;

function fail(message: string): never {
  console.error(`tarjetas: ${message}`);
  process.exit(1);
}

function appUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (!raw) fail("falta APP_URL (por ejemplo https://passport.dekids.com.mx). Ponla en .env.local o al correr: APP_URL=... pnpm tarjetas");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail("APP_URL no es una dirección válida.");
  }
  return url.origin + url.pathname.replace(/\/+$/, "");
}

function chromePath(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  const found = candidates.find((c) => c && existsSync(c));
  return found ?? fail("no encontré Google Chrome. Instálalo o indica su ruta: CHROME_PATH='/ruta/a/chrome' pnpm tarjetas");
}

function readCodes(): string[] {
  if (process.argv.includes("--ejemplo")) return Array.from({ length: 20 }, (_, i) => `DK-${String(100 + i * 37).padStart(3, "0")}-${String(1000 + i * 413).padStart(4, "0")}`);
  const file = join(dir, "tarjetas.txt");
  if (!existsSync(file)) fail("no existe scripts/tarjetas.txt. Pega ahí los IDs (uno por línea) o usa: pnpm tarjetas --ejemplo");
  const found = readFileSync(file, "utf8").match(CODE) ?? [];
  const unique = [...new Set(found)];
  if (unique.length === 0) fail("scripts/tarjetas.txt no tiene ningún ID con el formato DK-123-4567.");
  return unique;
}

function main() {
  const base = appUrl();
  const codes = readCodes();
  const template = readFileSync(join(dir, "tarjetas", "tarjeta.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  for (const marker of ["{{CODE}}", "{{QR_SVG}}", "{{URL}}"]) if (!template.includes(marker)) fail(`la plantilla no tiene el marcador ${marker}.`);
  const css = readFileSync(join(dir, "tarjetas", "hoja.css"), "utf8") + "\n" + readFileSync(join(dir, "tarjetas", "tarjeta.css"), "utf8");

  const cell = (code: string) => {
    const url = `${base}/p/${code}`;
    const card = template.replaceAll("{{CODE}}", code).replaceAll("{{URL}}", url).replaceAll("{{QR_SVG}}", qrSvg(url));
    return `<div class="celda">${card}<i class="corte-i"></i><i class="corte-d"></i><i class="v1"></i><i class="v2"></i><i class="v3"></i><i class="v4"></i></div>`;
  };
  const pages: string[] = [];
  for (let i = 0; i < codes.length; i += PER_PAGE) pages.push(`<section class="hoja">${codes.slice(i, i + PER_PAGE).map(cell).join("")}</section>`);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tarjetas Dekids</title><style>${css}</style></head><body>${pages.join("")}</body></html>`;

  const work = mkdtempSync(join(tmpdir(), "tarjetas-"));
  try {
    const htmlFile = join(work, "tarjetas.html");
    const profile = join(work, "perfil");
    mkdirSync(profile);
    writeFileSync(htmlFile, html);
    const out = join(dir, "tarjetas.pdf");
    const run = spawnSync(
      chromePath(),
      ["--headless=new", "--disable-gpu", "--no-sandbox", `--user-data-dir=${profile}`, "--no-pdf-header-footer", `--print-to-pdf=${out}`, `file://${htmlFile}`],
      { encoding: "utf8", timeout: 60_000 },
    );
    if (!existsSync(out) || run.status !== 0) fail(`Chrome no pudo crear el PDF.\n${run.stderr?.slice(-400) ?? ""}`);
    console.log(`tarjetas: ${codes.length} tarjetas en ${pages.length} hoja(s) → scripts/tarjetas.pdf (QR a ${base}/p/<ID>)`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
