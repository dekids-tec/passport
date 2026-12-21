"use client";

import { useState, useTransition } from "react";
import { SurveyFlow } from "@/features/survey";
import { skipSurveyAction, submitSurveyAction, type SurveyActionResult } from "@/features/passport/actions/survey.actions";
import { ClaimPage } from "@/features/passport/components/ClaimPage/ClaimPage";
import type { ClaimOutcome } from "@/features/passport/types/claim.types";
import type { PassportView, SurveyAnswer, SurveyQuestion } from "@/features/passport/types/passport.types";

const ERRORS = {
  invalid: "Revisa tus respuestas o salta la encuesta.",
  session: "Abre tu pasaporte otra vez para contestar.",
  limit: "Demasiados intentos. Espera unos minutos y prueba otra vez.",
  error: "No se guardaron tus respuestas. Intenta de nuevo o salta.",
} as const;

export type ClaimFlowProps = {
  outcome: ClaimOutcome;
  view: PassportView | null;
  /** El token de la sesión (el mismo de `/v/<token>`). */
  token: string;
  /** Preguntas que faltan por contestar; vacío = directo al sello. */
  questions: SurveyQuestion[];
};

// LÓGICA (Sonnet; PASAPORTE-CONTRATO §9): el sello ya quedó guardado al escanear; la encuesta va antes de verlo y se
// puede saltar. Después sigue lo de siempre (`ClaimPage`: Flight → StampReveal → libreta).
export function ClaimFlow({ outcome, view, token, questions }: ClaimFlowProps) {
  const [surveyDone, setSurveyDone] = useState(questions.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const planet = outcome.result === "stamped" || outcome.result === "already_stamped" ? outcome.planet : null;
  if (surveyDone || !planet) return <ClaimPage outcome={outcome} view={view} />;

  function finish(run: () => Promise<SurveyActionResult>, ignoreFailure: boolean) {
    setError(null);
    startTransition(async () => {
      let result: SurveyActionResult;
      try {
        result = await run();
      } catch {
        result = { ok: false, error: "error" };
      }
      if (result.ok || ignoreFailure) setSurveyDone(true);
      else setError(ERRORS[result.error]);
    });
  }

  return (
    <SurveyFlow
      questions={questions}
      planet={planet}
      pending={pending}
      error={error}
      onSubmit={(answers: SurveyAnswer[]) => finish(() => submitSurveyAction(token, answers), false)}
      // Saltar nunca atora al niño: si no se pudo guardar, igual pasa al sello (la encuesta se ofrece otra vez luego).
      onSkip={() => finish(() => skipSurveyAction(token), true)}
    />
  );
}
