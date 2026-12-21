"use client";

import type { LandingExperience } from "@/features/passport/types";

export type JoinSectionProps = {
  experiences: readonly LandingExperience[];
  onOpenPassport: () => void;
};

import s from "./JoinSection.module.css";
export function JoinSection({ experiences, onOpenPassport }: JoinSectionProps) {
  return (
    <section id="unete">
      <div>
        <small>Únete</small>
        <h2>
          Gana tu primer
          <br />
          <em>sello.</em>
        </h2>
        <p>
          Tu DekidserID llega en tu correo y en tu pase de abordaje.
        </p>
        {experiences.map((e) => (
          <a
            className={s.offer}
            rel="noopener noreferrer"
            key={e.name}
            href={e.href}
          >
            <strong>{e.name}</strong>
            <span>{e.description}</span>
            <i aria-hidden>↗</i>
          </a>
        ))}
        <button type="button" className={s.open} onClick={onOpenPassport}>
          Abrir mi pasaporte →
        </button>
      </div>
    </section>
  );
}
