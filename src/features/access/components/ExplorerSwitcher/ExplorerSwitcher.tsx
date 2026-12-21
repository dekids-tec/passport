import { closePassportAction, requestOpenAction, switchExplorerAction } from "@/features/access/actions/access.actions";
import styles from "./ExplorerSwitcher.module.css";

export type ExplorerSwitcherProps = {
  /** Los ID abiertos en este dispositivo (hasta 5). */
  codes: string[];
  /** El ID activo. */
  active: string;
};

// LÓGICA (Sonnet): dos formularios con server actions (`switchExplorerAction`, `closePassportAction`,
// campo `code`). PRESENTACIÓN (Haiku): todo lo visual. Con un solo ID, solo muestra "Cerrar este
// pasaporte" y "Agregar otro explorador" (formulario con `requestOpenAction`, que vuelve a `/` con la hoja abierta).
export function ExplorerSwitcher({ codes, active }: ExplorerSwitcherProps) {
  const others = codes.filter((c) => c !== active);
  return (
    <div className={styles.root}>
      {others.length > 0 ? (
        <form action={switchExplorerAction} className={styles.box}>
          <label htmlFor="switch-code" className={styles.label}>
            Cambiar de explorador
          </label>
          <div className={styles.row}>
            <select id="switch-code" name="code" defaultValue={others[0]} className={styles.select}>
              {others.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button type="submit" className="cta-2">
              Cambiar
            </button>
          </div>
        </form>
      ) : null}

      {codes.length < 5 ? (
        <form action={requestOpenAction}>
          <button type="submit" className="cta-2">
            Agregar otro explorador
          </button>
        </form>
      ) : null}

      <form action={closePassportAction}>
        <input type="hidden" name="code" value={active} />
        <button type="submit" className={styles.close}>
          Cerrar este pasaporte
        </button>
      </form>
    </div>
  );
}
