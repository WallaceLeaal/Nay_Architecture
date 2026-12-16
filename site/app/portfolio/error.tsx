"use client";

export default function PortfolioError({ reset }: { reset: () => void }) {
  return (
    <section role="alert">
      <h1>O portfólio está temporariamente indisponível</h1>
      <p>Você pode tentar novamente ou falar com a Nayara pelo Instagram.</p>
      <button type="button" onClick={reset}>Tentar novamente</button>{" "}
      <a href="https://www.instagram.com/arquitetanayaraleal/">Conversar pelo Instagram</a>
    </section>
  );
}
