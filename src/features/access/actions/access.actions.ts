"use server";

import { redirect } from "next/navigation";
import { normalizeCode } from "@/lib/code";
import { clearFlash, clearNext, clearWelcome, readNext, setFlash } from "@/lib/flashStore";
import { readSession, writeSession } from "@/lib/session";
import { withoutExplorer } from "@/lib/sessionToken";
import { openAndRemember } from "@/features/access/services/openSession.service";
import type { OpenState } from "@/features/access/types/access.types";

// Server Actions de acceso. Para usarse con `useActionState`; al abrir bien, redirigen.

/**
 * Campo `code` (los 7 números o el ID completo). El destino (`/pasaporte` o `/v/<token>`) viene de la
 * cookie corta `pasaporte_next`, no del formulario ni de la dirección; se borra al usarse.
 */
export async function openPassportAction(_prev: OpenState, formData: FormData): Promise<OpenState> {
  const outcome = await openAndRemember(formData.get("code"));
  if (!outcome.ok) return { error: outcome.error };
  const next = await readNext();
  await clearNext();
  redirect(next);
}

/** Se llama al mostrarse la hoja abierta desde el servidor: el aviso (cookie) vale una sola vez. */
export async function consumeFlashAction(): Promise<void> {
  await clearFlash();
}

/** "Agregar otro explorador": vuelve a `/` con la hoja de Abrir abierta (cookie de un solo uso). */
export async function requestOpenAction(): Promise<void> {
  await setFlash("open");
  redirect("/");
}

/** Campo `code`: uno de los ID ya abiertos en este dispositivo. */
export async function switchExplorerAction(formData: FormData): Promise<void> {
  const code = normalizeCode(formData.get("code"));
  const session = await readSession();
  if (session && code && session.codes.includes(code)) await writeSession({ ...session, active: code });
  redirect("/pasaporte");
}

/** Campo `code`: el ID a quitar de este dispositivo ("Cerrar este pasaporte"). */
export async function closePassportAction(formData: FormData): Promise<void> {
  const code = normalizeCode(formData.get("code"));
  const session = await readSession();
  const rest = session && code ? withoutExplorer(session, code) : session;
  await writeSession(rest);
  if (!rest) await clearWelcome();
  redirect(rest ? "/pasaporte" : "/");
}
