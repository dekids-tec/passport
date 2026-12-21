import type { LandingExperience } from "@/features/passport/types";

// Experiencias que se muestran en "Únete" (links a dekids.com.mx). PENDIENTE de Diego: los links
// reales de cada experiencia; mientras tanto todas apuntan al sitio principal.
export const JOIN_EXPERIENCES: readonly LandingExperience[] = [
  { name: "Antigravedad", description: "Rompe la gravedad.", href: "https://dekids.com.mx/antigravedad" },
];
