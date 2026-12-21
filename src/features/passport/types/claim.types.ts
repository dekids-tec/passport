import type { ClaimResult } from "./passport.types";

/** Lo que muestra `/v/[token]`: el resultado del contrato más el límite de intentos. */
export type ClaimOutcome = ClaimResult | { result: "rate_limited" };
