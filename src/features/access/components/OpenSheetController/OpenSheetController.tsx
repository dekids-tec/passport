"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { OpenSheet } from "@/features/landing";
import { consumeFlashAction, openPassportAction } from "@/features/access/actions/access.actions";
import { OPEN_ERROR_MESSAGES, type OpenError, type OpenState } from "@/features/access/types/access.types";
import { useOpenPanel } from "@/context/OpenPanelContext";

export type OpenSheetControllerProps = {
  /** Aviso que dejó una redirección (cookie de un solo uso), por ejemplo un ID que no existe. */
  initialError: OpenError | null;
  /** La hoja se abrió desde el servidor con una cookie: hay que gastarla al mostrarse. */
  consumeFlash: boolean;
};

// LÓGICA (Sonnet; PASAPORTE-CONTRATO §9): lleva todo lo que no es diseño de la hoja de Abrir: estado abierta/cerrada
// (`OpenPanelContext`: el botón atrás la cierra), los 7 dígitos, el foco en `[data-autofocus]`, el teclado
// físico (dígitos, Borrar, Enter con 7 dígitos) y `openPassportAction`. El dibujo es `<OpenSheet>` (Codex).
export function OpenSheetController({ initialError, consumeFlash }: OpenSheetControllerProps) {
  const { open, closePanel } = useOpenPanel();
  const [digits, setDigits] = useState("");
  const [state, dispatch, pending] = useActionState<OpenState, FormData>(openPassportAction, { error: initialError });
  const full = digits.length === 7;

  function submit(code: string) {
    const data = new FormData();
    data.set("code", code);
    startTransition(() => dispatch(data));
  }

  // Al abrirse: foco en la primera tecla y, si venía de una cookie, gastarla.
  useEffect(() => {
    if (!open) return;
    document.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    if (consumeFlash) void consumeFlashAction();
  }, [open, consumeFlash]);

  // Teclado del computador: solo dígitos, Borrar y Enter.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key)) {
        setDigits((d) => (d.length < 7 ? d + e.key : d));
      } else if (e.key === "Backspace") {
        setDigits((d) => d.slice(0, -1));
      } else if (e.key === "Enter" && full) {
        e.preventDefault(); // con el foco en una tecla, Enter la pulsaría otra vez
        submit(digits);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `dispatch` es estable
  }, [open, full, digits]);

  return (
    <OpenSheet
      open={open}
      digits={digits}
      pending={pending}
      error={state.error ? OPEN_ERROR_MESSAGES[state.error] : null}
      onDigit={(d) => setDigits((cur) => (cur.length < 7 ? cur + d : cur))}
      onDelete={() => setDigits((cur) => cur.slice(0, -1))}
      onSubmit={() => submit(digits)}
      onClose={closePanel}
    />
  );
}
