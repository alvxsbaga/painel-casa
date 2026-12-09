// Testes das correções da revisão final.
const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), { abrir } = require("./abrir");
const H = "2026-12-18";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };

function marco(){ // ciclo 5/mar a 6/abr de 2027: o dia 6 aparece duas vezes
  const e = ex(); e.contas = [{ id: "alug", nome: "Aluguel", tipo: "casa", valor: 900, dia: 6, rec: "mensal", paga: null }];
  e.ciclo = { inicio: "2027-03-05", saldoInicial: 0, incluiSalario: true, jaPagas: [], medirDe: "2027-03-05" }; return e;
}
test("C1: conta que vence duas vezes no ciclo conta as duas", () => {
  const e = marco(), ciclo = M.cicloEm(e.pagamentos, "2027-03-10");
  assert.deepStrictEqual([ciclo.inicio, ciclo.fim], ["2027-03-05", "2027-04-06"]);
  assert.deepStrictEqual(M.contasDoCiclo(e, ciclo).map(x => x.venc), ["2027-03-06", "2027-04-06"]);
  assert.strictEqual(M.resumo(e, "2027-03-10").base, 2400 - 1800);
});
test("C1: pagar a primeira deixa a segunda a pagar", () => {
  const e = marco();
  M.marcarPaga(e, "alug", "2027-03-10");
  const r = M.resumo(e, "2027-03-10");
  assert.deepStrictEqual(r.contas.map(x => x.sit.k), ["paga", "futura"]);
  M.marcarPaga(e, "alug", "2027-03-10", { venc: "2027-04-06" });
  assert.deepStrictEqual(M.resumo(e, "2027-03-10").contas.map(x => x.sit.k), ["paga", "paga"]);
  M.desmarcar(e, "alug", { venc: "2027-03-06" });
  assert.deepStrictEqual(M.resumo(e, "2027-03-10").contas.map(x => x.sit.k), ["atrasada", "paga"]);
});
test("C1: parcela com duas ocorrências avança duas", () => {
  const e = marco(); e.contas[0] = { id: "p", nome: "TV", tipo: "parcela", valor: 100, dia: 6, rec: "parcelada", pAtual: 3, pTotal: 10, pagasEm: ["2027-03-06", "2027-04-06"] };
  assert.strictEqual(M.virar(e, "2027-04-07").estado.contas[0].pAtual, 5);
});
test("C2: trocar o dia do salário no meio do ciclo não muda o dinheiro", () => {
  const e = ex.gastos(ex(), 268); M.marcarPaga(e, "luz", H);
  const antes = M.resumo(e, H);
  M.trocarPagamentos(e, [{ valor: 2400, modo: "fixo", dia: 10 }], H);
  const r = M.resumo(e, H);
  assert.strictEqual(r.ciclo.inicio, "2026-12-10");
  assert.strictEqual(r.saldoEstimado, antes.saldoEstimado);
  assert.strictEqual(r.livre, antes.livre);
  assert.strictEqual(r.contas.find(x => x.conta.id === "luz").sit.k, "paga");
  const v = M.virar(e, "2027-01-08");
  assert.strictEqual(v.estado.ciclo.saldoInicial, r.saldoEstimado - r.contas.filter(x => x.sit.k !== "paga").reduce((s, x) => s + x.valor, 0) + r.contas.filter(x => x.sit.k !== "paga").reduce((s, x) => s + x.valor, 0), "sem salário fantasma");
  assert.strictEqual(M.resumo(v.estado, "2027-01-08").base, r.saldoEstimado + 2400 - M.contasDoCiclo(v.estado, M.resumo(v.estado, "2027-01-08").ciclo).reduce((s, x) => s + x.valor, 0) - v.estado.pendentes.reduce((s, p) => s + p.valor, 0));
});
test("C2: trocar para o dia 1 deixa a conta paga continuar paga", () => {
  const e = ex(); M.marcarPaga(e, "luz", H);
  M.trocarPagamentos(e, [{ valor: 2400, modo: "fixo", dia: 1 }], H);
  const r = M.resumo(e, H);
  assert.strictEqual(r.contas.find(x => x.conta.id === "luz").sit.k, "paga");
  M.marcarPaga(e, "agua", H);
  assert.strictEqual(M.resumo(e, H).contas.find(x => x.conta.id === "agua").sit.k, "paga");
});
test("I4: apagar conta já paga não aumenta o livre nem o saldo", () => {
  const e = ex(); M.marcarPaga(e, "internet", H); const a = M.resumo(e, H);
  M.apagarConta(e, "internet"); const b = M.resumo(e, H);
  assert.strictEqual(b.livre, a.livre); assert.strictEqual(b.saldoEstimado, a.saldoEstimado);
});
test("I4: apagar conta com pendência paga não aumenta o livre", () => {
  const e = ex(); e.pendentes = [{ contaId: "agua", nome: "Água", valor: 90, venc: "2026-11-19", paga: "2026-12-07" }];
  const a = M.resumo(e, H); M.apagarConta(e, "agua"); const b = M.resumo(e, H);
  assert.strictEqual(b.saldoEstimado, a.saldoEstimado);
});
test("valores: menos tipográfico e texto sem número", () => {
  assert.strictEqual(M.lerValor("−150"), -150);
  assert.strictEqual(M.temNumero("abc"), false);
  assert.strictEqual(M.temNumero("R$ 0,50"), true);
});
test("cópia marcada como feita precisa de salário e ciclo", () => {
  const ruim = Object.assign(ex(), { pagamentos: [] });
  assert.strictEqual(M.validarCopia(ruim).ok, false);
  const sem = ex(); sem.ciclo = null;
  assert.strictEqual(M.validarCopia(sem).ok, false);
});
test("I3: chips da apresentação mostram a data", async () => {
  const e = { app: "painel-casa", v: 1, apresentacao: { feita: false, tela: 8, rascunho: { casa: { luz: { on: true, valor: "180", dia: "3" } }, pagamentos: [{ valor: "2400", modo: "util", dia: "5" }], vezes: 1, saldo: "500", jaPagas: [] } }, pagamentos: [], guardar: 0, contas: [], pendentes: [], ciclo: null, lanc: [], ultimaCopia: null };
  const p = await abrir({ hoje: "2026-12-09", estado: e });
  assert.match(p.txt('[data-japaga="0"]'), /Luz · 3\/jan/);
});
test("I5: fatura digitada sobrevive à volta para o app", async () => {
  const e = ex(); e.contas.forEach(c => c.paga = "2026-12-07");
  const p = await abrir({ hoje: "2027-01-07", estado: e });
  await p.digitar('[data-fatura="nubank"]', "720");
  p.d.dispatchEvent(new p.w.Event("visibilitychange"));
  await new Promise(r => setTimeout(r, 20));
  assert.strictEqual(p.q('[data-fatura="nubank"]').value, "720");
});
test("editar lançamento não deixa trocar gasto por extra", async () => {
  const p = await abrir({ hoje: H, estado: ex.gastos(ex(), 268) });
  await p.clicar("#verGastos"); await p.clicar('[data-editar="g0"]');
  assert.ok(!visivel(p, "#lTipo"));
});
test("ajustar com texto sem número não cria ajuste", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar("#btnAjustes"); await p.clicar("#saldoMudar"); await p.digitar("#saldoReal", "abc"); await p.clicar("#saldoAjustar");
  assert.strictEqual(p.salvo().lanc.length, 0);
  assert.strictEqual(p.txt("#saldoRealErro"), "Digite o saldo em números. Pode ser 0.");
  assert.strictEqual(p.q("#saldoReal").getAttribute("aria-invalid"), "true");
});
test("dados recusados ficam guardados, não são apagados", async () => {
  const bruto = JSON.stringify({ app: "painel-casa", v: 2, contas: [] });
  const p = await abrir({ hoje: H, antes(w){ w.localStorage.setItem("painelCasa", bruto); } });
  assert.strictEqual(p.w.localStorage.getItem("painelCasa-recusado"), bruto);
});
test("service worker só guarda resposta boa e não espera a rede para sempre", () => {
  const sw = require("fs").readFileSync(require("path").join(__dirname, "..", "sw.js"), "utf8");
  assert.match(sw, /r\.ok/); assert.match(sw, /setTimeout/);
});
