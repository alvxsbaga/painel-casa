const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), H = "2026-12-09";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };

test("herói mostra em aberto, em 7 dias e já pago", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.txt("#nAberto"), "R$ 1.910");
  assert.strictEqual(p.txt("#n7"), "R$ 820");
  assert.strictEqual(p.txt("#nPago"), "R$ 0");
});
test("a pagar por mês: 6 barras com valores e março apertando", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  const meses = [...p.d.querySelectorAll("#mesesBarras .mes")];
  assert.strictEqual(meses.length, 6);
  assert.deepStrictEqual(meses.map(m => m.querySelector(".mes-v").textContent), ["1,9k","1k","1,9k","2,8k","1,9k","1,9k"]);
  assert.deepStrictEqual(meses.map(m => m.querySelector(".mes-r").textContent), ["dez","jan","fev","mar","abr","mai"]);
  assert.ok(meses[0].classList.contains("agora"));
  assert.ok(meses[3].classList.contains("aperta"));
  assert.match(meses[3].getAttribute("aria-label").replace(/\u00a0/g, " "), /^Março: R\$ 2\.810 a pagar, passa do salário em R\$ 410$/);
  assert.match(meses[1].getAttribute("aria-label").replace(/\u00a0/g, " "), /^Janeiro: R\$ 1\.010 a pagar, cabe no salário$/);
  assert.strictEqual(p.txt("#mesesResumo"), "mar aperta");
  assert.ok(parseFloat(meses[1].querySelector("i").style.height) >= 2);
});
test("valor abaixo de mil sem k", async () => {
  const e = ex(); e.contas = e.contas.filter(c => c.id === "luz");
  const p = await abrir({ hoje: H, estado: e });
  assert.strictEqual(p.q("#mesesBarras .mes .mes-v").textContent, "180");
  assert.strictEqual(p.txt("#mesesResumo"), "todos os meses fecham");
  assert.ok(visivel(p, "#meses"));
});
test("bolinha com a cor do tipo, também na página Contas", async () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  const p = await abrir({ hoje: H, estado: e });
  const ponto = id => p.q(`#fixasLista [data-conta="${id}"] .ponto`).className;
  assert.strictEqual(ponto("luz"), "ponto t-casa");
  assert.strictEqual(ponto("nubank"), "ponto t-cartao");
  assert.strictEqual(ponto("gel"), "ponto t-parcela");
  await p.clicar('[data-ir="contas"]');
  assert.ok(p.q('#pg-contas [data-conta="nubank"] .ponto.t-cartao'));
});
test("pendente de conta apagada usa casa, sem erro", async () => {
  const e = ex(); e.pendentes = [{ contaId: "sumiu", nome: "Gás", valor: 120, venc: "2026-12-01", paga: null }];
  const p = await abrir({ hoje: H, estado: e });
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.q('#fixasLista [data-conta="sumiu"] .ponto').className, "ponto t-casa");
});
test("contas por tipo", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.strictEqual(p.txt("#tiposTotal"), "R$ 1.910");
  assert.deepStrictEqual([...p.d.querySelectorAll("#tiposBarra i")].map(i => i.className), ["t-casa", "t-cartao"]);
  assert.deepStrictEqual([...p.d.querySelectorAll("#tiposLeg li")].map(l => l.textContent.replace(/\u00a0/g, " ").trim()), ["Casa R$ 1.270", "Cartão R$ 640"]);
});
test("gastos do ciclo por categoria e cartões vazios somem", async () => {
  const vazio = await abrir({ hoje: H, estado: ex({ contas: [] }) });
  assert.ok(!visivel(vazio, "#tipos")); assert.ok(!visivel(vazio, "#cats"));
  const e = ex();
  e.lanc.push({ id: "a", tipo: "gasto", valor: 180, cat: "mercado", data: "2026-12-07" });
  e.lanc.push({ id: "b", tipo: "gasto", valor: 45, cat: "transporte", data: "2026-12-08" });
  const p = await abrir({ hoje: H, estado: e });
  assert.strictEqual(p.txt("#catsTotal"), "R$ 225");
  const li = [...p.d.querySelectorAll("#catsLista li")];
  assert.deepStrictEqual(li.map(l => l.querySelector(".nome").textContent), ["Mercado", "Transporte"]);
  assert.strictEqual(li[0].querySelector("i").style.width, "100%");
  assert.strictEqual(li[1].querySelector("i").style.width, "25%");
});
