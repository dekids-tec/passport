import s from "./HowItWorksSection.module.css";
export function HowItWorksSection() {
  return (
    <section className={s.steps} id="como-funciona">
      <div>
        <small>Cómo funciona</small>
        <h2>
          De visita
          <br />
          <em>en visita.</em>
        </h2>
        <ol>
          <li>Abre tu pasaporte con tu ID de 7 dígitos.</li>
          <li>Escanea el QR de cada sesión para recibir tu sello.</li>
          <li>Pronto nacerá tu propio Deki.</li>
        </ol>
        <a href="#unete">Elige tu planeta　↓</a>
      </div>
    </section>
  );
}
