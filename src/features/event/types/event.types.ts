// Forma de `pasaporte.event_screen` según el contrato de T-35 (sección D). Sin datos de nadie.
export type EventScreenData = {
  sessionId: string;
  sessionName: string | null;
  experienceName: string;
  planet: { name: string; color: string; artKey: string; stampShape: string } | null;
  startsAt: string; // ISO
  endsAt: string | null; // ISO
  validFrom: string | null; // ISO, desde cuándo vale el QR
  validUntil: string | null; // ISO, hasta cuándo
  /** false = vencido o aún no abierto: no es error, la pantalla lo avisa. */
  active: boolean;
  /** Sellos por QR de esta sesión (migración 24). */
  stampsCount: number;
  /** Los últimos que llegaron, con el ID tapado, el más reciente primero (migración 24). */
  recent: { maskedCode: string; at: string }[];
};

import type { EventScreenView } from "@/features/passport/types";

export type EventMessageKind = "invalid" | "ended" | "not_started";

/** Lo que muestra el proyector en un momento: la pantalla o un aviso. */
export type EventLiveState = { kind: "screen"; screen: EventScreenView } | { kind: "message"; message: EventMessageKind };
