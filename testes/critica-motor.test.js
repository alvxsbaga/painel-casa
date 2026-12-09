// Regras novas do motor pedidas na crítica de design (dez/2026).
const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo");
const H = "2026-12-09", DEZ = { inicio: "2026-12-07", proximo: "2027-01-08", fim: "2027-01-07" };

test("vencimento em outro mês diz o mês", () => {
  assert.strictEqual(M.situacao({}, "2026-12-20", DEZ, H).texto, "Vence dia 20");
  assert.strictEqual(M.situacao({}, "2027-01-05", DEZ, H).texto, "Vence 5/jan");
});
test("brl com centavos só quando há centavos", () => {
  assert.strictEqual(M.brl(57.9, true), "R$ 57,90");
  assert.strictEqual(M.brl(180, true), "R$ 180");
  assert.strictEqual(M.brl(1234.5, true), "R$ 1.234,50");
  assert.strictEqual(M.brl(-3.5, true), "−R$ 3,50");
  assert.strictEqual(M.brl(57.9), "R$ 58", "sem a opção continua arredondando");
});
test("resumo diz quanto foi guardado; a virada também", () => {
  const e = ex({ guardar: 300 });
  assert.strictEqual(M.resumo(e, H).guardar, 300);
  const v = M.virar(e, "2027-01-08");
  assert.strictEqual(v.resumos[0].guardado, 300);
});
test("pular uma vez: a conta some só deste ciclo e volta no próximo", () => {
  const e = ex(), antes = M.resumo(e, H).livre;
  M.pularVez(e, "luz", "2026-12-12");
  const R = M.resumo(e, H);
  assert.ok(!R.contas.some(x => x.conta.id === "luz"), "não aparece neste ciclo");
  assert.strictEqual(R.livre, antes + 180, "não desconta do livre");
  assert.ok(e.contas.find(c => c.id === "luz"), "a conta continua cadastrada");
  const v = M.virar(e, "2027-01-08");
  const R2 = M.resumo(v.estado, "2027-01-08");
  assert.ok(R2.contas.some(x => x.conta.id === "luz"), "volta no ciclo seguinte");
  assert.ok(!v.estado.pendentes.some(p => p.contaId === "luz"), "pulada não vira pendente");
});
test("mensagens de cópia dizem o que fazer", () => {
  assert.match(M.validarCopia(null).erro, /não é uma cópia do Painel Casa/);
  assert.match(M.validarCopia(null).erro, /painel-casa-/);
  assert.match(M.validarCopia({ app: "painel-casa", v: 99 }).erro, /Atualize o app/);
});
