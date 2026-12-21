import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClaimFlow, ClaimMessage, claimForSession } from "@/features/passport";
import { isValidToken } from "@/lib/code";

export const metadata: Metadata = { title: "Tu sello", robots: { index: false, follow: false } };

// QR de la sesión: reclama la visita y muestra el momento del sello. Sin sesión, pide abrir el
// pasaporte y regresa aquí. Reclamar es idempotente: recargar no da otro sello.
export default async function Page({ params }: PageProps<"/v/[token]">) {
  const { token } = await params;
  if (!isValidToken(token)) return <ClaimMessage kind="expired" />;

  const result = await claimForSession(token);
  // El proxy ya manda a `/` con la hoja abierta a quien no tiene sesión; esto solo cubre una cookie inválida.
  if (result.kind === "no_session" || result.kind === "gone") redirect("/");
  return <ClaimFlow outcome={result.outcome} view={result.view} token={token} questions={result.survey} />;
}
