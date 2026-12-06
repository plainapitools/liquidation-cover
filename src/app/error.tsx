"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap">
      <section className="card setup">
        <h1 className="serif">Data is not available right now.</h1>
        <p>CoinGecko or the position snapshot did not answer. Nothing is shown rather than made up.</p>
        <button className="seg-btn on" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
