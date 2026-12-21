import type { ReactNode } from "react";
import Link from "next/link";
import { HoloBook } from "@/features/holobook";
import type { PassportView } from "@/features/passport/types/passport.types";
import { WelcomeNotice } from "@/features/passport/components/WelcomeNotice/WelcomeNotice";
import styles from "./PassportPage.module.css";

export type PassportPageProps = {
  view: PassportView;
  /** Primera vez en este dispositivo (lo decide el servidor con una cookie): aviso de bienvenida. */
  welcome: boolean;
  /** Cambiar de explorador / cerrar este pasaporte (lo arma la página con la feature `access`). */
  switcher: ReactNode;
};

export function PassportPage({ view, welcome, switcher }: PassportPageProps) {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <svg
            className={styles.orbit}
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden
          >
            <g transform="rotate(-30 24 24)">
              <circle cx="24" cy="24" r="15.5" />
              <ellipse cx="24" cy="24" rx="8" ry="15.5" />
              <path d="M10 18Q24 21 38 18M10 30Q24 33 38 30M9 24H39" />
              <path d="M9 20C-18 31 66 31 39 20" />
            </g>
            <path
              fill="currentColor"
              stroke="none"
              d="M40 2L41.5 6.5 46 8 41.5 9.5 40 14 38.5 9.5 34 8 38.5 6.5Z"
            />
          </svg>
          <div>
            <h1 className={styles.label}>DekidserID</h1>
            <p className={styles.code}>{view.code}</p>
          </div>
        </div>
        {switcher}
      </header>
      <div className={styles.content}>
        <WelcomeNotice show={welcome} />
        <HoloBook view={view} />
        <Link className={styles.play} href="/jugar">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M8 5.5h8c3 0 4.1 2.1 4.7 5l1.1 5.3c.7 3.3-2.4 4.5-4.2 2.6L15 15.7H9l-2.6 2.7C4.6 20.3 1.5 19.1 2.2 15.8l1.1-5.3c.6-2.9 1.7-5 4.7-5Z" />
            <path d="M6 10.6h4M8 8.6v4M15 11.6h.3M17.3 9.4h.3" />
          </svg>
          Jugar con Tavi
        </Link>
      </div>
    </main>
  );
}
