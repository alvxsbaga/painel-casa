const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), H = "2026-12-18";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
const base = () => ex.gastos(ex(), 268);

test("abre com Mercado selecionado", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  assert.ok(visivel(p, "#folhaLancar"));
  assert.strictEqual(p.q('[data-cat="mercado"]').getAttribute("aria-pressed"), "true");
  assert.strictEqual(p.q('[data-tipo="gasto"]').getAttribute("aria-pressed"), "true");
  assert.ok(p.q("#lOk").disabled, "sem valor não lança");
});
test("prévia, lançar e desfazer", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  await p.digitar("#lValor", "57,90");
  assert.strictEqual(p.txt("#lPrevia"), "Livre passa para R$ 354,10");
  await p.clicar("#lOk");
  assert.ok(!visivel(p, "#folhaLancar"));
  assert.strictEqual(p.txt("#livreValor"), "R$ 354");
  assert.strictEqual(p.txt("#toastTxt"), "Gasto lançado");
  assert.strictEqual(p.txt("#toastAcao"), "Desfazer");
  await p.clicar("#toastAcao");
  assert.strictEqual(p.txt("#livreValor"), "R$ 412");
  assert.strictEqual(p.salvo().lanc.length, 1);
});
test("valor zero não lança", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  await p.digitar("#lValor", "0");
  assert.ok(p.q("#lOk").disabled);
});
test("extra aumenta o livre e guarda a descrição", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  await p.clicar('[data-tipo="extra"]');
  assert.ok(!visivel(p, "#lCats"));
  assert.ok(visivel(p, "#lDesc"));
  await p.digitar("#lValor", "80");
  await p.digitar("#lDesc", "Bico de sábado");
  assert.strictEqual(p.txt("#lPrevia"), "Livre passa para R$ 492");
  await p.clicar("#lOk");
  assert.strictEqual(p.txt("#livreValor"), "R$ 492");
  assert.strictEqual(p.salvo().lanc.find(l => l.tipo === "extra").desc, "Bico de sábado");
});
test("categoria escolhida vai para o lançamento", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  await p.clicar('[data-cat="transporte"]');
  await p.digitar("#lValor", "12");
  await p.clicar("#lOk");
  assert.strictEqual(p.salvo().lanc.slice(-1)[0].cat, "transporte");
});
test("histórico lista do mais novo e apaga", async () => {
  const e = base(); e.lanc.push({ id: "n2", tipo: "extra", valor: 80, desc: "Bico", data: "2026-12-15" });
  const p = await abrir({ hoje: H, estado: e });
  await p.clicar("#verGastos");
  assert.ok(visivel(p, "#pg-historico"));
  const linhas = [...p.d.querySelectorAll("#histLista li")].map(li => li.textContent);
  assert.strictEqual(linhas.length, 2);
  assert.match(linhas[0], /Bico/);
  assert.match(linhas[1], /Mercado/);
  await p.clicar('[data-apagar="n2"]');
  assert.strictEqual(p.d.querySelectorAll("#histLista li").length, 1, "apaga na hora");
  assert.strictEqual(p.txt("#toastAcao"), "Desfazer");
  await p.clicar('[data-ir="inicio"]');
  assert.strictEqual(p.txt("#livreValor"), "R$ 412");
});
test("fechar a folha sem lançar", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#btnMais");
  await p.clicar("#lFechar");
  assert.ok(!visivel(p, "#folhaLancar"));
});
test("editar lançamento pelo histórico", async () => {
  const p = await abrir({ hoje: H, estado: base() });
  await p.clicar("#verGastos");
  await p.clicar('[data-editar="g0"]');
  assert.strictEqual(p.q("#lValor").value, "268");
  await p.digitar("#lValor", "300");
  await p.clicar("#lOk");
  assert.strictEqual(p.salvo().lanc[0].valor, 300);
  await p.clicar('[data-ir="inicio"]');
  assert.strictEqual(p.txt("#livreValor"), "R$ 380");
});
