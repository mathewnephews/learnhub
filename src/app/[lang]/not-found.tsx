import Link from "next/link";

export default function NotFound() {
  return (
    <section className="band">
      <div className="wrap centered">
        <h1>404</h1>
        <p>Pagina niet gevonden · Page introuvable · Page not found</p>
        <Link className="btn blue" href="/">LearnHub</Link>
      </div>
    </section>
  );
}
