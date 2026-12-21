"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { DekiDna } from "@/features/passport/types";
import { useSound } from "./useSound";
import { levels, limit, starsFor, startStatus, type Status } from "./levels";
import s from "./game.module.css";

export function IceGame({
  deki,
  onFinish,
}: {
  deki?: DekiDna;
  onFinish?: (score: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    input = useRef({ jump: false, level: 0, reset: false });
  const [level, select] = useState(0),
    [round, restart] = useState(0),
    [state, set] = useState<Status | null>(null),
    [error, failUI] = useState(false);
  const [best, save] = useState(() => levels.map(() => 0));
  const previous = useRef(startStatus);
  const sound = useSound(),
    color = deki?.traits.color;
  const report = useEffectEvent((next: Status) => {
    const last = previous.current;
    previous.current = next;
    set(next);
    if (next.impact > last.impact) {
      sound.play([104, 72]);
      if (
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        navigator.userActivation?.hasBeenActive
      )
        navigator.vibrate?.(30);
    }
    if (
      next.remaining < last.remaining &&
      (next.combo === 1 || next.combo % 4 === 0)
    )
      sound.play([660 + next.combo * 42]);
    if (next.seconds !== last.seconds && next.seconds <= 5 && next.seconds > 0)
      sound.play([440]);
    if (next.phase === "won") {
      const results = best.map((v, i) =>
        i === input.current.level ? Math.max(v, starsFor(next.jumps)) : v,
      );
      save(results);
      sound.play([523, 659, 784, 1047, 1319]);
      if (input.current.level === levels.length - 1)
        onFinish?.(results.reduce((a, b) => a + b, 0));
    } else if (next.phase === "lost") sound.play([392, 294, 220]);
    else if (next.score > last.score) sound.play([523, 659 + next.combo * 125]);
  });
  useEffect(() => {
    const canvas = ref.current!;
    let dead = false,
      dispose: (() => void) | undefined;
    function fail() {
      if (!dead) {
        dispose?.();
        dispose = undefined;
        failUI(true);
      }
    }
    void import("./arena")
      .then((m) => m.prepare())
      .then((start) => {
        if (!dead)
          dispose = start(
            canvas,
            typeof color === "string" ? color : undefined,
            input.current,
            (n) => report(n),
            fail,
          );
      })
      .catch(fail);
    return () => {
      dead = true;
      dispose?.();
    };
  }, [round, color]);
  function play(index: number) {
    input.current.jump = false;
    input.current.level = index;
    input.current.reset = !error;
    previous.current = startStatus;
    select(index);
    set(null);
    if (error) {
      failUI(false);
      restart((r) => r + 1);
    }
    ref.current?.focus({ preventScroll: true });
  }
  const current = levels[level],
    won = state?.phase === "won",
    lost = state?.phase === "lost",
    done = won || lost,
    final = won && level === levels.length - 1;
  const crystals = current.towers.length - (state?.score ?? 0);
  const total = best.reduce((a, b) => a + b, 0);
  const left = limit - (state?.jumps ?? 0);
  const stars = won && state ? starsFor(state.jumps) : 0;
  return (
    <div className={s.game}>
      <canvas
        key={round}
        ref={ref}
        aria-label="Torres de hielo. Muévete con las flechas y salta con espacio."
        tabIndex={0}
      />
      <div className={s.tools}>
        {state && !done && !error && (
          <button aria-label="Reiniciar nivel" onClick={() => play(level)}>
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M4 4v6h6M4.3 10a8 8 0 1 1 .7 6" />
            </svg>
          </button>
        )}
        <button
          aria-label="Sonido del juego"
          aria-pressed={sound.enabled}
          onClick={sound.toggle}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M2 9H6L12 4V20L6 15H2Z" />
            <path
              d={
                sound.enabled
                  ? "M15 8Q19 12 15 16 M18 5Q25 12 18 19"
                  : "M16 9L22 15M16 15L22 9"
              }
            />
          </svg>
        </button>
      </div>
      {error || !state ? (
        <div className={s.loading} role="status">
          <strong>
            {error ? "El 3D no está disponible" : "Preparando el hielo…"}
          </strong>
          {error && <button onClick={() => play(level)}>Reintentar</button>}
        </div>
      ) : (
        <>
          {!lost && (
            <header className={s.header}>
              <div className={s.eyebrow}>
                NIVEL 0{level + 1} / 05 <b>★ {total} / 15</b>
              </div>
              <h2>{current.title}</h2>
              <div className={s.tracker}>
                <strong
                  data-urgent={state.seconds <= 5}
                  aria-label={state.seconds + " segundos"}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <circle cx="12" cy="13.5" r="8" />
                    <path d="M10 2h4m-2 0v3m6 2 2-2m-8 5v4" />
                  </svg>
                  00:{String(state.seconds).padStart(2, "0")}
                </strong>
                <span>
                  <b>{state.remaining}</b>{" "}
                  {state.remaining === 1 ? "cubo" : "cubos"}
                </span>
                <span
                  data-last={crystals === 1}
                  aria-label={
                    crystals + (crystals === 1 ? " cristal" : " cristales")
                  }
                >
                  {current.towers.map((_, i) => (
                    <i key={i} data-lit={i < crystals} />
                  ))}
                </span>
              </div>
              {crystals === 1 && state.remaining > 0 && !done && (
                <div className={s.warning} role="status">
                  ¡Último cristal!
                </div>
              )}
            </header>
          )}
          {!done && state.combo >= 3 && (
            <div key={state.score} className={s.combo} role="status">
              ¡Combo ×{state.combo}!
            </div>
          )}
          {!done ? (
            <div className={s.hud}>
              <p>
                {!state.remaining
                  ? "¡Arena despejada!"
                  : state.phase === "settling"
                    ? "Último impacto…"
                    : !state.started
                      ? "Saca todos los cubos antes de que caiga el último cristal."
                      : crystals === 1
                        ? "Vacía el círculo antes de que toque el hielo."
                        : current.hint}
              </p>
              <div className={s.bar}>
                <div className={s.fuel} aria-live="polite">
                  {left} {left === 1 ? "salto" : "saltos"}
                  <div aria-hidden>
                    {Array.from({ length: limit }, (_, i) => (
                      <i key={i} data-lit={i < left} />
                    ))}
                  </div>
                </div>
                <button
                  className={s.primary}
                  disabled={!left || !state.ready || !state.remaining}
                  onClick={() => {
                    input.current.jump = true;
                    ref.current?.focus({ preventScroll: true });
                  }}
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M12 16V3M6 9l6-6 6 6M5 21h14" />
                  </svg>
                  Saltar <kbd>Espacio</kbd>
                </button>
              </div>
              <small>
                <span className={s.touch}>Toca el hielo para moverte</span>
                <span className={s.keys}>
                  Haz clic o usa las flechas
                </span> · <b>★★★</b> en 2 saltos
              </small>
            </div>
          ) : (
            <div className={s.result} role="status" data-win={won}>
              <div className={s.card}>
                <div className={s.summary}>
                  <div className={s.eyebrow}>
                    {final ? "ROMPEHIELOS" : "NIVEL 0" + (level + 1) + " / 05"}
                  </div>
                  <h2>
                    {final
                      ? "¡Misión cumplida!"
                      : won
                        ? "¡Nivel superado!"
                        : state.reason === "time"
                          ? "Tiempo agotado"
                          : state.reason === "crystal"
                            ? "Cayó el último cristal"
                            : "Sin saltos"}
                  </h2>
                  {lost && (
                    <p className={s.remaining}>
                      {state.remaining === 1
                        ? "Faltó sacar 1 cubo"
                        : `Faltó sacar ${state.remaining} cubos`}{" "}
                      del círculo
                    </p>
                  )}
                </div>
                <div className={s.actions}>
                  {won && (
                    <div
                      className={s.stars}
                      aria-label={stars + " de 3 estrellas"}
                    >
                      {[1, 2, 3].map((n) => (
                        <span key={n} data-lit={n <= stars}>
                          ★
                        </span>
                      ))}
                    </div>
                  )}
                  <p>
                    {won
                      ? state.jumps +
                        " " +
                        (state.jumps === 1 ? "salto" : "saltos") +
                        " · " +
                        total +
                        " de 15 estrellas"
                      : current.hint}
                  </p>
                  {won && (
                    <button
                      className={s.primary}
                      onClick={() => play(final ? 0 : level + 1)}
                    >
                      {final ? "Volver al inicio" : "Siguiente nivel"} →
                    </button>
                  )}
                  <button
                    className={lost ? s.primary : undefined}
                    onClick={() => play(level)}
                  >
                    {won ? "Repetir nivel" : "Reintentar"}
                  </button>
                  <div className={s.levels}>
                    {best.map((value, i) => (
                      <button
                        key={i}
                        aria-current={level === i ? "step" : undefined}
                        disabled={i > 0 && !best[i - 1]}
                        aria-label={
                          "Nivel " + (i + 1) + ", " + value + " estrellas"
                        }
                        onClick={() => play(i)}
                      >
                        {i + 1}
                        <small>{"★".repeat(value)}</small>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
