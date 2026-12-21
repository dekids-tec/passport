import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExplorerSwitcher } from "@/features/access";
import { PassportPage, getPassportView } from "@/features/passport";
import { PassportNotFoundError } from "@/lib/dbErrors";
import { readWelcome } from "@/lib/flashStore";
import { readSession } from "@/lib/session";

export const metadata: Metadata = { title: "Mi pasaporte", robots: { index: false } };

export default async function Page() {
  const session = await readSession();
  if (!session) redirect("/");

  // La cookie solo dice qué ID abrir; los datos siempre se piden a la base.
  let view;
  try {
    view = await getPassportView(session.active);
  } catch (error) {
    if (error instanceof PassportNotFoundError) redirect("/");
    throw error;
  }

  const welcome = (await readWelcome()) === session.active;
  return (
    <PassportPage
      view={view}
      welcome={welcome}
      switcher={<ExplorerSwitcher codes={session.codes} active={session.active} />}
    />
  );
}
