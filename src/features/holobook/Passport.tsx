"use client";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { PassportView, Planet, Stamp } from "@/features/passport/types";
import { badge, date, spreads } from "./artwork";
import { bind } from "./binding";
import { preload } from "react-dom";
import logo from "./logo-dekids.png";
import { useSound } from "../scene";
import s from "./passport.module.css";

type Props = {
  view: PassportView;
  openAt?: string;
  onPageChange?: (page: string) => void;
};
export function HoloBook(props: Props) {
  preload(typeof logo === "string" ? logo : logo.src, {
    as: "image",
    fetchPriority: "high",
  });
  return <Reader key={props.view.code + "-" + props.openAt} {...props} />;
}
function Reader({ view, openAt, onPageChange }: Props) {
  const list = useMemo(() => spreads(view), [view]);
  const initial = openAt
    ? list.reduce(
        (found, item, i) => (item.planet?.id === openAt ? i : found),
        0,
      )
    : -1;
  const [current, set] = useState(initial),
    [detail, inspect] = useState<Stamp | null>(null);
  const index = Math.min(current, list.length - 1);
  const [saved, remember] = useState(Math.max(0, initial));
  const stage = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof bind> | null>(null);
  const sound = useSound();
  const closed = index < 0;
  const { planet, offset, reserve } = list[index] ?? list[0];
  const label = closed
    ? "Portada"
    : reserve
      ? "Antigravedad · Espacios para sellos"
      : planet?.name || "Credencial";
  const change = useEffectEvent((n: number) => {
    set(n);
    sound.play(n === -1 ? [294, 220] : [523, 784]);
    if (n >= 0) {
      remember(n);
      onPageChange?.(
        list[n].planet?.id ??
          (list[n].reserve ? "antigravedad-" + list[n].reserve : "credential"),
      );
    }
  });
  const start = useEffectEvent(() => index);
  useEffect(() => {
    const model = bind(stage.current!, view, list, start(), (n) => change(n));
    controller.current = model;
    return () => {
      model.dispose();
      controller.current = null;
    };
  }, [view, list]);
  function go(i: number) {
    controller.current?.go(i);
  }
  function open() {
    go(Math.min(saved, list.length - 1));
  }
  function next() {
    if (closed) open();
    else go(index + 1);
  }
  function previous() {
    if (!closed) go(index - 1);
  }
  const visited = view.planets.filter((p) => p.visited).length;
  const total = view.planets.reduce((n, p) => n + p.stamps.length, 0);
  const stamps = planet?.visited ? planet.stamps.slice(offset, offset + 2) : [];
  return (
    <div
      className={s.book}
      role="region"
      aria-label="Pasaporte Dekids"
      tabIndex={0}
      onKeyDown={(e) => {
        if (detail) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          previous();
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          next();
        }
        if (e.key === "Home") {
          e.preventDefault();
          go(-1);
        }
      }}
    >
      <div className={s.scene} ref={stage} data-closed={closed}>
        <div className={s.poster} aria-hidden>
          <div />
          PASAPORTE
        </div>
        <canvas aria-hidden className={s.webgl} />
        <canvas aria-hidden className={s.flat} />
        <span className={s.sr} aria-live="polite">
          {label}.{" "}
          {index === 0 && (
            <>
              {" "}
              {view.alias} {view.code}. Desde {date(view.since)}. {visited}{" "}
              {visited === 1 ? "planeta" : "planetas"}. {total}{" "}
              {total === 1 ? "sello" : "sellos"}. Conoce a tu Deki próximamente.
            </>
          )}
          {planet && !planet.visited ? "Planeta bloqueado" : ""}
          {planet?.nextSession &&
            " Próxima sesión " + date(planet.nextSession.date)}
        </span>
        {closed ? (
          <button
            type="button"
            className={s.front}
            aria-label="Abrir portada"
            onClick={open}
          />
        ) : (
          <>
            {index === 0 && (
              <button
                type="button"
                className={s.cloud}
                aria-label="Agitar la nube de partículas"
                onClick={() => controller.current?.scatter()}
              />
            )}
            {planet?.visited && (
              <button
                type="button"
                className={s.globe}
                aria-label={"Girar " + planet.name}
                onClick={() => {
                  controller.current?.rotate();
                  sound.play([740, 988]);
                }}
              />
            )}
            {stamps.map((stamp, i) => (
              <button
                type="button"
                aria-label={
                  "Ver sello de " +
                  stamp.experienceName +
                  " · " +
                  date(stamp.date)
                }
                key={stamp.sessionId}
                data-slot={i}
                className={s.seal}
                onClick={() => {
                  inspect(stamp);
                  sound.play();
                }}
              />
            ))}
            <button
              type="button"
              className={s.corner}
              aria-label="Voltear hoja hacia atrás"
              onClick={previous}
            />
            {index < list.length - 1 && (
              <button
                type="button"
                className={s.corner}
                data-next
                aria-label="Voltear hoja hacia adelante"
                onClick={next}
              />
            )}
          </>
        )}
      </div>
      <nav data-open={!closed} aria-label="Hojas del pasaporte">
        {closed ? (
          <button type="button" className={s.open} onClick={open}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.7"
              fill="none"
              aria-hidden
            >
              <path d="M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20" />
            </svg>{" "}
            Abrir libreta
          </button>
        ) : (
          <>
            <button
              type="button"
              className={s.arrow}
              onClick={previous}
              aria-label="Página anterior"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M15 5L8 12L15 19" />
              </svg>
            </button>
            <button
              type="button"
              className={s.center}
              onClick={() => go(-1)}
              aria-label={`Ir a portada. Hoja ${index + 1} de ${list.length}`}
            >
              <span>
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(list.length).padStart(2, "0")}
              </span>
              Ir a portada
            </button>
            <button
              type="button"
              className={s.arrow}
              onClick={next}
              disabled={index === list.length - 1}
              aria-label="Página siguiente"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M9 5L16 12L9 19" />
              </svg>
            </button>
          </>
        )}
        <button
          type="button"
          aria-label="Sonido de la libreta"
          aria-pressed={sound.enabled}
          className={s.audio}
          onClick={sound.toggle}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.8"
            aria-hidden
          >
            <path d="M3 9H7L12 5V19L7 15H3Z" />
            <path
              d={
                sound.enabled
                  ? "M15 8Q19 12 15 16 M18 5Q25 12 18 19"
                  : "M16 9L22 15M16 15L22 9"
              }
            />
          </svg>
        </button>
      </nav>
      {detail && planet && (
        <Inspector
          controller={controller}
          planet={planet}
          stamp={detail}
          close={() => inspect(null)}
        />
      )}
    </div>
  );
}
function Inspector({
  controller,
  planet,
  stamp,
  close,
}: {
  controller: React.RefObject<ReturnType<typeof bind> | null>;
  planet: Planet;
  stamp: Stamp;
  close: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = modal.current!;
    const ctx = canvas.current!.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 680, 680);
      badge(ctx, planet, stamp, 340, 327, 288);
    }
    node.showModal();
    const poster = canvas.current!;
    let stop: (() => void) | undefined;
    if (
      node.parentElement?.querySelector('[data-render="3d"]') &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      stop = controller.current?.medal(poster, planet.stampShape);
    }
    return () => {
      stop?.();
      node.close();
    };
  }, [planet, stamp, controller]);
  return (
    <dialog
      ref={modal}
      className={s.modal}
      style={{ "--tone": planet.color } as CSSProperties}
      aria-labelledby="stamp-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close();
      }}
    >
      <div
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--rot");
          e.currentTarget.style.removeProperty("--lean");
        }}
        onPointerMove={(e) => {
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--lean",
            (0.5 - (e.clientY - box.top) / box.height) * 32 + "deg",
          );
          e.currentTarget.style.setProperty(
            "--rot",
            ((e.clientX - box.left) / box.width - 0.5) * 54 + "deg",
          );
        }}
      >
        <button type="button" aria-label="Cerrar sello" onClick={close}>
          ×
        </button>
        <small>
          DEKIDS　✦　
          {String(
            planet.stamps.findIndex((st) => st.sessionId === stamp.sessionId) +
              1,
          ).padStart(2, "0")}
        </small>
        <h2 id="stamp-title">{planet.name}</h2>
        <div className={s.medal}>
          <canvas ref={canvas} width={680} height={680} />
        </div>
        <strong>{stamp.experienceName}</strong>
        <time dateTime={stamp.date}>{date(stamp.date)}</time>
      </div>
    </dialog>
  );
}
