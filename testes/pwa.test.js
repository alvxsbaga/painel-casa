const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path");
const { abrir, ler, RAIZ } = require("./abrir");
function tamanhoPng(arq){ const b = fs.readFileSync(path.join(RAIZ, arq)); assert.strictEqual(b.toString("ascii", 1, 4), "PNG"); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }

test("manifest válido", () => {
  const m = JSON.parse(ler("manifest.webmanifest"));
  assert.strictEqual(m.name, "Painel Casa");
  assert.strictEqual(m.start_url, "./");
  assert.strictEqual(m.display, "standalone");
  assert.deepStrictEqual(m.icons.map(i => i.sizes), ["180x180", "512x512"]);
});
test("ícones com o tamanho certo", () => {
  assert.deepStrictEqual(tamanhoPng("icone-180.png"), [180, 180]);
  assert.deepStrictEqual(tamanhoPng("icone-512.png"), [512, 512]);
});
test("service worker com a mesma versão do app", () => {
  const html = ler("index.html"), sw = ler("sw.js");
  const v = html.match(/PAINEL_VERSAO = "([0-9a-f]{8})"/)[1];
  assert.ok(sw.includes("const VERSAO = '" + v + "';"));
  for (const f of ["./", "./index.html", "./manifest.webmanifest", "./icone-180.png", "./icone-512.png"]) assert.ok(sw.includes("'" + f + "'"), f);
});
test("registra o SW só em https", async () => {
  let registrou = 0;
  const reg = w => { Object.defineProperty(w.navigator, "serviceWorker", { value: { register(){ registrou++; return Promise.resolve({}); }, addEventListener(){} } }); };
  await abrir({ antes: reg });
  assert.strictEqual(registrou, 1);
  registrou = 0;
  const p = await abrir({ arquivo: "Painel_Casa.html", url: "file:///C:/Painel_Casa.html", antes: reg });
  assert.strictEqual(registrou, 0);
  assert.deepStrictEqual(p.erros, []);
});
test("paleta Rosé e ameixa no arquivo gerado", () => {
  const html = ler();
  for (const t of ["--acc:#C2417A", "--t-cartao:#7A4FA0", "--t-parcela:#E9B3CB", "--bg:#FBF5F7"]) assert.ok(html.includes(t), t);
  assert.match(html, /<meta name="theme-color" content="#FBF5F7" media="\(prefers-color-scheme: light\)">/);
});
