// Cookies cortas httpOnly que reemplazan a los parámetros de la dirección (`?abrir`, `?e`, `next`, `?primera`).
// El navegador solo ve direcciones reales (`/`, `/pasaporte`, `/v/<token>`, ...).
//
//  - FLASH:   "open" o un aviso (`notfound`, `limit`, ...). Dice a `/` que abra la hoja de Abrir; se borra al mostrarse.
//  - NEXT:    ruta interna a la que ir después de abrir (solo `/pasaporte` o `/v/<token>`); se borra al usarse.
//  - WELCOME: el Dekidser ID que abrió por primera vez en este dispositivo; muestra la bienvenida en /pasaporte
//             hasta que guarde su apodo (o venza).

export const FLASH_COOKIE = "pasaporte_flash";
export const NEXT_COOKIE = "pasaporte_next";
export const WELCOME_COOKIE = "pasaporte_welcome";

const SHORT_SECONDS = 10 * 60;
const WELCOME_SECONDS = 30 * 60;

function base(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge };
}

export const flashOptions = () => base(SHORT_SECONDS);
export const nextOptions = () => base(SHORT_SECONDS);
export const welcomeOptions = () => base(WELCOME_SECONDS);
