const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-09";
const val = r => r.map(m => m.aPagar);

test("um salário: 6 meses, aluguel dia 5 oscila com o 5º dia útil", () => {
  const P = M.projecao(ex(), H, 6);
  assert.deepStrictEqual(P.map(m => m.mes), ["2026-12","2027-01","2027-02","2027-03","2027-04","2027-05"]);
  assert.deepStrictEqual(P.map(m => m.rotulo), ["dez","jan","fev","mar","abr","mai"]);
  assert.strictEqual(P[1].nome, "janeiro");
  assert.deepStrictEqual(val(P), [1910, 1010, 1910, 2810, 1910, 1910]);
  assert.deepStrictEqual(P.map(m => m.salario), [2400,2400,2400,2400,2400,2400]);
  assert.deepStrictEqual(P.map(m => m.aperta), [false,false,false,true,false,false]);
});
test("mês atual conta só o que falta pagar", () => {
  const e = ex(); M.marcarPaga(e, "nubank", H, { venc: "2026-12-10" });
  assert.strictEqual(M.projecao(e, H, 6)[0].aPagar, 1270);
});
test("parcela termina no meio da janela", () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [2120, 1220, 2120, 2810, 1910, 1910]);
});
test("conta única só uma vez; dia 31 em mês curto", () => {
  const e = ex();
  e.contas.push({ id: "u", nome: "IPVA", tipo: "casa", valor: 300, dia: 25, rec: "unica" });
  e.contas.push({ id: "t", nome: "Condomínio", tipo: "casa", valor: 50, dia: 31, rec: "mensal" });
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [2260, 1060, 1960, 2860, 1960, 1960]);
});
test("mês atual aperta quando o livre está negativo", () => {
  const e = ex.gastos(ex(), 700);
  assert.strictEqual(M.projecao(e, H, 6)[0].aperta, true);
});
test("valores em texto somam igual a números", () => {
  const e = ex(); e.contas.forEach(c => c.valor = String(c.valor).replace(".", ",")); e.pagamentos[0].valor = "2.400,00";
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [1910, 1010, 1910, 2810, 1910, 1910]);
  assert.strictEqual(M.projecao(e, H, 6)[0].salario, 2400);
});
test("dois salários: o mês soma os dois ciclos", () => {
  const pg = [{ valor: 1200, modo: "fixo", dia: 5 }, { valor: 1200, modo: "fixo", dia: 20 }];
  const e = ex({ pagamentos: pg, ciclo: { inicio: "2026-12-04", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, H, 6);
  assert.strictEqual(P.length, 6); assert.strictEqual(P[0].mes, "2026-12");
  assert.strictEqual(P[0].salario, 2400); assert.strictEqual(P[1].salario, 2400);
  assert.strictEqual(P[0].aPagar, 1910); // ciclo 04/12 em aberto (Aluguel 05/12, Nubank, Luz = 1720) + ciclo 18/12 inteiro (Água, Internet = 190)
});
test("dois salários, hoje no segundo ciclo do mês", () => {
  const pg = [{ valor: 1200, modo: "fixo", dia: 5 }, { valor: 1200, modo: "fixo", dia: 20 }];
  const e = ex({ pagamentos: pg, ciclo: { inicio: "2026-12-18", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, "2026-12-20", 6);
  assert.strictEqual(P[0].aPagar, 90 + 100); // só o ciclo 18/12 em diante (Aluguel caiu no ciclo 04/12)
  assert.strictEqual(P[0].salario, 2400);
});
test("sem salário, nada", () => {
  assert.deepStrictEqual(M.projecao(ex({ pagamentos: [] }), H, 6), []);
});
test("salário dia 1 que recua no fim de semana conta no mês do salário", () => {
  const e = ex({ pagamentos: [{ valor: 2400, modo: "fixo", dia: 1 }], ciclo: { inicio: "2026-12-01", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, H, 6); // 1/mai/2027 é sábado: o salário de maio cai em 30/abr
  assert.deepStrictEqual(P.map(m => m.rotulo), ["dez","jan","fev","mar","abr","mai"]);
  assert.deepStrictEqual(P.map(m => m.salario), [2400,2400,2400,2400,2400,2400]);
  assert.ok(P[4].aPagar < 2400, "abril não pode somar o ciclo de maio");
});
test("ciclo que começou no mês anterior por causa do fim de semana é do mês seguinte", () => {
  const e = ex({ pagamentos: [{ valor: 2400, modo: "fixo", dia: 1 }], ciclo: { inicio: "2026-10-30", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, "2026-11-10", 6); // 1/nov/2026 é domingo: salário em 30/out
  assert.strictEqual(P[0].rotulo, "nov"); assert.strictEqual(P[0].salario, 2400);
  assert.strictEqual(P[1].rotulo, "dez");
});
