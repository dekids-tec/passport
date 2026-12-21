"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

// Estado de la hoja de "Abrir mi pasaporte": vive en el cliente, no en la dirección.
//
// Botón atrás (Android): al abrirse la hoja se agrega UNA entrada de historial con la misma dirección
// (`history.pushState` con una marca en su `state`; se conserva el `state` de Next para que su router no
// se confunda). El botón atrás deshace esa entrada y la hoja se cierra; cerrar con ✕ o Esc hace
// `history.back()` para quitarla. La dirección visible no cambia.

type OpenPanelValue = { open: boolean; openPanel: () => void; closePanel: () => void };

const OpenPanelContext = createContext<OpenPanelValue | null>(null);
const MARK = "pasaportePanel";

function hasMark(): boolean {
  return Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);
}

function pushMark() {
  window.history.pushState({ ...(window.history.state as object | null), [MARK]: true }, "", window.location.href);
}

export function OpenPanelProvider({ initialOpen, children }: { initialOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(initialOpen);
  const pushed = useRef(false);

  useEffect(() => {
    if (initialOpen && !hasMark()) {
      // La hoja abierta desde el servidor (cookie) también lleva su entrada, para que atrás la cierre.
      pushMark();
      pushed.current = true;
    } else if (!initialOpen && hasMark()) {
      // Recarga o regreso a una entrada que tenía la hoja abierta: llega cerrada; se quita la marca vieja.
      const { [MARK]: _mark, ...rest } = (window.history.state ?? {}) as Record<string, unknown>;
      void _mark;
      window.history.replaceState(rest, "", window.location.href);
    }
  }, [initialOpen]);

  useEffect(() => {
    function onPop() {
      const marked = hasMark();
      pushed.current = marked;
      setOpen(marked);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openPanel = useCallback(() => {
    if (!hasMark()) pushMark();
    pushed.current = true;
    setOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back(); // el popstate cierra la hoja
    }
    setOpen(false);
  }, []);

  return <OpenPanelContext value={{ open, openPanel, closePanel }}>{children}</OpenPanelContext>;
}

export function useOpenPanel(): OpenPanelValue {
  const value = useContext(OpenPanelContext);
  if (!value) throw new Error("useOpenPanel va dentro de <OpenPanelProvider>.");
  return value;
}
