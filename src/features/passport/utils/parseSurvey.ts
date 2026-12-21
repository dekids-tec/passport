import type { SurveyAnswer, SurveyQuestion } from "@/features/passport/types/passport.types";

// `pasaporte.session_survey` devuelve las preguntas pendientes como jsonb (PASAPORTE-CONTRATO §9). Se revisa
// la forma; las preguntas que no se entienden se descartan (la encuesta nunca debe romper el sello).

function obj(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
function str(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

export function parseSurveyQuestions(raw: unknown): SurveyQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): SurveyQuestion[] => {
    const q = obj(item);
    const id = str(q?.id);
    const prompt = str(q?.prompt);
    if (!q || !id || !prompt) return [];
    const required = q.required === true;
    switch (q.kind) {
      case "text": {
        const max = Number(q.maxLength ?? q.max_length);
        return [{ id, kind: "text", prompt, required, maxLength: Number.isFinite(max) && max > 0 ? Math.min(max, 500) : 200 }];
      }
      case "scale":
        return [{ id, kind: "scale", prompt, required, minLabel: str(q.minLabel ?? q.min_label) ?? "", maxLabel: str(q.maxLabel ?? q.max_label) ?? "" }];
      case "choice": {
        const options = Array.isArray(q.options)
          ? q.options.flatMap((o) => {
              const x = obj(o);
              const oid = str(x?.id);
              const label = str(x?.label);
              return oid && label ? [{ id: oid, label }] : [];
            })
          : [];
        return options.length > 0 ? [{ id, kind: "choice", prompt, required, options }] : [];
      }
      default:
        return [];
    }
  });
}

/** Lo que llega del navegador no se cree: se deja solo lo que cabe en `SurveyAnswer`. Null si la forma es otra. */
export function sanitizeAnswers(raw: unknown): SurveyAnswer[] | null {
  if (!Array.isArray(raw) || raw.length > 30) return null;
  const out: SurveyAnswer[] = [];
  for (const item of raw) {
    const a = obj(item);
    const questionId = str(a?.questionId);
    if (!a || !questionId || questionId.length > 80) return null;
    const answer: SurveyAnswer = { questionId };
    if (a.text !== undefined) {
      if (typeof a.text !== "string") return null;
      answer.text = a.text.trim().slice(0, 500);
    }
    if (a.value !== undefined) {
      if (typeof a.value !== "number" || !Number.isInteger(a.value) || a.value < 1 || a.value > 5) return null;
      answer.value = a.value;
    }
    if (a.optionId !== undefined) {
      if (typeof a.optionId !== "string" || a.optionId.length > 80) return null;
      answer.optionId = a.optionId;
    }
    out.push(answer);
  }
  return out;
}
