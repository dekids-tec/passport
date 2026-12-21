import { openAndRemember } from "@/features/access";
import { setFlash } from "@/lib/flashStore";

// Lo que abre el QR personal de la tarjeta: valida el ID, abre la sesión y manda a /pasaporte.
// Es un route handler porque una página no puede escribir cookies. Si algo falla, deja el aviso en la
// cookie de un solo uso y manda a `/`, donde la hoja de Abrir lo muestra. La bienvenida de primera vez
// la deja `openAndRemember` (cookie). Redirige con ruta relativa para no depender del host interno.
export async function GET(_request: Request, { params }: RouteContext<"/p/[code]">) {
  const { code } = await params;
  const outcome = await openAndRemember(decodeURIComponent(code));
  if (!outcome.ok) await setFlash(outcome.error);
  return new Response(null, { status: 303, headers: { Location: outcome.ok ? "/pasaporte" : "/" } });
}
