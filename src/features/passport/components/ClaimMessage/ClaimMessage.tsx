import Link from "next/link";
import styles from "./ClaimMessage.module.css";

export type ClaimMessageKind = "already_stamped" | "no_ticket" | "expired" | "rate_limited";

// PRESENTACIÓN (Haiku). Los textos vienen de PASAPORTE-CONTRATO §6; no cambiar su sentido.
const MESSAGES: Record<ClaimMessageKind, string> = {
  already_stamped: "Ya tienes tu sello de hoy.",
  no_ticket: "No encontramos tu boleto para esta sesión. Pide ayuda al equipo.",
  expired: "Este QR ya no está activo.",
  rate_limited: "Demasiados intentos. Espera unos minutos y prueba otra vez.",
};

export function ClaimMessage({ kind }: { kind: ClaimMessageKind }) {
  return (
    <main className={styles.main}>
      <p role="status" className={styles.message}>
        {MESSAGES[kind]}
      </p>
      <Link className="cta" href="/pasaporte">
        Ir a mi pasaporte
      </Link>
    </main>
  );
}
