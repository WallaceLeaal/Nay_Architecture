// Executar apenas contra a compilação local em um banco de teste.
import { performance } from "node:perf_hooks";

for (const path of ["/", "/portfolio"]) {
  for (const workers of [5, 20, 50]) {
    const times = [];
    let failures = 0;
    const start = performance.now();
    await Promise.all(Array.from({ length: workers }, async () => {
      for (let i = 0; i < 10; i++) {
        const t = performance.now();
        try {
          const response = await fetch("http://127.0.0.1:3000" + path, {
            redirect: "error", signal: AbortSignal.timeout(5000),
          });
          const html = await response.text();
          if (response.status !== 200 || !html.includes(path === "/" ? "Do terreno nasce" : "<h1>Portfólio</h1>") ||
              html.includes("temporariamente indisponível")) failures++;
        } catch {
          failures++;
        }
        times.push(performance.now() - t);
      }
    }));
    times.sort((a,b) => a - b);
    console.log({ path, workers, requests: times.length, failures,
      p95ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
      totalMs: Math.round(performance.now() - start) });
    if (failures) process.exit(1);
  }
}
