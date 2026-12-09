const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js");
const UTIL5 = { valor: 2400, modo: "util", dia: 5 }, FIXO20 = { valor: 1000, modo: "fixo", dia: 20 };

test("5º dia útil", () => {
  assert.strictEqual(M.dataPagamento(UTIL5, 2026, 12), "2026-12-07");
  assert.strictEqual(M.dataPagamento(UTIL5, 2027, 1), "2027-01-07");
});
test("dia fixo no domingo entra na sexta", () => {
  assert.strictEqual(M.dataPagamento(FIXO20, 2026, 12), "2026-12-18");
});
test("dia 31 em fevereiro vira 28 e cai na sexta", () => {
  assert.strictEqual(M.dataPagamento({ modo: "fixo", dia: 31 }, 2027, 2), "2027-02-26");
});
test("ciclo que vira o ano", () => {
  assert.deepStrictEqual(M.cicloEm([UTIL5], "2026-12-09"), { inicio: "2026-12-07", proximo: "2027-01-07", fim: "2027-01-06", indice: 0 });
});
test("antes do salário do mês, o ciclo é o do mês anterior", () => {
  assert.strictEqual(M.cicloEm([UTIL5], "2026-12-03").inicio, "2026-11-06");
});
test("dois pagamentos no mês", () => {
  const p = [UTIL5, FIXO20];
  const a = M.cicloEm(p, "2026-12-09");
  assert.deepStrictEqual([a.inicio, a.proximo, a.indice], ["2026-12-07", "2026-12-18", 0]);
  const b = M.cicloEm(p, "2026-12-20");
  assert.deepStrictEqual([b.inicio, b.proximo, b.indice], ["2026-12-18", "2027-01-07", 1]);
});
test("no próprio dia do salário o ciclo novo já começou", () => {
  assert.strictEqual(M.cicloEm([UTIL5], "2027-01-07").inicio, "2027-01-07");
});
test("utilidades de data", () => {
  assert.strictEqual(M.diasEntre("2026-12-30", "2027-01-02"), 3);
  assert.strictEqual(M.somaDias("2026-12-31", 1), "2027-01-01");
  assert.strictEqual(M.somaDias("2027-03-01", -1), "2027-02-28");
  assert.strictEqual(M.diaSemana("2026-12-20"), 0);
});
