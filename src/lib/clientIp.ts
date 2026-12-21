import { headers } from "next/headers";

/** Para limitar intentos. En Vercel llega en `x-forwarded-for`; en local, "local". */
export async function getClientKey(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
