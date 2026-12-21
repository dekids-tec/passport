"use client";

import { useEffect, useRef } from "react";
import styles from "./OpenSheet.module.css";

export type OpenSheetProps = {
  open: boolean;
  /** Los números escritos, de 0 a 7 (solo dígitos). */
  digits: string;
  /** Se está enviando. */
  pending: boolean;
  /** Mensaje ya redactado, o null. */
  error: string | null;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
  onClose: () => void;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

// El controlador lleva
// el estado, el historial (atrás cierra), el foco, el teclado físico y la server action.
// Reglas para quien lo rediseñe: (1) con `open`, renderizar un `<dialog open>` y pasarlo a modal al
// montar (así se ve aunque falle el JS); (2) Esc y un clic en el fondo llaman a `onClose`; (3) la primera
// tecla lleva `data-autofocus` (nosotros enfocamos ese elemento al abrirse); (4) "Abrir" solo se activa
// con 7 dígitos y llama a `onSubmit`; (5) el error va con `role="alert"`.
export function OpenSheet(props: OpenSheetProps) {
  return props.open ? <SheetDialog {...props} /> : null;
}

function SheetDialog({
  digits,
  pending,
  error,
  onDigit,
  onDelete,
  onSubmit,
  onClose,
}: OpenSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const full = digits.length === 7;
  const shown = `DK-${digits.slice(0, 3).padEnd(3, "·")}-${digits.slice(3).padEnd(4, "·")}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      dialog.removeAttribute("open"); // sin disparar `close`
      try {
        dialog.showModal();
      } catch {
        dialog.open = true;
      }
    }
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
      if (dialog.open && dialog.close) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      open
      className={styles.dialog}
      aria-labelledby="open-sheet-title"
      onCancel={(e) => {
        e.preventDefault(); // Esc
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // clic en el fondo
      }}
    >
      <button
        type="button"
        className={styles.close}
        onClick={onClose}
        aria-label="Cerrar"
      >
        ✕
      </button>
      <div className={styles.main}>
        <h2 id="open-sheet-title">Abre tu pasaporte</h2>
        <p className={styles.lead}>
          Usa los 7 dígitos de tu Dekidser ID o escanea el QR de tu tarjeta con
          la cámara.
        </p>

        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            if (full && !pending) onSubmit();
          }}
        >
          <p className={styles.display} aria-live="polite">
            <span className="sr-only">Número escrito: </span>
            {shown}
          </p>

          <div
            className={styles.keypad}
            role="group"
            aria-label="Teclado numérico"
          >
            {KEYS.map((k, i) => (
              <button
                key={k}
                type="button"
                className={styles.key}
                disabled={pending || full}
                onClick={() => onDigit(k)}
                data-autofocus={i === 0 ? "" : undefined}
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              className={styles.key}
              disabled={pending || !digits}
              onClick={onDelete}
              aria-label="Borrar"
            >
              ⌫
            </button>
            <button
              type="button"
              className={styles.key}
              disabled={pending || full}
              onClick={() => onDigit("0")}
            >
              0
            </button>
            <button
              type="submit"
              className={styles.submit}
              disabled={!full || pending}
            >
              {pending ? "…" : "Abrir"}
            </button>
          </div>

          {error ? (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          ) : null}
        </form>
      </div>
    </dialog>
  );
}
