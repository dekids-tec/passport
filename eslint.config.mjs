import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

// Reglas de dependencia (FOUNDATION §5 y PASAPORTE-CONTRATO §1):
//   app -> features (solo por index.ts) y lo compartido
//   una feature nuestra (access, passport, event, site) solo se importa a sí misma y lo compartido,
//     y puede usar los componentes de Codex por su index.ts (para componer la pantalla)
//   las features de Codex (scene, game, holobook, deki-dna, landing, survey) solo importan de sí mismas, del
//     index.ts de otras carpetas de Codex y los TIPOS de passport/types: nunca access, passport (servicios), event, services ni lib
//   lo compartido nunca importa features
const sharedFolders = ["components", "hooks", "utils", "context", "types", "lib", "styles"];
const codexFeatures = ["scene", "game", "holobook", "deki-dna", "landing", "survey"];

const boundariesConfig = {
  files: ["src/**/*.{ts,tsx}"],
  plugins: { boundaries },
  settings: {
    "import/resolver": { typescript: { alwaysTryTypes: true } },
    // El primero que coincide gana: lo más específico va antes.
    "boundaries/elements": [
      { type: "app", pattern: "src/app", partialMatch: false },
      { type: "passport-types", pattern: "src/features/passport/types", partialMatch: false },
      { type: "codex", pattern: `src/features/(${codexFeatures.join("|")})`, partialMatch: false, capture: ["name"] },
      { type: "feature", pattern: "src/features/*", partialMatch: false, capture: ["name"] },
      { type: "shared-services", pattern: "src/services", partialMatch: false },
      ...sharedFolders.map((f) => ({ type: "shared", pattern: `src/${f}`, partialMatch: false })),
    ],
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        policies: [
          {
            from: { element: { type: "app" } },
            allow: {
              to: [
                { element: { type: ["shared", "shared-services"] } },
                // De una feature, solo su index.ts
                { element: { type: ["feature", "codex"], fileInternalPath: "index.ts" } },
              ],
            },
          },
          {
            from: { element: { type: "feature" } },
            allow: {
              to: [
                { element: { type: ["shared", "shared-services", "passport-types"] } },
                { element: { type: "feature", captured: { name: "{{ from.element.captured.name }}" } } },
                { element: { type: "codex", fileInternalPath: "index.ts" } },
              ],
            },
          },
          {
            // Codex: sí mismo, otras carpetas de Codex (por su index.ts) y tipos del contrato. Nada más.
            from: { element: { type: "codex" } },
            allow: {
              to: [
                { element: { type: "passport-types" } },
                { element: { type: "codex", captured: { name: "{{ from.element.captured.name }}" } } },
                { element: { type: "codex", fileInternalPath: "index.ts" } },
              ],
            },
          },
          {
            from: { element: { type: "passport-types" } },
            allow: { to: { element: { type: "passport-types" } } },
          },
          {
            from: { element: { type: ["shared", "shared-services"] } },
            allow: { to: { element: { type: ["shared", "shared-services"] } } },
          },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  boundariesConfig,
  {
    // Solo services/ llama a la red o a la base; app/ no guarda estado.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/services/**", "src/features/*/services/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Llama a la red solo desde un service." },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              importNames: ["useState", "useEffect", "useReducer", "useContext"],
              message: "app/ solo enruta. Mueve el estado a una feature.",
            },
            { name: "pg", message: "La base se usa solo desde services/." },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
