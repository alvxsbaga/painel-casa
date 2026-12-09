const test = require("node:test"), assert = require("node:assert");
const { abrir, ler } = require("./abrir");
const proibidos = require("./proibidos");

test("abre sem erros", async () => {
  const p = await abrir();
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.d.title, "Painel Casa");
});
test("sem dados do dono", () => {
  const lista = proibidos();
  assert.ok(lista.length >= 5, "lista de proibidos carregou: " + lista.length);
  for (const arq of ["index.html", "Painel_Casa.html"]) {
    const html = ler(arq);
    for (const p of lista) assert.ok(!html.includes(p), arq + " contém " + p);
  }
});
test("arquivos gerados iguais", () => {
  assert.strictEqual(ler("index.html"), ler("Painel_Casa.html"));
});
