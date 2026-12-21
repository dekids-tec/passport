import type { Metadata } from "next";
import { EventLive, EventMessage, eventLiveState } from "@/features/event";
import { isValidToken } from "@/lib/code";

export const metadata: Metadata = { title: "Pasaporte Dekids", robots: { index: false, follow: false } };

// Pantalla proyectada de la sesión: Deki, la experiencia, el QR que apunta a /v/<token>, el contador y los
// que van llegando. Se refresca sola cada 5 s (`EventLive`).
export default async function Page({ params }: PageProps<"/evento/[token]">) {
  const { token } = await params;
  if (!isValidToken(token)) return <EventMessage kind="invalid" />;
  const initial = await eventLiveState(token);
  return <EventLive token={token} initial={initial} />;
}
