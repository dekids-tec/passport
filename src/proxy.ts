import { NextResponse, type NextRequest } from "next/server";
import { isValidToken } from "@/lib/code";
import { getSessionSecret } from "@/lib/env";
import { FLASH_COOKIE, NEXT_COOKIE, flashOptions, nextOptions } from "@/lib/flash";
import { SESSION_COOKIE_NAME, decodeSession } from "@/lib/sessionToken";

// Corre antes de pintar la página y es el único lugar (junto con las server actions y `/p/[code]`) donde
// se pueden escribir cookies antes de redirigir. Protege las rutas con sesión (/pasaporte, /jugar y
// /v/<token>): con sesión válida pasan; sin ella van a `/` con la hoja de Abrir abierta (cookie de un
// solo uso). Si era /v/<token>, se recuerda en una cookie corta para llevar ahí al niño después de abrir.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let hasSession = false;
  try {
    hasSession = decodeSession(request.cookies.get(SESSION_COOKIE_NAME)?.value, getSessionSecret()) !== null;
  } catch {
    hasSession = false;
  }
  if (hasSession) return NextResponse.next();

  const home = request.nextUrl.clone();
  home.pathname = "/";
  home.search = "";
  home.hash = "";
  const res = NextResponse.redirect(home);
  res.cookies.set(FLASH_COOKIE, "open", flashOptions());
  const token = pathname.startsWith("/v/") ? pathname.slice(3) : null;
  if (token && isValidToken(token)) res.cookies.set(NEXT_COOKIE, `/v/${token}`, nextOptions());
  return res;
}

export const config = { matcher: ["/pasaporte", "/jugar", "/v/:token"] };
