// Los errores de las funciones de la base traen en `constraint` un nombre fijo
// (por ejemplo `passport_not_found`). Aquí se reconocen sin mostrar nunca el texto de la base.

export function dbErrorName(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const e = error as { constraint?: unknown; message?: unknown };
  if (typeof e.constraint === "string" && e.constraint) return e.constraint;
  return null;
}

export class PassportNotFoundError extends Error {
  constructor() {
    super("passport_not_found");
  }
}
