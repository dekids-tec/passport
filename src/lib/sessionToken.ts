import { createHmac, timingSafeEqual } from "node:crypto";

// Parte pura de la sesión (sin cookies): firmar, verificar y manejar la lista de explorador.
export const MAX_EXPLORERS = 5;
export const SESSION_COOKIE_NAME = "pasaporte_session";
const CODE_FORMAT = /^DK-\d{3}-\d{4}$/;

export type Session = { codes: string[]; active: string };

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function encodeSession(session: Session, secret: string): string {
  const body = Buffer.from(JSON.stringify({ v: 1, c: session.codes, a: session.active })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

/** Null si la firma no coincide o el contenido no tiene la forma esperada. */
export function decodeSession(value: string | undefined, secret: string): Session | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { v?: number; c?: unknown; a?: unknown };
    if (data.v !== 1 || !Array.isArray(data.c) || typeof data.a !== "string") return null;
    const codes = data.c.filter((c): c is string => typeof c === "string" && CODE_FORMAT.test(c)).slice(0, MAX_EXPLORERS);
    if (codes.length === 0 || !codes.includes(data.a)) return null;
    return { codes, active: data.a };
  } catch {
    return null;
  }
}

/** Agrega (o reactiva) un ID. Si ya hay 5, sale el más antiguo que no sea el nuevo. */
export function withExplorer(session: Session | null, code: string): Session {
  const rest = (session?.codes ?? []).filter((c) => c !== code);
  const codes = [...rest, code].slice(-MAX_EXPLORERS);
  return { codes, active: code };
}

export function withoutExplorer(session: Session, code: string): Session | null {
  const codes = session.codes.filter((c) => c !== code);
  if (codes.length === 0) return null;
  return { codes, active: session.active === code ? codes[codes.length - 1] : session.active };
}

