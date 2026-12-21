"use server";

import { isValidToken } from "@/lib/code";
import { eventLiveState } from "@/features/event/services/event.service";
import type { EventLiveState } from "@/features/event/types/event.types";

/** Pantalla del proyector para `token`; la usa el refresco cada 5 s. Nunca lanza: si falla, devuelve null. */
export async function refreshEventScreenAction(token: string): Promise<EventLiveState | null> {
  try {
    if (typeof token !== "string" || !isValidToken(token)) return { kind: "message", message: "invalid" };
    return await eventLiveState(token);
  } catch (error) {
    console.error("refreshEventScreenAction:", error instanceof Error ? error.message : error);
    return null;
  }
}
