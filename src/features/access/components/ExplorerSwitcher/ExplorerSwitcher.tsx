import {
  closePassportAction,
  switchExplorerAction,
} from "@/features/access/actions/access.actions";
import styles from "./ExplorerSwitcher.module.css";

export type ExplorerSwitcherProps = {
  /** Los ID abiertos en este dispositivo (hasta 5). */
  codes: string[];
  /** El ID activo. */
  active: string;
};

export function ExplorerSwitcher({ codes, active }: ExplorerSwitcherProps) {
  const others = codes.filter((c) => c !== active);
  return (
    <div className={styles.root}>
      {others.length > 0 ? (
        <>
          <button
            type="button"
            className={styles.switch}
            popoverTarget="passports"
            aria-label="Cambiar de pasaporte"
            title="Cambiar de pasaporte"
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M3 7h17l-4-4M21 17H4l4 4" />
            </svg>
          </button>
          <div popover="auto" id="passports" className={styles.panel}>
            <form action={switchExplorerAction} className={styles.box}>
              <label htmlFor="switch-code">Cambiar de pasaporte</label>
              <select id="switch-code" name="code" defaultValue={others[0]}>
                {others.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button type="submit" className={styles.confirm}>
                Cambiar
              </button>
              <button
                type="button"
                popoverTarget="passports"
                popoverTargetAction="hide"
              >
                Cancelar
              </button>
            </form>
          </div>
        </>
      ) : null}
      <form action={closePassportAction}>
        <input type="hidden" name="code" value={active} />
        <button
          type="submit"
          className={styles.close}
          aria-label="Cerrar pasaporte"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M10 12h11m-5-5 5 5-5 5" />
          </svg>
          <span>
            Cerrar<span className={styles.full}> pasaporte</span>
          </span>
        </button>
      </form>
    </div>
  );
}
