"use server";

import { revalidatePath } from "next/cache";
import { PassportNotFoundError } from "@/lib/dbErrors";
import { clearWelcome } from "@/lib/flashStore";
import { readSession } from "@/lib/session";
import { AliasInvalidError, saveAlias } from "@/features/passport/services/passport.service";

export type AliasState = { status: "idle" | "saved" | "error"; message: string | null };

const ALIAS_MESSAGES = {
  invalid: "Ese apodo no se puede usar. Usa de 2 a 20 letras o números, sin tu nombre real.",
  blocked: "Elige otro apodo.",
  session: "Abre tu pasaporte otra vez para guardar tu apodo.",
  error: "No pudimos guardar tu apodo. Inténtalo otra vez.",
} as const;

/** Se llama al mostrarse la bienvenida de primera vez: la cookie vale una sola vez. */
export async function consumeWelcomeAction(): Promise<void> {
  await clearWelcome();
}

/** (SIN USO en la app por ahora; el alias será el nombre del Deki.) Campo `alias`. Guarda el apodo del explorador activo en este dispositivo. Para `useActionState`. */
export async function saveAliasAction(_prev: AliasState, formData: FormData): Promise<AliasState> {
  try {
    const session = await readSession();
    if (!session) return { status: "error", message: ALIAS_MESSAGES.session };
    const raw = formData.get("alias");
    const alias = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
    await saveAlias(session.active, alias);
    await clearWelcome();
    revalidatePath("/pasaporte");
    return { status: "saved", message: null };
  } catch (error) {
    if (error instanceof AliasInvalidError) return { status: "error", message: error.blocked ? ALIAS_MESSAGES.blocked : ALIAS_MESSAGES.invalid };
    if (error instanceof PassportNotFoundError) return { status: "error", message: ALIAS_MESSAGES.session };
    console.error("saveAliasAction:", error instanceof Error ? error.message : error);
    return { status: "error", message: ALIAS_MESSAGES.error };
  }
}
