import Link from "next/link";
import { HoloBook } from "@/features/holobook";
import type { ClaimOutcome } from "@/features/passport/types/claim.types";
import type { PassportView } from "@/features/passport/types/passport.types";
import { ClaimMessage } from "@/features/passport/components/ClaimMessage/ClaimMessage";
import { ClaimMoment } from "@/features/passport/components/ClaimMoment/ClaimMoment";
import styles from "./ClaimPage.module.css";

// Qué muestra `/v/[token]` según el resultado (PASAPORTE-CONTRATO §6, paso 4).
// PRESENTACIÓN (Haiku): solo el marco y el aviso de `already_stamped`; el `switch` no se toca.
export function ClaimPage({ outcome, view }: { outcome: ClaimOutcome; view: PassportView | null }) {
  switch (outcome.result) {
    case "stamped":
      return view ? <ClaimMoment stamp={outcome.stamp} planet={outcome.planet} view={view} /> : null;
    case "already_stamped":
      // Directo a la libreta, abierta en el planeta, con el aviso.
      return view ? (
        <main className={styles.main}>
          <p role="status" className={styles.notice}>
            Ya tienes tu sello de hoy.
          </p>
          <HoloBook view={view} openAt={outcome.planet.id} />
          <Link className="cta" href="/pasaporte">
            Ir a mi pasaporte
          </Link>
        </main>
      ) : null;
    case "no_ticket":
    case "expired":
    case "rate_limited":
      return <ClaimMessage kind={outcome.result} />;
  }
}
