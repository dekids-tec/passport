import { PassportNotFoundError, dbErrorName } from "@/lib/dbErrors";
import { query } from "@/services/db";
import { parseSurveyQuestions } from "@/features/passport/utils/parseSurvey";
import type { PassportView, SurveyAnswer, SurveyQuestion } from "@/features/passport/types/passport.types";
import { buildClaim, parsePassportView } from "@/features/passport/utils/parseView";
import type { ClaimResult } from "@/features/passport/types/passport.types";

/** `pasaporte.passport_view`: la libreta completa del ID. Lanza `PassportNotFoundError` si ya no existe. */
export async function getPassportView(code: string): Promise<PassportView> {
  try {
    const { rows } = await query<{ view: unknown }>("select pasaporte.passport_view($1) as view", [code]);
    return parsePassportView(rows[0]?.view);
  } catch (error) {
    if (dbErrorName(error) === "passport_not_found") throw new PassportNotFoundError();
    throw error;
  }
}

export class AliasInvalidError extends Error {
  constructor(readonly blocked: boolean) {
    super(blocked ? "alias_blocked" : "alias_invalid");
  }
}

/** `pasaporte.set_alias`: 2 a 20 caracteres, sin palabras bloqueadas. */
export async function saveAlias(code: string, alias: string): Promise<string> {
  try {
    const { rows } = await query<{ set_alias: string }>("select pasaporte.set_alias($1, $2) as set_alias", [code, alias]);
    return rows[0].set_alias;
  } catch (error) {
    if (dbErrorName(error) === "alias_invalid") throw new AliasInvalidError(false);
    if (dbErrorName(error) === "alias_blocked") throw new AliasInvalidError(true);
    if (dbErrorName(error) === "passport_not_found") throw new PassportNotFoundError();
    throw error;
  }
}

/** `pasaporte.claim_visit` + la libreta, para entregar el sello con su planeta. */
export async function claimVisit(code: string, token: string): Promise<{ claim: ClaimResult; view: PassportView }> {
  // `select *`: la base devuelve también `planet` (T-35, sección C); si no viniera, se busca en la libreta.
  const { rows } = await query<{ result: string; stamp: unknown; planet?: unknown }>("select * from pasaporte.claim_visit($1, $2)", [code, token]);
  const row = rows[0];
  if (!row) throw new Error("claim_visit no devolvió resultado.");
  const view = await getPassportView(code);
  return { claim: buildClaim(row.result, row.stamp, view, row.planet), view };
}

/** Preguntas pendientes de la sesión para este ID (vacío si no hay, o ya contestó o saltó). */
export async function getSessionSurvey(code: string, token: string): Promise<SurveyQuestion[]> {
  const { rows } = await query<{ survey: unknown }>("select pasaporte.session_survey($1, $2) as survey", [code, token]);
  return parseSurveyQuestions(rows[0]?.survey);
}

export async function submitSurvey(code: string, token: string, answers: SurveyAnswer[]): Promise<void> {
  await query("select pasaporte.submit_survey($1, $2, $3::jsonb)", [code, token, JSON.stringify(answers)]);
}

export async function skipSurvey(code: string, token: string): Promise<void> {
  await query("select pasaporte.skip_survey($1, $2)", [code, token]);
}
