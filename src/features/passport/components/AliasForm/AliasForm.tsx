"use client";

import { useActionState } from "react";
import { saveAliasAction, type AliasState } from "@/features/passport/actions/passport.actions";
import styles from "./AliasForm.module.css";

const INITIAL: AliasState = { status: "idle", message: null };

// LÓGICA (Sonnet): el campo se llama `alias` y la acción es `saveAliasAction`. PRESENTACIÓN (Haiku):
// todo lo demás. Apodo, nunca nombre real.
export function AliasForm() {
  const [state, action, pending] = useActionState(saveAliasAction, INITIAL);
  return (
    <form action={action} className={styles.form}>
      <label htmlFor="alias" className={styles.label}>
        Elige tu apodo de explorador
      </label>
      <input id="alias" name="alias" type="text" minLength={2} maxLength={20} required autoComplete="off" className={styles.input} />
      <p className={styles.hint}>Un apodo, no tu nombre real.</p>
      <button type="submit" className="cta" disabled={pending}>
        Guardar
      </button>
      {state.status === "error" && state.message ? (
        <p role="alert" className={styles.error}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
