import "server-only";
import { cookies } from "next/headers";
import { safeNext } from "@/lib/code";
import { FLASH_COOKIE, NEXT_COOKIE, WELCOME_COOKIE, flashOptions, welcomeOptions } from "@/lib/flash";

// Lectura y escritura de las cookies cortas (ver `lib/flash.ts`). Escribir y borrar solo desde server
// actions y route handlers; las páginas solo leen.

export async function readFlash(): Promise<string | undefined> {
  return (await cookies()).get(FLASH_COOKIE)?.value;
}
export async function setFlash(value: string): Promise<void> {
  (await cookies()).set(FLASH_COOKIE, value, flashOptions());
}
export async function clearFlash(): Promise<void> {
  (await cookies()).delete(FLASH_COOKIE);
}

/** La ruta interna pendiente; si no hay o no es válida, `/pasaporte`. */
export async function readNext(): Promise<string> {
  return safeNext((await cookies()).get(NEXT_COOKIE)?.value);
}
export async function clearNext(): Promise<void> {
  (await cookies()).delete(NEXT_COOKIE);
}

export async function readWelcome(): Promise<string | undefined> {
  return (await cookies()).get(WELCOME_COOKIE)?.value;
}
export async function setWelcome(code: string): Promise<void> {
  (await cookies()).set(WELCOME_COOKIE, code, welcomeOptions());
}
export async function clearWelcome(): Promise<void> {
  (await cookies()).delete(WELCOME_COOKIE);
}
