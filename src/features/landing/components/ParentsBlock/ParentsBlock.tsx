import s from "./ParentsBlock.module.css";
export function ParentsBlock() {
  return (
    <section className={s.family} id="papas">
      <div>
        <small>Para papás y mamás</small>
        <h2>
          Explorar
          <br />
          <em>en familia.</em>
        </h2>
        <p>
          Para ver sus sellos y jugar con Deki solo necesitan el ID. No se pide
          nombre ni correo.
        </p>
        <p>
          ¿Perdieron la tarjeta? Busquen su ID en el correo de la compra o
          escriban al equipo Dekids.
        </p>
      </div>
    </section>
  );
}
