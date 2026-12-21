import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PlayPage } from "@/features/passport";
import { readSession } from "@/lib/session";

export const metadata: Metadata = { title: "Jugar con Tavi", robots: { index: false } };

// Vista propia a pantalla completa para el minijuego. Protegida por el proxy; aquí solo cubre una cookie inválida.
export default async function Page() {
  const session = await readSession();
  if (!session) redirect("/");
  return <PlayPage />;
}
