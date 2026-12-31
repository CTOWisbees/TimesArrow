'use client';

export default function Broken({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <section className="part">
        <h1>Something went wrong.</h1>
        <p className="lead">The page did not load. Your ticked services are still saved.</p>
        <p className="lead">
          <button type="button" className="btn" onClick={reset}>
            Try again
          </button>
        </p>
      </section>
    </main>
  );
}
