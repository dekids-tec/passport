import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Pasaporte Dekids",
  description: "Junta un sello cada vez que vives una experiencia Dekids.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#10021f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
