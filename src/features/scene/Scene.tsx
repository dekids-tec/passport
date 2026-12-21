"use client";
import { useRef, useEffect, useEffectEvent } from "react";
import type { Planet } from "@/features/passport/types";
import s from "./scene.module.css";
import { preload } from "react-dom";
import poster from "./deki.webp";
import { useSound } from "./useSound";

export function DekiHost({
  mood,
}: {
  mood: "idle" | "wave" | "explain" | "celebrate";
}) {
  preload(typeof poster === "string" ? poster : poster.src, {
    as: "image",
    fetchPriority: "high",
  });
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let dispose: (() => void) | undefined,
      dead = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function fail() {
      canvas.hidden = true;
      dispose?.();
      dispose = undefined;
    }
    motion.addEventListener("change", fail);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!motion.matches)
        void import("./host")
          .then((m) => {
            if (!dead) dispose = m.host(canvas, fail);
          })
          .catch(fail);
    });
    observer.observe(canvas);
    return () => {
      dead = true;
      motion.removeEventListener("change", fail);
      observer.disconnect();
      dispose?.();
    };
  }, []);
  return (
    <button type="button" className={s.host} aria-label="Saludar a Deki">
      <canvas data-mood={mood} ref={ref} />
    </button>
  );
}

export function FlightReplay({
  planet,
  onLanded,
}: {
  planet: Planet;
  onLanded: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    slot = useRef<HTMLDivElement>(null);
  const sound = useSound();
  const landed = useRef(false);
  function finish() {
    if (!landed.current) {
      landed.current = true;
      onLanded();
    }
  }
  const arrive = useEffectEvent(() => {
    sound.play();
    finish();
  });
  useEffect(() => {
    const canvas = ref.current!,
      target = slot.current!;
    let dispose: (() => void) | undefined,
      dead = false;
    let timer = window.setTimeout(() => arrive(), 20000);
    function fallback() {
      if (dead) return;
      canvas.hidden = true;
      clearTimeout(timer);
      timer = window.setTimeout(() => arrive(), 1000);
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", fallback);
    if (motion.matches) fallback();
    else
      void import("./render")
        .then((m) => {
          if (!dead)
            dispose = m.animateDeki(canvas, target, () => arrive(), fallback);
        })
        .catch(fallback);
    return () => {
      dead = true;
      motion.removeEventListener("change", fallback);
      clearTimeout(timer);
      dispose?.();
    };
  }, []);
  return (
    <div className={s.flight}>
      <canvas data-flight="true" ref={ref} />
      <div ref={slot} />
      <strong role="status">Rumbo a {planet.name}</strong>
      <footer>
        <button aria-pressed={sound.enabled} onClick={sound.toggle}>
          Audio {sound.enabled ? "sí" : "no"}
        </button>
        <button onClick={finish}>Saltar vuelo →</button>
      </footer>
    </div>
  );
}

// First visit stays offline-capable after hydration. Three is only requested for replay.
export function Flight({
  planet,
  onLanded,
}: {
  planet: Planet;
  onLanded: () => void;
}) {
  const landed = useRef(false);
  function finish() {
    if (!landed.current) {
      landed.current = true;
      onLanded();
    }
  }
  const end = useEffectEvent(finish);
  useEffect(() => {
    const timer = setTimeout(
      () => end(),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 400 : 2450,
    );
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className={s.fast}>
      <div aria-hidden />
      <strong role="status">Rumbo a {planet.name}</strong>
      <button onClick={finish}>Saltar vuelo →</button>
    </div>
  );
}
