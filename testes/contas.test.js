const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js");

test("lerValor no jeito brasileiro", () => {
  const casos = { "1.200": 1200, "1.200,50": 1200.5, "57,90": 57.9, "R$ 2.400,00": 2400, "-150": -150, "": 0, "abc": 0, "12.5": 12.5, "1.234.567": 1234567, " 80 ": 80 };
  for (const [t, v] of Object.entries(casos)) assert.strictEqual(M.lerValor(t), v, JSON.stringify(t));
  assert.strictEqual(M.lerValor(null), 0);
  assert.strictEqual(M.lerValor(42), 42);
});
test("brl", () => {
  assert.strictEqual(M.brl(1720), "R$ 1.720");
  assert.strictEqual(M.brl(-40), "−R$ 40");
  assert.strictEqual(M.brl(0.4), "R$ 0");
});
const DEZ = { inicio: "2026-12-07", fim: "2027-01-06" };
test("vencimento no ciclo que atravessa o mês", () => {
  assert.strictEqual(M.vencimentoNoCiclo({ dia: 3 }, DEZ), "2027-01-03");
  assert.strictEqual(M.vencimentoNoCiclo({ dia: 10 }, DEZ), "2026-12-10");
  assert.strictEqual(M.vencimentoNoCiclo({ dia: 20 }, { inicio: "2026-12-07", fim: "2026-12-17" }), null);
  assert.strictEqual(M.vencimentoNoCiclo({ dia: 31 }, { inicio: "2027-02-05", fim: "2027-03-04" }), "2027-02-28");
});
test("contasDoCiclo ignora parcela já terminada", () => {
  const est = { contas: [
    { id: "a", nome: "Aluguel", valor: 900, dia: 5, rec: "mensal" },
    { id: "b", nome: "Geladeira", valor: 210, dia: 25, rec: "parcelada", pAtual: 11, pTotal: 10 },
    { id: "c", nome: "Luz", valor: 180, dia: 12, rec: "mensal" } ] };
  const l = M.contasDoCiclo(est, DEZ);
  assert.deepStrictEqual(l.map(x => [x.conta.id, x.venc, x.valor]), [["c", "2026-12-12", 180], ["a", "2027-01-05", 900]]);
});
test("situação em palavras", () => {
  const h = "2026-12-18", c = { paga: null };
  assert.deepStrictEqual(M.situacao({ paga: "2026-12-07" }, "2026-12-10", DEZ, h), { k: "paga", dias: 0, texto: "Paga" });
  assert.strictEqual(M.situacao(c, "2026-12-18", DEZ, h).texto, "Vence hoje");
  assert.strictEqual(M.situacao(c, "2026-12-19", DEZ, h).texto, "Vence amanhã");
  assert.strictEqual(M.situacao(c, "2026-12-20", DEZ, h).texto, "Vence dia 20");
  assert.deepStrictEqual(M.situacao(c, "2026-12-12", DEZ, h), { k: "atrasada", dias: 6, texto: "Atrasada há 6 dias" });
  assert.strictEqual(M.situacao(c, "2026-12-17", DEZ, h).texto, "Atrasada há 1 dia");
  assert.strictEqual(M.situacao({ paga: "2026-11-06" }, "2026-12-20", DEZ, h).k, "futura", "paga no ciclo anterior não conta");
});
