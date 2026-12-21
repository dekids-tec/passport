// Dekidser ID (DK-000-0000): normalización de lo que escribe el niño y rutas internas seguras.
// El dígito de control lo valida la base; aquí solo se arma el formato.

/** "4827135", "DK4827135" o "dk-482-7135" -> "DK-482-7135". Null si no son 7 dígitos. */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!/^(dk)?[\s-]*[\d\s-]+$/i.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length !== 7) return null;
  return `DK-${digits.slice(0, 3)}-${digits.slice(3)}`;
}

const NEXT_FALLBACK = "/pasaporte";

/** Solo rutas internas (`/pasaporte`, `/v/<token>`). Cualquier otra cosa vuelve a `/pasaporte`. */
export function safeNext(input: unknown): string {
  if (typeof input !== "string") return NEXT_FALLBACK;
  if (!/^\/(pasaporte|v\/[A-Za-z0-9_-]{16,128})\/?$/.test(input)) return NEXT_FALLBACK;
  return input;
}

/** El token de una sesión: texto URL segura de 24 o más caracteres. */
export function isValidToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(token);
}
