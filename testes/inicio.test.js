const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), H = "2026-12-18";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };

test("Início no ritmo", async () => {
  const p = await abrir({ hoje: H, estado: ex.gastos(ex(), 268) });
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.txt("#livreValor"), "R$ 412");
  assert.match(p.txt("#livreRotulo"), /Livre para gastar até 7\/jan/);
  assert.match(p.txt("#porDia"), /R\$ 21 por dia/);
  assert.match(p.txt("#porDia"), /20 dias/);
  assert.strictEqual(p.txt("#ritmo"), "Tudo certo");
  assert.match(p.txt("#gastouDe"), /R\$ 268 de R\$ 680/);
  assert.ok(!visivel(p, "#dica"));
});
test("Início acima do ritmo", async () => {
  const p = await abrir({ hoje: H, estado: ex.gastos(ex(), 546) });
  assert.strictEqual(p.txt("#ritmo"), "Gastando rápido");
  assert.match(p.txt("#dica"), /gastando mais rápido que o normal/);
  assert.match(p.txt("#porDia"), /R\$ 7 por dia/, "o valor por dia aparece uma vez só, no herói");
  assert.doesNotMatch(p.txt("#dica"), /por dia/);
});
test("Faltando dinheiro", async () => {
  const p = await abrir({ hoje: H, estado: ex.gastos(ex(), 700) });
  assert.match(p.txt("#livreRotulo"), /Vai faltar até 7\/jan/);
  assert.strictEqual(p.txt("#livreValor"), "R$ 20");
  assert.ok(p.q("#livre").classList.contains("falta"));
});
test("faixa de conta atrasada", async () => {
  const e = ex(); e.contas.find(c => c.id === "nubank").paga = "2026-12-07";
  const p = await abrir({ hoje: H, estado: e });
  assert.match(p.txt("#faixaAtraso"), /Luz atrasada há 6 dias/);
  const e3 = ex(); e3.pendentes = [{ contaId: "agua", nome: "Água", valor: 90, venc: "2026-11-19", paga: null }];
  const p3 = await abrir({ hoje: H, estado: e3 });
  assert.match(p3.txt("#faixaAtraso"), /3 contas atrasadas/);
});
test("sem atraso, sem faixa", async () => {
  const e = ex(); e.contas.forEach(c => c.paga = "2026-12-07");
  const p = await abrir({ hoje: H, estado: e });
  assert.ok(!visivel(p, "#faixaAtraso"));
});
test("contas fixas e peso no salário", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.match(p.txt("#fixasPct"), /80% do salário/);
  assert.strictEqual(p.txt("#fixasTotal"), "R$ 1.910");
  assert.strictEqual(p.d.querySelectorAll("#fixasLista li").length, 5);
});
test("parcela terminando aparece", async () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 25, rec: "parcelada", pAtual: 8, pTotal: 10 });
  const p = await abrir({ hoje: H, estado: e });
  assert.match(p.txt("#terminando"), /Geladeira termina em fevereiro/);
});
test("navegação", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar('[data-ir="contas"]');
  assert.deepStrictEqual([...p.d.querySelectorAll(".pagina:not([hidden])")].map(e => e.id), ["pg-contas"]);
  await p.clicar('[data-ir="inicio"]');
  assert.deepStrictEqual([...p.d.querySelectorAll(".pagina:not([hidden])")].map(e => e.id), ["pg-inicio"]);
  await p.clicar("#btnAjustes");
  assert.deepStrictEqual([...p.d.querySelectorAll(".pagina:not([hidden])")].map(e => e.id), ["pg-ajustes"]);
});
test("nada de NaN ou undefined", async () => {
  const p = await abrir({ hoje: H, estado: ex.gastos(ex(), 300) });
  const corpo = p.d.body.cloneNode(true); corpo.querySelectorAll("script").forEach(s => s.remove());
  assert.ok(!/NaN|undefined/.test(corpo.textContent));
});
test("lembrete de cópia depois de 35 dias", async () => {
  const p = await abrir({ hoje: H, estado: ex({ ultimaCopia: "2026-11-10" }) });
  assert.ok(visivel(p, "#lembreteCopia"));
  const q = await abrir({ hoje: H, estado: ex({ ultimaCopia: "2026-12-01" }) });
  assert.ok(!visivel(q, "#lembreteCopia"));
});
test("aviso quando não consegue salvar", async () => {
  const p = await abrir({ hoje: H, estado: ex(), antes(w){ w.Storage.prototype.setItem = () => { throw new Error("cheio"); }; } });
  assert.ok(visivel(p, "#avisoSalvar"));
});
