const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo");
function tudoPago(e){ e.contas.forEach(c => c.paga = "2026-12-07"); return e; }
const somaContas = (e, ciclo) => M.contasDoCiclo(e, ciclo).reduce((s, x) => s + x.valor, 0);

test("precisa virar só depois do fim do ciclo", () => {
  assert.strictEqual(M.precisaVirar(ex(), "2027-01-06"), false);
  assert.strictEqual(M.precisaVirar(ex(), "2027-01-07"), true);
});
test("virada leva a sobra para o ciclo novo", () => {
  const e = ex.gastos(tudoPago(ex()), 642, "2026-12-20");
  e.lanc.push({ id: "t", tipo: "gasto", valor: 0, cat: "transporte", data: "2026-12-21" });
  const v = M.virar(e, "2027-01-07");
  assert.strictEqual(v.resumos.length, 1);
  assert.strictEqual(v.resumos[0].sobra, 38);
  assert.strictEqual(v.resumos[0].porCategoria.mercado, 642);
  assert.strictEqual(v.estado.ciclo.inicio, "2027-01-07");
  assert.strictEqual(v.estado.ciclo.saldoInicial, 38);
  const r = M.resumo(v.estado, "2027-01-07");
  assert.strictEqual(r.base, 38 + 2400 - somaContas(v.estado, r.ciclo));
  assert.strictEqual(e.ciclo.inicio, "2026-12-07", "não altera o estado de entrada");
});
test("parcelas avançam e somem ao terminar", () => {
  const e = tudoPago(ex());
  e.contas.push({ id: "p9", nome: "TV", tipo: "parcela", valor: 100, dia: 25, rec: "parcelada", pAtual: 9, pTotal: 10 },
                { id: "p10", nome: "Sofá", tipo: "parcela", valor: 100, dia: 25, rec: "parcelada", pAtual: 10, pTotal: 10 },
                { id: "u", nome: "Conserto", tipo: "casa", valor: 50, dia: 22, rec: "unica" });
  const n = M.virar(e, "2027-01-07").estado;
  assert.strictEqual(n.contas.find(c => c.id === "p9").pAtual, 10);
  assert.ok(!n.contas.find(c => c.id === "p10"), "sofá terminou");
  assert.ok(!n.contas.find(c => c.id === "u"), "conta única some");
});
test("conta não paga vira pendente e não desconta o livre de novo", () => {
  const a = tudoPago(ex()), b = tudoPago(ex());
  b.contas.find(c => c.id === "agua").paga = null;
  const na = M.virar(a, "2027-01-07").estado, nb = M.virar(b, "2027-01-07").estado;
  assert.deepStrictEqual(nb.pendentes.map(p => [p.contaId, p.venc, p.valor]), [["agua", "2026-12-19", 90]]);
  const ra = M.resumo(na, "2027-01-08"), rb = M.resumo(nb, "2027-01-08");
  assert.strictEqual(rb.livre, ra.livre);
  const at = rb.atrasadas.find(x => x.conta.id === "agua");
  assert.strictEqual(at.sit.texto, "Atrasada há 20 dias");
});
test("dois ciclos sem abrir", () => {
  const e = ex.gastos(tudoPago(ex()), 642, "2026-12-20");
  const v = M.virar(e, "2027-02-10");
  assert.strictEqual(v.resumos.length, 2);
  assert.deepStrictEqual(v.resumos.map(r => r.inicio), ["2026-12-07", "2027-01-07"]);
  assert.strictEqual(v.estado.ciclo.inicio, "2027-02-05");
  const jan = v.resumos[1].sobra;
  const r = M.resumo(v.estado, "2027-02-10");
  const pend = v.estado.pendentes.reduce((s, p) => s + p.valor, 0);
  assert.strictEqual(r.livre, jan + 2400 - somaContas(v.estado, r.ciclo), "livre de fevereiro parte da sobra de janeiro");
  assert.strictEqual(jan, 38 + 2400 - somaContas(e, M.cicloEm(e.pagamentos, "2027-01-07")));
  assert.ok(pend > 0, "contas de janeiro não marcadas viram pendentes");
});
test("fatura nova do cartão", () => {
  const v = M.virar(tudoPago(ex()), "2027-01-07", { nubank: 720 });
  assert.strictEqual(v.estado.contas.find(c => c.id === "nubank").valor, 720);
});
test("cartões que vencem no ciclo novo", () => {
  assert.deepStrictEqual(M.cartoesParaFatura(ex(), "2027-01-07").map(c => c.id), ["nubank"]);
});
test("lançamentos de mais de 400 dias são apagados", () => {
  const e = tudoPago(ex()); e.lanc.push({ id: "velho", tipo: "gasto", valor: 1, cat: "outros", data: "2025-11-01" });
  assert.ok(!M.virar(e, "2027-01-07").estado.lanc.find(l => l.id === "velho"));
});
