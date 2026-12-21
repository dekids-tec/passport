/** Por qué el panel de Abrir muestra un aviso (`?e=`). */
export type OpenError = "notfound" | "limit" | "invalid" | "gone" | "error";

export type OpenState = { error: OpenError | null };

export const OPEN_ERROR_MESSAGES: Record<OpenError, string> = {
  notfound: "No encontramos ese Dekidser ID. Revisa los números de tu tarjeta.",
  invalid: "Escribe los 7 números de tu Dekidser ID.",
  limit: "Espera unos minutos y vuelve a intentarlo.",
  gone: "Este pasaporte ya no está disponible. Abre otro o pide ayuda al equipo.",
  error: "Algo salió mal. Inténtalo otra vez en un momento.",
};

export function parseOpenError(value: unknown): OpenError | null {
  return value === "notfound" || value === "limit" || value === "invalid" || value === "gone" || value === "error" ? value : null;
}
