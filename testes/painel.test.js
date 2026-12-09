const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-09";

test("herói: em aberto, em 7 dias, já pago", () => {
  const R = M.resumo(ex(), H);
  assert.strictEqual(R.emAberto, 1910);
  assert.strictEqual(R.em7, 820);        // Nubank dia 10 + Luz dia 12
  assert.strictEqual(R.jaPago, 0);
  const e = ex(); M.marcarPaga(e, "nubank", H, { venc: "2026-12-10" });
  const R2 = M.resumo(e, H);
  assert.strictEqual(R2.emAberto, 1270); assert.strictEqual(R2.em7, 180); assert.strictEqual(R2.jaPago, 640);
});
test("herói: atrasada entra em 7 dias", () => {
  const R = M.resumo(ex(), "2026-12-18");
  assert.strictEqual(R.em7, 640 + 180 + 90 + 100); // atrasadas + Água 19 + Internet 20 (até 24/12)
});
test("contas por tipo", () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  e.contas.push({ id: "x", nome: "Gás", valor: 120, dia: 25, rec: "mensal" }); // sem tipo
  assert.deepStrictEqual(M.resumo(e, H).porTipo, { casa: 1390, cartao: 640, parcela: 210 });
});
test("gastos por categoria, maior primeiro, nulo vira Outros", () => {
  const e = ex();
  e.lanc.push({ id: "a", tipo: "gasto", valor: 180, cat: "mercado", data: "2026-12-07" });
  e.lanc.push({ id: "b", tipo: "gasto", valor: 45, cat: "transporte", data: "2026-12-08" });
  e.lanc.push({ id: "c", tipo: "gasto", valor: 60, cat: null, data: "2026-12-08" });
  e.lanc.push({ id: "d", tipo: "gasto", valor: 30, cat: "xyz", data: "2026-12-09" });
  e.lanc.push({ id: "f", tipo: "extra", valor: 500, cat: null, data: "2026-12-09" });
  assert.deepStrictEqual(M.resumo(e, H).porCategoria,
    [{ cat: "mercado", valor: 180 }, { cat: "outros", valor: 90 }, { cat: "transporte", valor: 45 }]);
  assert.deepStrictEqual(M.resumo(ex(), H).porCategoria, []);
});
test("NOMES_CATEGORIA exportado", () => {
  assert.deepStrictEqual(M.NOMES_CATEGORIA, { mercado: "Mercado", transporte: "Transporte", casa: "Casa", outros: "Outros" });
});
