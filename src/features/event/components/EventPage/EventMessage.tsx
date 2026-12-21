import type { EventMessageKind } from "@/features/event/types/event.types";
import styles from "./EventPage.module.css";

const MESSAGES: Record<EventMessageKind, string> = {
  invalid: "Esta pantalla no está activa",
  ended: "Esta sesión ya terminó",
  not_started: "Esta sesión todavía no empieza",
};

// Token inexistente o revocado (`invalid`), sesión terminada (`ended`) o aún sin abrir
// (`not_started`). PRESENTACIÓN (Haiku): pantalla grande, con Deki si quiere.
export function EventMessage({ kind }: { kind: EventMessageKind }) {
  return (
    <main className={styles.main}>
      <h1>{MESSAGES[kind]}</h1>
    </main>
  );
}
