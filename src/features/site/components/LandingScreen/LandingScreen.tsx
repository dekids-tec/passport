"use client";

import type { ReactNode } from "react";
import { LandingView } from "@/features/landing";
import type { LandingExperience } from "@/features/passport/types";
import { useOpenPanel } from "@/context/OpenPanelContext";
import { PASSPORT } from "@/lib/routes";

export type LandingScreenProps = {
  experiences: readonly LandingExperience[];
  hasSession: boolean;
  /** La hoja de Abrir (la monta la página con la feature `access`). */
  sheet: ReactNode;
};

// LÓGICA (Sonnet): pegamento entre la landing de Codex y nuestro estado. `onOpenPassport` abre la hoja.
export function LandingScreen({ experiences, hasSession, sheet }: LandingScreenProps) {
  const { openPanel } = useOpenPanel();
  return (
    <LandingView
      experiences={experiences}
      hasSession={hasSession}
      passportHref={PASSPORT}
      sheet={sheet}
      onOpenPassport={openPanel}
    />
  );
}
