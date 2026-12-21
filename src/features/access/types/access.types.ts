/** Por qué el panel de Abrir muestra un aviso (`?e=`). */
export type OpenError = "notfound" | "limit" | "invalid" | "gone" | "error";

export type OpenState = { error: OpenError | null };

export const OPEN_ERROR_MESSAGES: Record<OpenError, string> = {
  notfound: "Ese DekidserID no existe. Revisa los números de tu pase de abordaje.",
  invalid: "Faltan números: son 7 dígitos.",
  limit: "Demasiados intentos. Espera unos minutos y prueba otra vez.",
  gone: "Este pasaporte ya no está activo. Abre otro o escribe al equipo Dekids.",
  error: "Algo falló. Intenta de nuevo en un momento.",
};

export function parseOpenError(value: unknown): OpenError | null {
  return value === "notfound" || value === "limit" || value === "invalid" || value === "gone" || value === "error" ? value : null;
}
