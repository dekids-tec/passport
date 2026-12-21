import { OpenSheetController, parseOpenError } from "@/features/access";
import { JOIN_EXPERIENCES, LandingScreen } from "@/features/site";
import { readFlash } from "@/lib/flashStore";
import { readSession } from "@/lib/session";
import { OpenPanelProvider } from "@/context/OpenPanelContext";

// Única página pública, con la dirección limpia. La hoja de Abrir mi pasaporte es estado del cliente;
// llega abierta solo si una redirección dejó la cookie de un solo uso (`pasaporte_flash`), con el aviso
// que haya (por ejemplo, un ID que no existe). La landing y la hoja se dibujan con la feature `landing` (Codex).
export default async function Page() {
  const flash = await readFlash();
  const session = await readSession().catch(() => null);
  return (
    <OpenPanelProvider initialOpen={flash !== undefined}>
      <LandingScreen
        experiences={JOIN_EXPERIENCES}
        hasSession={session !== null}
        sheet={<OpenSheetController initialError={parseOpenError(flash)} consumeFlash={flash !== undefined} />}
      />
    </OpenPanelProvider>
  );
}
