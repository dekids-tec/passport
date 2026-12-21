"use client";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import type { EventScreenView } from "@/features/passport/types";
import { DekiHost } from "./Scene";
import { useSound } from "./useSound";
import s from "./EventStage.module.css";

// The QR never participates in the arrival animation or layout changes.
const Code = memo(function Code({ svg }: { svg: string }) {
  return (
    <div
      className={s.code}
      role="img"
      aria-label="QR para recibir tu sello"
      style={{
        backgroundImage:
          'url("data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(svg) +
          '")',
      }}
    />
  );
});
export function EventStage({ screen }: { screen: EventScreenView }) {
  const { stampsCount: count, recent } = screen;
  const previous = useRef(count);
  const [party, setParty] = useState(false);
  const { toggle, enabled, play } = useSound();
  const chime = useRef(play);
  useEffect(() => {
    chime.current = play;
  }, [play]);
  useEffect(() => {
    const increased = count > previous.current;
    previous.current = count;
    const start = setTimeout(() => {
      setParty(increased);
      if (increased) chime.current([523, 784, 1047]);
    }, 0);
    const end = setTimeout(() => setParty(false), 2700);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [count]);
  return (
    <main
      className={s.stage}
      style={{ "--planet": screen.planet?.color || "#7b5cff" } as CSSProperties}
    >
      <section className={s.left}>
        <header>
          <span>DEKIDS　/　PASAPORTE</span>
          <button type="button" aria-pressed={enabled} onClick={toggle}>
            ♫　Audio {enabled ? "sí" : "no"}
          </button>
        </header>
        <h1
          style={{
            fontSize:
              screen.experienceName.length > 21 ? "min(4vw,6vh)" : undefined,
          }}
        >
          {screen.experienceName}
        </h1>
        <div className={s.space} data-party={party}>
          <div className={s.orbit} />
          <div className={s.character}>
            <DekiHost mood={party ? "celebrate" : "wave"} />
          </div>
          {party && (
            <div key={count} className={s.burst} aria-hidden>
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} style={{ "--a": i * 15 + "deg" } as CSSProperties} />
              ))}
            </div>
          )}
          <div className={s.total} aria-live="polite">
            <b
              key={count}
              style={{
                fontSize:
                  count >= 100
                    ? "min(" + 31 / String(count).length + "cqw,30cqh)"
                    : undefined,
              }}
            >
              {count}
            </b>
            {count === 1 ? "sello" : "sellos"}
          </div>
        </div>
        <div className={s.arrivals}>
          <strong>Acaban de llegar</strong>
          <ul aria-live="polite">
            {recent.slice(0, 6).map((r) => (
              <li key={r.at + r.maskedCode}>
                DK-•••-{r.maskedCode.match(/\d{4}$/)?.[0] ?? "••••"}
              </li>
            ))}
          </ul>
          {!recent.length && <p>Inaugura la lista con tu sello.</p>}
        </div>
      </section>
      <section className={s.scan}>
        {screen.active && screen.qrSvg ? (
          <>
            <h2>Escanea y recibe tu sello</h2>
            <Code svg={screen.qrSvg} />
          </>
        ) : (
          <h2>Esta sesión ya cerró</h2>
        )}
      </section>
    </main>
  );
}
