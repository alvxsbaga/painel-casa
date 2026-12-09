const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-18";
const perto = (a, b) => Math.abs(a - b) < 0.01;

test("base do exemplo é 680", () => {
  assert.strictEqual(M.resumo(ex(), H).base, 680);
});
test("no ritmo com 268 gastos", () => {
  const r = M.resumo(ex.gastos(ex(), 268), H);
  assert.strictEqual(r.livre, 412);
  assert.strictEqual(r.diasRestantes, 20);
  assert.ok(perto(r.porDia, 20.6), r.porDia);
  assert.strictEqual(r.ritmo, "ok");
});
test("acima do ritmo com 546 gastos", () => {
  const r = M.resumo(ex.gastos(ex(), 546), H);
  assert.strictEqual(r.livre, 134);
  assert.strictEqual(r.ritmo, "acima");
  assert.ok(r.extraParaRitmo > 0 && r.extraParaRitmo % 10 === 0, r.extraParaRitmo);
});
test("falta quando passa do dinheiro", () => {
  const r = M.resumo(ex.gastos(ex(), 700), H);
  assert.strictEqual(r.ritmo, "falta");
  assert.strictEqual(r.livre, -20);
  assert.strictEqual(r.porDia, 0);
});
test("pagar conta não muda o livre, muda o saldo estimado", () => {
  const a = ex(), b = ex(); b.contas[0].paga = "2026-12-07";
  const ra = M.resumo(a, H), rb = M.resumo(b, H);
  assert.strictEqual(rb.livre, ra.livre);
  assert.strictEqual(ra.saldoEstimado - rb.saldoEstimado, 900);
});
test("guardar só no ciclo do pagamento principal", () => {
  const e = ex({ guardar: 200 });
  assert.strictEqual(M.resumo(e, H).base, 480);
  const d = ex({ guardar: 200, pagamentos: [{ valor: 2400, modo: "util", dia: 5 }, { valor: 1000, modo: "fixo", dia: 20 }] });
  d.ciclo = { inicio: "2026-12-18", saldoInicial: 0, incluiSalario: true, jaPagas: [], medirDe: "2026-12-18" };
  const r = M.resumo(d, "2026-12-20");
  assert.strictEqual(r.ciclo.indice, 1);
  assert.strictEqual(r.base, 1000 - 90 - 100 - 900, "água, internet e aluguel caem no 2º ciclo; sem guardar");
});
test("parcela terminando", () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 25, rec: "parcelada", pAtual: 8, pTotal: 10 },
    { id: "tv", nome: "TV", tipo: "parcela", valor: 150, dia: 25, rec: "parcelada", pAtual: 4, pTotal: 10 });
  const t = M.resumo(e, H).terminando;
  assert.deepStrictEqual(t.map(x => [x.nome, x.mesNome, x.valor]), [["Geladeira", "fevereiro", 210]]);
});
test("peso das contas fixas no salário", () => {
  assert.strictEqual(M.resumo(ex(), H).pctSalario, 80);
});
test("contas do resumo trazem a situação", () => {
  const r = M.resumo(ex(), H);
  assert.deepStrictEqual(r.contas.map(c => c.sit.k), ["atrasada", "atrasada", "amanha", "futura", "futura"]);
  assert.strictEqual(r.atrasadas.length, 2);
});
test("extras e ajustes entram no livre", () => {
  const e = ex(); e.lanc.push({ id: "x", tipo: "extra", valor: 80, data: "2026-12-12" }, { id: "y", tipo: "ajuste", valor: -50, data: "2026-12-13" });
  assert.strictEqual(M.resumo(e, H).livre, 710);
});
