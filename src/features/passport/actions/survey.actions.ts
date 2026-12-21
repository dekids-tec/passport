"use server";

import { PassportNotFoundError, dbErrorName } from "@/lib/dbErrors";
import { isValidToken } from "@/lib/code";
import { allowAttempt } from "@/lib/rateLimit";
import { readSession } from "@/lib/session";
import { skipSurvey, submitSurvey } from "@/features/passport/services/passport.service";
import { sanitizeAnswers } from "@/features/passport/utils/parseSurvey";
import type { SurveyAnswer } from "@/features/passport/types/passport.types";

export type SurveyActionResult = { ok: true } | { ok: false; error: "invalid" | "session" | "limit" | "error" };

async function guard(token: unknown): Promise<{ code: string; token: string } | SurveyActionResult> {
  if (typeof token !== "string" || !isValidToken(token)) return { ok: false, error: "invalid" };
  const session = await readSession();
  if (!session) return { ok: false, error: "session" };
  if (!(await allowAttempt("claim"))) return { ok: false, error: "limit" };
  return { code: session.active, token };
}

function failure(error: unknown): SurveyActionResult {
  if (error instanceof PassportNotFoundError || dbErrorName(error) === "passport_not_found") return { ok: false, error: "session" };
  // Una regla de la base (pregunta obligatoria sin respuesta, tipo que no coincide, sin sello): el niño puede corregir o saltar.
  if (dbErrorName(error)) return { ok: false, error: "invalid" };
  console.error("survey action:", error instanceof Error ? error.message : error);
  return { ok: false, error: "error" };
}

/** Responde la encuesta de la sesión `token` para el explorador activo. Antes de ver el sello. */
export async function submitSurveyAction(token: string, answers: SurveyAnswer[]): Promise<SurveyActionResult> {
  try {
    const g = await guard(token);
    if ("ok" in g) return g;
    const clean = sanitizeAnswers(answers);
    if (!clean) return { ok: false, error: "invalid" };
    await submitSurvey(g.code, g.token, clean);
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

/** "Saltar": la encuesta no se vuelve a ofrecer para este ID y esta sesión. */
export async function skipSurveyAction(token: string): Promise<SurveyActionResult> {
  try {
    const g = await guard(token);
    if ("ok" in g) return g;
    await skipSurvey(g.code, g.token);
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}
