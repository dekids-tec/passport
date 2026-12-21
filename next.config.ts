import type { NextConfig } from "next";

// Las claves (token de la sesión, ID del niño) viajan en la dirección: no deben salir a otros
// sitios, guardarse en cachés compartidas ni indexarse.
const secretPage = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Cache-Control", value: "no-store" },
  { key: "X-Robots-Tag", value: "noindex" },
];

const nextConfig: NextConfig = {
  headers: async () => [
    { source: "/v/:token", headers: secretPage },
    { source: "/evento/:token", headers: secretPage },
    { source: "/p/:code", headers: secretPage },
    { source: "/pasaporte", headers: secretPage },
    { source: "/jugar", headers: secretPage },
  ],
};

export default nextConfig;
