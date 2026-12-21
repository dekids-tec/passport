import Link from "next/link";
import { IceGame } from "@/features/game";
import styles from "./PlayPage.module.css";

// ESTRUCTURA (Sonnet): `/jugar`, pantalla completa para el minijuego (`IceGame`, de Codex) y una sola
// navegación mínima fuera del juego: volver a `/pasaporte`. PRESENTACIÓN (Haiku): el marco, el CSS y el
// botón de volver (que no tape el juego).
export function PlayPage() {
  return (
    <main className={styles.main}>
      <nav className={styles.nav} aria-label="Navegación">
        <Link
          className={styles.back}
          href="/pasaporte"
          aria-label="Volver a mi pasaporte"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
          <span>Pasaporte</span>
        </Link>
      </nav>
      <section className={styles.game}>
        <IceGame />
      </section>
    </main>
  );
}
