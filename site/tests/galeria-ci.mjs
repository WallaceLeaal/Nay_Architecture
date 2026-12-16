// Apenas no MySQL descartável do workflow, depois dos testes do painel.
import assert from "node:assert/strict";
import mysql from "mysql2/promise";
import { getConnectionOptions } from "../db/connection.mjs";
import { prepareImage, storeImage } from "../lib/project-files.ts";
import { readFile } from "node:fs/promises";

const options = getConnectionOptions();
assert.equal(process.env.GITHUB_ACTIONS, "true");
assert.equal(options.host, "127.0.0.1");
assert.equal(options.database, "nayara_ci");
const db = await mysql.createConnection(options);
const origin = "http://127.0.0.1:3000";
const ids = [];
try {
  const bytes = await readFile("public/images/fachada.jpg");
  const photo = await prepareImage(new File([bytes], "fachada.jpg"));
  for (let n = 1; n <= 13; n++) {
    const [project] = await db.execute(
      "INSERT INTO projetos (titulo, slug, categoria, descricao, ordem, status) VALUES (?, ?, 'Teste', 'Teste', ?, 'publicado')",
      ["Exemplo " + n, "exemplo-" + n, n],
    );
    const [cover] = await db.execute(
      "INSERT INTO imagens_do_projeto (projeto_id, caminho, texto_alternativo, tipo) VALUES (?, ?, 'Fachada', 'capa')",
      [project.insertId, await storeImage(photo)],
    );
    ids.push(cover.insertId);
  }
} finally {
  await db.end();
}

for (const [page, count] of [[1, 12], [2, 1]]) {
  const response = await fetch(origin + "/portfolio?pagina=" + page);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.equal((html.match(/<img[^>]*tamanho=mini/g) ?? []).length, count);
  assert.equal(html.includes('href="/portfolio/exemplo-13"'), page === 2);
}
for (let batch = 0; batch < 10; batch++) {
  await Promise.all(ids.map(async (id) => {
    const response = await fetch(origin + "/projeto-foto/" + id + "?tamanho=mini", {
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/webp");
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.ok((await response.arrayBuffer()).byteLength > 0);
  }));
}
console.log("Paginação 12 + 1 e 130 leituras de miniaturas verificadas.");
