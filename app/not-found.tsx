import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <section className="card center">
        <p className="big-emoji" aria-hidden="true">
          🧐
        </p>
        <h1>없는 페이지예요</h1>
        <Link className="button" href="/">
          처음으로
        </Link>
      </section>
    </main>
  );
}
