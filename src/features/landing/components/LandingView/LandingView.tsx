"use client";
import {
  useRef,
  useEffect,
  useState,
  useEffectEvent,
  type ReactNode,
} from "react";
import type { LandingExperience } from "@/features/passport/types";
import { useSound, loadJourney } from "../../../scene";
import { JoinSection } from "../JoinSection/JoinSection";
import { HowItWorksSection } from "../HowItWorksSection/HowItWorksSection";
import { ParentsBlock } from "../ParentsBlock/ParentsBlock";
import { preload } from "react-dom";
import brandImage from "./logo-dekids.png";
import stillImage from "./deki.webp";
import s from "./LandingView.module.css";
const brandURL = typeof brandImage === "string" ? brandImage : brandImage.src;
const stillURL = typeof stillImage === "string" ? stillImage : stillImage.src;
export type LandingViewProps = {
  experiences: readonly LandingExperience[];
  hasSession: boolean;
  passportHref: string;
  sheet: ReactNode;
  onOpenPassport: () => void;
};
const chapters = ["inicio", "dekis", "como-funciona", "unete", "papas"];
const titles = ["Inicio", "Los Dekis", "Cómo funciona", "Únete", "Familias"];
const prompts = [
  "Toca a Deki",
  "Pasar el balón",
  "Gira el sello",
  "Haz una pirueta",
  "Dale un abrazo",
];
const replies = [
  "¡Despegue!",
  "Pasar el balón",
  "¡Sello en órbita!",
  "¡Vuelta completa!",
  "¡Abrazo recibido!",
];
export function LandingView({
  experiences,
  hasSession,
  passportHref,
  sheet,
  onOpenPassport,
}: LandingViewProps) {
  preload(brandURL, { as: "image", fetchPriority: "high" });
  preload(stillURL, { as: "image", fetchPriority: "high" });
  useEffect(() => {
    const html = document.documentElement;
    const old = html.style.scrollBehavior;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      html.style.scrollBehavior = motion.matches ? "auto" : "smooth";
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      html.style.scrollBehavior = old;
    };
  }, []);
  const target = useRef<HTMLButtonElement>(null);
  const [chapter, setChapter] = useState(0);
  const [tap, setTap] = useState(0);

  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const sections = chapters.map((id) => document.getElementById(id)!);
    function scroll() {
      const index = sections.findIndex(
        (el) => el.getBoundingClientRect().bottom > innerHeight * 0.45,
      );
      setChapter(index === -1 ? sections.length - 1 : index);
    }
    const anchor = sections.find((el) => "#" + el.id === location.hash);
    if (anchor && window.scrollY === 0)
      anchor.scrollIntoView({ behavior: "instant" });
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
    };
  }, []);
  useEffect(() => {
    if (!tap) return;
    const timeout = setTimeout(() => setTap(0), 1450);
    return () => clearTimeout(timeout);
  }, [tap]);
  const ref = useRef<HTMLCanvasElement>(null),
    sound = useSound();
  const cue = useEffectEvent((index: number) =>
    sound.play(
      [
        [330, 494],
        [440, 659],
        [523, 784],
        [392, 587],
        [392, 523],
      ][index],
    ),
  );
  useEffect(() => {
    const timer = setTimeout(() => cue(chapter), 450);
    return () => clearTimeout(timer);
  }, [chapter]);
  useEffect(() => {
    const c = ref.current!;
    const main = c.closest("main")!;
    // A single reveal for the controls, the typography and the first complete frame.
    const reveal = () => {
      if (!dead) main.dataset.entered = "true";
    };
    const artwork = Promise.allSettled([
      document.fonts.load("700 32px OrbitDK"),
      ...[brandURL, stillURL].map((url) => {
        const img = new Image();
        img.src = url;
        return img.decode();
      }),
    ]);
    const check = () => {
      if (c.hidden || c.dataset.ready) void artwork.then(reveal);
    };
    const observer = new MutationObserver(check);
    observer.observe(c, {
      attributes: true,
      attributeFilter: ["data-ready", "hidden"],
    });
    const timer = setTimeout(reveal, 3000);
    let dead = false,
      dispose: (() => void) | undefined;
    function fail() {
      c.hidden = true;
      dispose?.();
      dispose = undefined;
      c.parentElement?.style.setProperty("--flash", "0");
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", fail);
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (
      motion.matches ||
      connection?.saveData ||
      connection?.effectiveType?.includes("2g")
    )
      fail();
    else
      void loadJourney()
        .then((m) => {
          if (!dead && !c.hidden) dispose = m.journey(c, fail, target.current!);
        })
        .catch(fail);
    return () => {
      dead = true;
      observer.disconnect();
      clearTimeout(timer);
      motion.removeEventListener("change", fail);
      dispose?.();
    };
  }, []);
  function aimStatic(x: number) {
    if (chapter !== 1 || !ref.current?.hidden) return;
    const main = ref.current.closest("main");
    const u = x / innerWidth;
    if (main)
      main.dataset.receiver = u < 0.36 ? "Piko" : u > 0.64 ? "Zumi" : "Deki";
  }
  const response = tap ? replies[chapter] : prompts[chapter];
  return (
    <>
      <main
        className={s.main}
        data-chapter={chapter}
        onKeyDown={(e) => {
          if (e.key === "Escape") setMenu(false);
        }}
      >
        <div className={s.sky} aria-hidden>
          <canvas ref={ref} />

          <div
            className={s.still}
            data-reaction={tap && chapter !== 1 ? 0 : -1}
          >
            <i />
            <i />
            <i />
            <b key={tap} />
          </div>
        </div>
        <div className={s.loader} aria-hidden>
          <b />
          <i />
          Preparando el viaje
        </div>
        <header>
          <a
            href="#inicio"
            aria-label="Dekids"
            className={s.brand}
            onClick={() => setMenu(false)}
          />
          <div id="dekids-nav" data-open={menu} className={s.links}>
            {chapters.map((id, i) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={chapter === i ? "location" : undefined}
                onClick={() => setMenu(false)}
              >
                {titles[i]}
              </a>
            ))}
          </div>
          <button
            className={s.audio}
            aria-label="Sonido"
            aria-pressed={sound.enabled}
            onClick={sound.toggle}
          >
            <span aria-hidden>
              {[7, 15, 11, 21, 9].map((n) => (
                <i
                  key={n}
                  style={{ height: n, animationDelay: -n * 0.15 + "s" }}
                />
              ))}
            </span>
            {sound.enabled ? "Audio sí" : "Audio no"}
          </button>
          <button
            className={s.menu}
            aria-expanded={menu}
            aria-controls="dekids-nav"
            onClick={() => setMenu(!menu)}
          >
            {menu ? "Cerrar" : "Menú"}
          </button>
        </header>
        <button
          type="button"
          className={s.touch}
          ref={target}
          aria-label={prompts[chapter]}
          onPointerMove={(event) => aimStatic(event.clientX)}
          onPointerDown={(event) => aimStatic(event.clientX)}
          onClick={() => {
            setTap((n) => n + 1);
            setMenu(false);
            sound.play(
              [
                [392, 587, 784],
                [740, 988, 1175],
                [494, 622, 740],
                [330, 660, 1320],
                [523, 659, 784, 1047],
              ][chapter],
            );
          }}
        >
          <span aria-live="polite" data-tap={!!tap} key={tap}>
            <i />
            {response}
          </span>
        </button>
        <section id="inicio">
          <div>
            <small>Pasaporte Dekids</small>
            <h1>
              Explora
              <br />
              con <em>Dekids</em>
            </h1>
            <p>
              Cada experiencia es un planeta. Cada visita deja un sello. ¿Hasta
              dónde vas a llegar?
            </p>
            <a className={s.next} href="#dekis">
              Conoce a los Dekis <span>↓</span>
            </a>
          </div>
        </section>
        <section id="dekis" className={s.pitch} aria-labelledby="dekis-title">
          <div className={s.intro}>
            <h2 id="dekis-title">
              Conoce a los <em>Dekis</em>
            </h2>
            <p>Piko, Deki y Zumi te acompañan en cada aventura.</p>
          </div>
          <div className={s.aim}>
            <span>Piko</span>
            <span>Deki</span>
            <span>Zumi</span>
            <p>
              <b>Apunta y haz clic</b>
              <strong>Toca a un Deki</strong> para pasar el balón
            </p>
          </div>
        </section>
        <HowItWorksSection />
        <JoinSection
          experiences={experiences}
          onOpenPassport={onOpenPassport}
        />
        <ParentsBlock />
        <footer>
          <div className={s.progress}>
            <b>0{chapter + 1}</b>
            <i>
              <span style={{ width: 20 * (chapter + 1) + "%" }} />
            </i>
            05
          </div>
          <nav aria-label="Acciones principales">
            <a href="#unete">Únete</a>
            <button
              onClick={() => {
                setMenu(false);
                sound.play();
                onOpenPassport();
              }}
            >
              Abrir mi pasaporte <span aria-hidden>↗</span>
            </button>
            {hasSession && <a href={passportHref}>Ir a mi pasaporte</a>}
          </nav>
        </footer>
      </main>
      {sheet}
    </>
  );
}
