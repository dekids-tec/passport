import { PassportNotFoundError } from "@/lib/dbErrors";
import { allowAttempt } from "@/lib/rateLimit";
import { readSession } from "@/lib/session";
import { claimVisit, getSessionSurvey } from "@/features/passport/services/passport.service";
import type { ClaimOutcome } from "@/features/passport/types/claim.types";
import type { PassportView, SurveyQuestion } from "@/features/passport/types/passport.types";

export type ClaimForSession =
  | { kind: "no_session" }
  | { kind: "gone" }
  | { kind: "done"; outcome: ClaimOutcome; view: PassportView | null; survey: SurveyQuestion[] };

/**
 * Reclama la visita `token` para el explorador activo de este dispositivo (`/v/[token]`).
 * Es idempotente: recargar o abrir dos pestañas da un solo sello.
 */
export async function claimForSession(token: string): Promise<ClaimForSession> {
  const session = await readSession();
  if (!session) return { kind: "no_session" };
  try {
    if (!(await allowAttempt("claim"))) return { kind: "done", outcome: { result: "rate_limited" }, view: null, survey: [] };
    const { claim, view } = await claimVisit(session.active, token);
    return { kind: "done", outcome: claim, view, survey: await pendingSurvey(session.active, token, claim.result) };
  } catch (error) {
    if (error instanceof PassportNotFoundError) return { kind: "gone" };
    throw error;
  }
}

/** Con sello nuevo o repetido, las preguntas que falten por contestar. Una falla de la encuesta nunca tapa el sello. */
async function pendingSurvey(code: string, token: string, result: string): Promise<SurveyQuestion[]> {
  if (result !== "stamped" && result !== "already_stamped") return [];
  try {
    return await getSessionSurvey(code, token);
  } catch (error) {
    console.error("session_survey:", error instanceof Error ? error.message : error);
    return [];
  }
}
