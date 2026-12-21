"use client";

import { useState, useRef, type CSSProperties } from "react";
import type {
  Planet,
  SurveyAnswer,
  SurveyQuestion,
} from "@/features/passport/types";
import styles from "./SurveyFlow.module.css";

export type SurveyFlowProps = {
  questions: SurveyQuestion[];
  planet: Planet;
  /** Se está enviando. */
  pending: boolean;
  /** Mensaje ya redactado, o null. */
  error: string | null;
  onSubmit: (answers: SurveyAnswer[]) => void;
  onSkip: () => void;
};

function answered(a?: SurveyAnswer) {
  return !!(
    a?.text?.trim() ||
    a?.value !== undefined ||
    a?.optionId !== undefined
  );
}
export function SurveyFlow({
  questions,
  planet,
  pending,
  error,
  onSubmit,
  onSkip,
}: SurveyFlowProps) {
  const [index, go] = useState(0);
  const [answers, update] = useState<Record<string, SurveyAnswer>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const q = questions[index];
  if (!q) return null;
  const current = answers[q.id],
    last = index === questions.length - 1;
  const blocked = pending || (q.required && !answered(current));
  function set(value: Omit<SurveyAnswer, "questionId">) {
    update((prev) => ({ ...prev, [q.id]: { questionId: q.id, ...value } }));
  }
  function change(step: number) {
    go(index + step);
    requestAnimationFrame(() => heading.current?.focus());
  }
  function next() {
    if (blocked) return;
    if (!last) return change(1);
    onSubmit(questions.map((item) => answers[item.id]).filter(answered));
  }
  return (
    <main
      className={styles.main}
      style={{ "--planet": planet.color } as CSSProperties}
    >
      <header>
        <span>{planet.name}</span>
        <button disabled={pending} onClick={onSkip}>
          Saltar
        </button>
      </header>
      <div className={styles.track} aria-hidden>
        {questions.map((item, i) => (
          <i key={item.id} data-on={i <= index} />
        ))}
      </div>
      <div className={styles.intro}>
        <span aria-hidden />
        Tu sello ya está guardado.
      </div>
      <form
        aria-busy={pending}
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        <section key={q.id}>
          <small>
            Pregunta {index + 1} de {questions.length}　·　
            {q.required ? "Obligatoria" : "Opcional"}
          </small>
          <h1 ref={heading} tabIndex={-1} id="survey-question">
            {q.prompt}
          </h1>
          <fieldset disabled={pending} aria-labelledby="survey-question">
            {q.kind === "text" ? (
              <>
                <textarea
                  aria-labelledby="survey-question"
                  placeholder="Escribe aquí…"
                  required={q.required}
                  maxLength={q.maxLength}
                  rows={4}
                  value={current?.text ?? ""}
                  onChange={(e) => set({ text: e.target.value })}
                />
                <output>
                  {current?.text?.length ?? 0} / {q.maxLength}
                </output>
              </>
            ) : q.kind === "scale" ? (
              <>
                <div className={styles.scale}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={current?.value === n}
                      onClick={() => set({ value: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className={styles.labels}>
                  <span>{q.minLabel}</span>
                  <span>{q.maxLabel}</span>
                </div>
              </>
            ) : (
              q.options.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  aria-pressed={current?.optionId === o.id}
                  onClick={() => set({ optionId: o.id })}
                >
                  {o.label}
                </button>
              ))
            )}
          </fieldset>
        </section>
        {error && <p role="alert">{error}</p>}
        <footer>
          {index > 0 && (
            <button
              type="button"
              aria-label="Anterior"
              disabled={pending}
              onClick={() => change(-1)}
            >
              ←
            </button>
          )}
          <button type="submit" disabled={blocked}>
            {pending
              ? "Enviando…"
              : last
                ? "Enviar y ver mi sello"
                : "Siguiente"}
            　→
          </button>
        </footer>
      </form>
    </main>
  );
}
