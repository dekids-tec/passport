import "server-only";
import { cookies } from "next/headers";
import { getSessionSecret } from "@/lib/env";
import { SESSION_COOKIE_NAME, decodeSession, encodeSession, type Session } from "@/lib/sessionToken";

// Sesión de pasaporte (PASAPORTE-CONTRATO §2). Cookie firmada con HMAC que guarda hasta 5
// Dekidser ID abiertos en este dispositivo y cuál está activo. Es solo una lista: ninguna página
// confía en ella para mostrar datos; siempre vuelve a pedir la libreta a la base.

export const SESSION_COOKIE = SESSION_COOKIE_NAME;
const MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value, getSessionSecret());
}

/** Solo desde server actions y route handlers. `null` borra la cookie. */
export async function writeSession(session: Session | null): Promise<void> {
  const store = await cookies();
  if (!session) {
    store.delete(SESSION_COOKIE);
    return;
  }
  store.set(SESSION_COOKIE, encodeSession(session, getSessionSecret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}
