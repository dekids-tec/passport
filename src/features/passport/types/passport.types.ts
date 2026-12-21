// Contrato con Codex (PASAPORTE-CONTRATO.md, sección 4). Codex lo importa y nunca lo cambia;
// si necesita algo más, lo pide. No se modifica sin cambiar primero el contrato.

export type DekidserCode = string; // "DK-482-7135"

export type StampShape = "circle" | "hex" | "star" | "shield" | "drop" | "diamond";

export type Stamp = {
  sessionId: string;           // product_date id
  experienceName: string;      // "Antigravedad · enero 2027"
  date: string;                // ISO, inicio de la sesión
  source: "qr" | "attendance";
};

export type Planet = {
  id: string;                  // series id
  name: string;                // planeta (o la experiencia)
  experienceName: string;      // "Antigravedad"
  artKey: string;              // clave del arte de Codex: "antigravedad"
  color: string;               // "#7B5CFF"
  stampShape: StampShape;
  visited: boolean;
  stamps: Stamp[];             // de la más antigua a la más reciente
  nextSession: { date: string; name: string } | null;
};

export type DekiDna = {
  seed: number;
  generatorVersion: number;
  species: string;
  traits: Record<string, string | number>;
};

export type ExplorerDeki = {
  status: "pending" | "adopted";
  name: string | null;
  dna: DekiDna;
} | null;

export type PassportView = {
  code: DekidserCode;
  alias: string | null;
  since: string;               // ISO, primera vez que abrió
  planets: Planet[];
  deki: ExplorerDeki;          // null en la v1
};

export type ClaimResult =
  | { result: "stamped"; stamp: Stamp; planet: Planet }
  | { result: "already_stamped"; stamp: Stamp; planet: Planet }
  | { result: "no_ticket" }
  | { result: "expired" };

// --- Ampliación (PASAPORTE-CONTRATO §9) ---

export type SurveyQuestion =
  | { id: string; kind: "text"; prompt: string; required: boolean; maxLength: number }
  | { id: string; kind: "scale"; prompt: string; required: boolean; minLabel: string; maxLabel: string } // 1 a 5
  | { id: string; kind: "choice"; prompt: string; required: boolean; options: { id: string; label: string }[] };

export type SurveyAnswer = { questionId: string; text?: string; value?: number; optionId?: string };

export type EventScreenView = {
  active: boolean;
  experienceName: string;
  sessionDate: string; // ISO
  planet: Planet | null;
  qrSvg: string; // SVG del QR a /v/<token>, ya generado por nosotros
  stampsCount: number;
  recent: { maskedCode: string; at: string }[]; // "DK-•••-1364", más reciente primero
};

export type LandingExperience = { name: string; description: string; href: string };
