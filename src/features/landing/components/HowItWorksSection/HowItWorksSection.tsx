import s from "./HowItWorksSection.module.css";
export function HowItWorksSection() {
  return (
    <section className={s.steps} id="como-funciona">
      <div>
        <small>Cómo funciona</small>
        <h2>
          Registra
          <br />
          <em>tus visitas</em>
        </h2>
        <ol>
          <li>Vive una experiencia y recibe tu ID.</li>
          <li>Escanea el QR de la pantalla: cae tu sello.</li>
          <li>Junta sellos y llega a tu propio Deki.</li>
        </ol>
        <a href="#unete">Ver experiencias ↓</a>
      </div>
    </section>
  );
}
