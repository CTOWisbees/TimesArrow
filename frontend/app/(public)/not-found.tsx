import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page">
      <section className="part">
        <h1>That page is not on our desk.</h1>
        <p className="lead">It may have moved, or the address may have a typing mistake.</p>
        <p className="lead">
          <Link className="btn" href="/">
            Go to the home page
          </Link>
        </p>
      </section>
    </main>
  );
}
