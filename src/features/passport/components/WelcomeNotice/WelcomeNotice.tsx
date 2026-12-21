"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { consumeWelcomeAction } from "@/features/passport/actions/passport.actions";
import styles from "./WelcomeNotice.module.css";

// LÓGICA (Sonnet): el aviso se ve en la primera visita y la cookie se borra al mostrarse (un solo uso).
// Como borrar la cookie vuelve a pedir la página, el estado `visible` se queda como estaba al montarse.
// PRESENTACIÓN (Haiku): el estilo.
export function WelcomeNotice({ show }: { show: boolean }) {
  const [visible] = useState(show);
  useEffect(() => {
    if (visible) void consumeWelcomeAction();
  }, [visible]);
  if (!visible) return null;
  return (
    <p role="status" className={styles.welcome}>
      ¡Tu pasaporte está listo! <Link href="/#como-funciona">Mira cómo funciona</Link>
    </p>
  );
}
