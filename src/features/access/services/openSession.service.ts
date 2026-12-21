import { normalizeCode } from "@/lib/code";
import { PassportNotFoundError } from "@/lib/dbErrors";
import { setWelcome } from "@/lib/flashStore";
import { allowAttempt, registerOpenFailure } from "@/lib/rateLimit";
import { readSession, writeSession } from "@/lib/session";
import { withExplorer } from "@/lib/sessionToken";
import { openPassport } from "@/features/access/services/open.service";
import type { OpenError } from "@/features/access/types/access.types";

export type OpenOutcome = { ok: true; firstTime: boolean } | { ok: false; error: OpenError };

/**
 * Valida el ID con la base (con límite de intentos) y lo agrega a la sesión de este dispositivo.
 * Solo se llama desde una server action o un route handler: escribe la cookie.
 */
export async function openAndRemember(rawCode: unknown): Promise<OpenOutcome> {
  const code = normalizeCode(rawCode);
  if (!code) {
    const within = await registerOpenFailure().catch(() => true);
    return { ok: false, error: within ? "invalid" : "limit" };
  }
  try {
    if (!(await allowAttempt("open"))) return { ok: false, error: "limit" };
    const opened = await openPassport(code);
    await writeSession(withExplorer(await readSession(), opened.code));
    // La bienvenida se decide aquí, del lado del servidor (lo que devuelve `open_passport`).
    if (opened.firstTime) await setWelcome(opened.code);
    return { ok: true, firstTime: opened.firstTime };
  } catch (error) {
    if (error instanceof PassportNotFoundError) {
      // Solo los fallos cuentan para el límite de 60 por 10 min (el wifi del salón es una sola IP).
      const within = await registerOpenFailure().catch(() => true);
      return { ok: false, error: within ? "notfound" : "limit" };
    }
    console.error("openAndRemember:", error instanceof Error ? error.message : error);
    return { ok: false, error: "error" };
  }
}
