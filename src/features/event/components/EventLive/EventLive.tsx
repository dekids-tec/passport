"use client";

import { useEffect, useState } from "react";
import { EventStage } from "@/features/scene";
import { refreshEventScreenAction } from "@/features/event/actions/event.actions";
import type { EventLiveState } from "@/features/event/types/event.types";
import { EventMessage } from "@/features/event/components/EventPage/EventMessage";

const REFRESH_MS = 5000;

// LÓGICA (Sonnet): pantalla proyectada que se refresca sola cada 5 s (server action ligera). Si una consulta
// falla (red o base), se queda la última pantalla buena y se vuelve a intentar a la siguiente. El diseño
// es `<EventStage>` (Codex).
export function EventLive({ token, initial }: { token: string; initial: EventLiveState }) {
  const [state, setState] = useState(initial);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    const id = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const next = await refreshEventScreenAction(token);
        if (!stopped && next) setState(next);
      } catch {
        // sin red: se queda lo último que se vio
      } finally {
        busy = false;
      }
    }, REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [token]);

  return state.kind === "screen" ? <EventStage screen={state.screen} /> : <EventMessage kind={state.message} />;
}
