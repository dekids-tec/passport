"use client";

import { useState } from "react";
import Link from "next/link";
import { Flight } from "@/features/scene";
import { HoloBook, StampReveal } from "@/features/holobook";
import type { PassportView, Planet, Stamp } from "@/features/passport/types/passport.types";
import styles from "./ClaimMoment.module.css";

type Step = "flight" | "reveal" | "book";

// LÓGICA (Sonnet): la secuencia es Flight -> StampReveal -> libreta abierta en el planeta
// (PASAPORTE-CONTRATO §6, paso 4). Haiku solo ajusta el marco y el texto; no cambia el orden.
export function ClaimMoment({ stamp, planet, view }: { stamp: Stamp; planet: Planet; view: PassportView }) {
  const [step, setStep] = useState<Step>("flight");
  return (
    <main className={styles.main}>
      {step === "flight" ? <Flight planet={planet} onLanded={() => setStep("reveal")} /> : null}
      {step === "reveal" ? <StampReveal stamp={stamp} planet={planet} onDone={() => setStep("book")} /> : null}
      {step === "book" ? (
        <>
          <HoloBook view={view} openAt={planet.id} />
          <Link className="cta" href="/pasaporte">
            Ir a mi pasaporte
          </Link>
        </>
      ) : null}
    </main>
  );
}
