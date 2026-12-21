"use client";
import { useState, type CSSProperties } from "react";
import type { ExplorerDeki, Planet, Stamp } from "@/features/passport/types";
import { FlightReplay } from "../scene";
import s from "./book.module.css";
function date(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: iso.length === 10 ? "UTC" : "America/Mexico_City",
  });
}
function tint(color?: string) {
  return { "--tone": color || "#805bff" } as CSSProperties;
}
export function DekiCapsule({ deki }: { deki: ExplorerDeki }) {
  return (
    <div className={s.tube}>
      <div className={s.egg} data-born={deki?.status === "adopted"} />
      {deki?.status === "adopted"
        ? deki.name || deki.dna.species
        : "Conoce a tu Deki próximamente"}
    </div>
  );
}
function Seal({ planet, stamp }: { planet: Planet; stamp?: Stamp }) {
  return (
    <figure className={s.seal} title={stamp?.experienceName}>
      <div data-shape={planet.stampShape} data-empty={!stamp}>
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        >
          <circle cx="50" cy="50" r="22" />
          <ellipse
            cx="50"
            cy="50"
            rx="36"
            ry="10"
            transform="rotate(-28 50 50)"
          />
          <path d="M70 16v16M62 24h16M27 69v10M22 74h10" />
        </svg>
      </div>
      <figcaption>{stamp ? date(stamp.date) : "Por explorar"}</figcaption>
    </figure>
  );
}
export function StampReveal({
  planet,
  stamp,
  onDone,
}: {
  planet: Planet;
  stamp: Stamp;
  onDone: () => void;
}) {
  const [replay, setReplay] = useState(false);
  if (replay)
    return <FlightReplay planet={planet} onLanded={() => setReplay(false)} />;
  return (
    <div className={s.reveal} style={tint(planet.color)}>
      <small role="status">Sello recibido</small>
      <h2>{planet.name}</h2>
      <Seal planet={planet} stamp={stamp} />
      <p>{stamp.experienceName}</p>
      <button onClick={onDone}>Ver mi libreta →</button>
      <div>
        <button className={s.replay} onClick={() => setReplay(true)}>
          Ver vuelo en 3D
        </button>
      </div>
    </div>
  );
}
