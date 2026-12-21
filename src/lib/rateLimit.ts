import "server-only";
import { createHmac } from "node:crypto";
import { getRateLimitSalt } from "@/lib/env";
import { getClientKey } from "@/lib/clientIp";
import { query } from "@/services/db";

// Límite de intentos por IP (PASAPORTE-CONTRATO §2). La IP nunca se guarda: solo su hash con sal.
// Cuenta y decide en la base (`pasaporte.hit_rate_limit`), así vale entre varias instancias.

// En un salón todos los celulares comparten la IP del wifi, así que lo que se limita no es abrir sino FALLAR:
//  - `openFail`: solo los intentos fallidos (ID inexistente o inválido), 60 por 10 min por IP.
//  - `open`: tope de seguridad que cuenta todos los intentos, 600 por 10 min por IP (muy por encima de un salón;
//    acota la adivinanza aunque no se pueda leer el contador de fallos sin sumar).
//  - `claim`: reclamar visita y encuesta, 200 por 10 min, cuenta todos.
// `hit_rate_limit` siempre suma 1, y la base no deja leer el contador sin sumar, por eso los fallos se anotan
// DESPUÉS de saber que fallaron (`registerFailure`) y el tope que se revisa antes es el de todos los intentos.
const LIMITS = {
  open: { max: 600, windowSeconds: 600 },
  openFail: { max: 60, windowSeconds: 600 },
  claim: { max: 200, windowSeconds: 600 },
} as const;

export type LimitKind = keyof typeof LIMITS;

export const RATE_LIMIT_MESSAGE = "Espera unos minutos y vuelve a intentarlo.";

async function hit(kind: LimitKind): Promise<boolean> {
  const ip = await getClientKey();
  const hash = createHmac("sha256", getRateLimitSalt()).update(ip).digest("hex").slice(0, 32);
  const { max, windowSeconds } = LIMITS[kind];
  const { rows } = await query<{ allowed: boolean }>("select pasaporte.hit_rate_limit($1, $2, $3) as allowed", [`${kind}:${hash}`, max, windowSeconds]);
  return rows[0]?.allowed === true;
}

/** true = se puede seguir. Cuenta el intento (sea cual sea su resultado). */
export async function allowAttempt(kind: "open" | "claim"): Promise<boolean> {
  return hit(kind);
}

/** Anota un intento fallido de abrir. true = todavía dentro del límite de fallos; false = ya pasó de 60 en 10 min. */
export async function registerOpenFailure(): Promise<boolean> {
  return hit("openFail");
}
