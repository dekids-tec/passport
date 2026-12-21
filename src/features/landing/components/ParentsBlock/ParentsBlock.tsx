import s from "./ParentsBlock.module.css";
export function ParentsBlock() {
  return (
    <section className={s.family} id="papas">
      <div>
        <small></small>
        <h2>
          El
          <br />
          <em>DekidserID</em>
        </h2>
        <p>
          Tu pasaporte no pide datos personales: solo tu DekidserID.
        </p>
        <p>
          ¿No tienes tu DekidserID? No te preocupes, escribe al equipo Dekids
          para recuperarlo.
        </p>
      </div>
    </section>
  );
}
