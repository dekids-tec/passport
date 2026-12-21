import Link from "next/link";

export default function NotFound() {
  return (
    <main className="pagina">
      <h1>No encontramos esta página</h1>
      <p>Quizá el enlace cambió. Regresa al inicio y sigue explorando.</p>
      <Link className="cta" href="/">
        Volver al inicio
      </Link>
    </main>
  );
}
