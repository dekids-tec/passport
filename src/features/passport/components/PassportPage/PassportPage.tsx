import type { ReactNode } from "react";
import Link from "next/link";
import { HoloBook } from "@/features/holobook";
import type { PassportView } from "@/features/passport/types/passport.types";
import { WelcomeNotice } from "@/features/passport/components/WelcomeNotice/WelcomeNotice";
import styles from "./PassportPage.module.css";

export type PassportPageProps = {
  view: PassportView;
  /** Primera vez en este dispositivo (lo decide el servidor con una cookie): aviso de bienvenida con link a `/#como-funciona`. */
  welcome: boolean;
  /** Cambiar de explorador / cerrar este pasaporte (lo arma la página con la feature `access`). */
  switcher: ReactNode;
};

// ESTRUCTURA (Sonnet): encabezado con el ID (sin apodo por ahora), "?" a ¿Cómo funciona?, la libreta y un
// botón "Jugar con Deki" que lleva a `/jugar`. Sin pestañas. PRESENTACIÓN (Haiku): todo el marco, el CSS y los textos.
export function PassportPage({ view, welcome, switcher }: PassportPageProps) {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <p className={styles.label}>Tu Dekidser ID</p>
          <p className={styles.code}>{view.code}</p>
        </div>
        <Link href="/#como-funciona" aria-label="¿Cómo funciona?" className={styles.help}>
          ?
        </Link>
      </header>

      <WelcomeNotice show={welcome} />

      <section className={styles.body}>
        <HoloBook view={view} />
      </section>

      <Link className={`cta ${styles.play}`} href="/jugar">
        Jugar con Deki
      </Link>

      <footer className={styles.footer}>{switcher}</footer>
    </main>
  );
}
