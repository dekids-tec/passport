import { dbErrorName } from "@/lib/dbErrors";
import { getAppUrl } from "@/lib/env";
import { query } from "@/services/db";
import { qrSvg } from "@/features/event/utils/qr";
import type { EventScreenView } from "@/features/passport/types";
import type { EventLiveState } from "@/features/event/types/event.types";
import type { EventScreenData } from "@/features/event/types/event.types";

function obj(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
function text(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}
function parseRecent(v: unknown): { maskedCode: string; at: string }[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((item) => {
    const o = obj(item);
    const maskedCode = text(o?.maskedCode ?? o?.masked_code);
    const at = text(o?.at);
    return maskedCode && at ? [{ maskedCode, at }] : [];
  });
}

export function parseEventScreen(raw: unknown): EventScreenData {
  const data = obj(raw);
  const sessionId = text(data?.sessionId);
  const experienceName = text(data?.experienceName);
  const startsAt = text(data?.startsAt);
  if (!data || !sessionId || !experienceName || !startsAt) throw new Error("Respuesta de la base inválida: event_screen.");
  const name = text(data.planetName);
  const color = text(data.color);
  const artKey = text(data.artKey);
  return {
    sessionId,
    sessionName: text(data.sessionName),
    experienceName,
    planet: name && color && artKey ? { name, color, artKey, stampShape: text(data.stampShape) ?? "circle" } : null,
    startsAt,
    endsAt: text(data.endsAt),
    validFrom: text(data.validFrom),
    validUntil: text(data.validUntil),
    active: data.active === true,
    stampsCount: typeof (data.stampsCount ?? data.stamps_count) === "number" ? Number(data.stampsCount ?? data.stamps_count) : 0,
    recent: parseRecent(data.recent),
  };
}

/** `pasaporte.event_screen`: datos de la pantalla proyectada. Null si el token no existe o está revocado. */
export async function getEventScreen(token: string): Promise<EventScreenData | null> {
  try {
    const { rows } = await query<{ screen: unknown }>("select pasaporte.event_screen($1) as screen", [token]);
    return parseEventScreen(rows[0]?.screen);
  } catch (error) {
    if (dbErrorName(error) === "visit_code_invalid") return null;
    throw error;
  }
}

/** Por qué la pantalla no muestra el QR (`active: false`): ya terminó o todavía no empieza. */
export function inactiveReason(data: EventScreenData, now: Date): "ended" | "not_started" {
  return data.validFrom && new Date(data.validFrom).getTime() > now.getTime() ? "not_started" : "ended";
}

/** Lo que se entrega a `<EventStage>` (Codex): con el QR ya dibujado como SVG y el planeta armado. */
export function toEventScreenView(data: EventScreenData, scanUrl: string): EventScreenView {
  return {
    active: data.active,
    experienceName: data.experienceName,
    sessionDate: data.startsAt,
    planet: data.planet
      ? {
          id: data.sessionId,
          name: data.planet.name,
          experienceName: data.experienceName,
          artKey: data.planet.artKey,
          color: data.planet.color,
          stampShape: (["circle", "hex", "star", "shield", "drop", "diamond"] as const).find((s) => s === data.planet?.stampShape) ?? "circle",
          visited: false,
          stamps: [],
          nextSession: null,
        }
      : null,
    qrSvg: qrSvg(scanUrl),
    stampsCount: data.stampsCount,
    recent: data.recent,
  };
}

/** Estado del proyector para `token`: la pantalla (con el QR a `APP_URL/v/<token>`) o el aviso que toque. */
export async function eventLiveState(token: string): Promise<EventLiveState> {
  const data = await getEventScreen(token);
  if (!data) return { kind: "message", message: "invalid" };
  if (!data.active) return { kind: "message", message: inactiveReason(data, new Date()) };
  return { kind: "screen", screen: toEventScreenView(data, `${getAppUrl()}/v/${token}`) };
}
