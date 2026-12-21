import type { ClaimResult, Planet, PassportView, Stamp, StampShape } from "@/features/passport/types/passport.types";

// La base devuelve jsonb con la forma de `PassportView` (PASAPORTE-CONTRATO §3 y §4). Se revisa
// la forma antes de entregarla a las pantallas y a los componentes de Codex: si la base cambia,
// el error aparece aquí, con nombre, y no como una pantalla rota.

const SHAPES: readonly StampShape[] = ["circle", "hex", "star", "shield", "drop", "diamond"];

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function str(v: unknown, field: string): string {
  if (typeof v !== "string") throw new Error(`Respuesta de la base inválida: ${field} debe ser texto.`);
  return v;
}
function strOrNull(v: unknown, field: string): string | null {
  if (v === null || v === undefined) return null;
  return str(v, field);
}

export function parseStamp(raw: unknown): Stamp {
  if (!isObject(raw)) throw new Error("Respuesta de la base inválida: sello.");
  const source = raw.source;
  if (source !== "qr" && source !== "attendance") throw new Error("Respuesta de la base inválida: source del sello.");
  return {
    sessionId: str(raw.sessionId, "sessionId"),
    experienceName: str(raw.experienceName, "experienceName"),
    date: str(raw.date, "date"),
    source,
  };
}

export function parsePlanet(raw: unknown): Planet {
  if (!isObject(raw)) throw new Error("Respuesta de la base inválida: planeta.");
  const shape = raw.stampShape;
  if (typeof shape !== "string" || !SHAPES.includes(shape as StampShape)) throw new Error("Respuesta de la base inválida: stampShape.");
  const stamps = Array.isArray(raw.stamps) ? raw.stamps.map(parseStamp) : [];
  const next = raw.nextSession;
  let nextSession: Planet["nextSession"] = null;
  if (isObject(next)) nextSession = { date: str(next.date, "nextSession.date"), name: str(next.name, "nextSession.name") };
  return {
    id: str(raw.id, "id"),
    name: str(raw.name, "name"),
    experienceName: str(raw.experienceName, "experienceName"),
    artKey: str(raw.artKey, "artKey"),
    color: str(raw.color, "color"),
    stampShape: shape as StampShape,
    visited: raw.visited === true,
    stamps,
    nextSession,
  };
}

export function parsePassportView(raw: unknown): PassportView {
  if (!isObject(raw)) throw new Error("Respuesta de la base inválida: libreta.");
  return {
    code: str(raw.code, "code"),
    alias: strOrNull(raw.alias, "alias"),
    since: str(raw.since, "since"),
    planets: Array.isArray(raw.planets) ? raw.planets.map(parsePlanet) : [],
    deki: null, // v1: el Deki propio llega después
  };
}

/** Une el sello que devuelve `claim_visit` con su planeta de la libreta. */
export function buildClaim(result: string, rawStamp: unknown, view: PassportView, rawPlanet?: unknown): ClaimResult {
  if (result === "no_ticket") return { result: "no_ticket" };
  if (result === "stamped" || result === "already_stamped") {
    const stamp = parseStamp(rawStamp);
    const planet = isObject(rawPlanet) ? parsePlanet(rawPlanet) : view.planets.find((p) => p.stamps.some((s) => s.sessionId === stamp.sessionId));
    if (!planet) throw new Error("El sello no aparece en ningún planeta de la libreta.");
    return { result, stamp, planet };
  }
  return { result: "expired" };
}
