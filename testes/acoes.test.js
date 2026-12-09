const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-18";

test("novo estado vazio e marcado", () => {
  const e = M.novoEstado();
  assert.strictEqual(e.app, "painel-casa"); assert.strictEqual(e.v, 1);
  assert.strictEqual(e.apresentacao.feita, false); assert.strictEqual(e.apresentacao.tela, 1);
  assert.deepStrictEqual(e.contas, []);
});
test("lançar e apagar gasto", () => {
  const e = ex(), antes = M.resumo(e, H).livre;
  const id = M.lancar(e, { tipo: "gasto", valor: "57,90", cat: "mercado" }, H);
  assert.ok(Math.abs(M.resumo(e, H).livre - (antes - 57.9)) < 0.001);
  assert.strictEqual(e.lanc.find(l => l.id === id).data, H);
  M.apagarLanc(e, id);
  assert.strictEqual(M.resumo(e, H).livre, antes);
});
test("editar lançamento", () => {
  const e = ex(), id = M.lancar(e, { tipo: "gasto", valor: 10, cat: "casa" }, H);
  M.editarLanc(e, id, { valor: "25", cat: "outros" });
  const l = e.lanc.find(x => x.id === id);
  assert.deepStrictEqual([l.valor, l.cat], [25, "outros"]);
});
test("ids diferentes mesmo no mesmo instante", () => {
  const e = ex(), a = M.lancar(e, { tipo: "gasto", valor: 1, cat: "casa" }, H), b = M.lancar(e, { tipo: "gasto", valor: 1, cat: "casa" }, H);
  assert.notStrictEqual(a, b);
});
test("marcar paga e desmarcar", () => {
  const e = ex();
  const sit = () => M.resumo(e, H).contas.find(x => x.conta.id === "luz").sit.k;
  M.marcarPaga(e, "luz", H);
  assert.strictEqual(sit(), "paga");
  assert.deepStrictEqual(e.contas.find(c => c.id === "luz").pagasEm, ["2026-12-12"]);
  M.desmarcar(e, "luz");
  assert.strictEqual(sit(), "atrasada");
});
test("marcar pendente como paga tira das atrasadas sem mudar o livre", () => {
  const e = ex(); e.pendentes = [{ contaId: "agua", nome: "Água", valor: 90, venc: "2026-11-19", paga: null }];
  const antes = M.resumo(e, H);
  M.marcarPaga(e, "agua", H, { pendente: true });
  const depois = M.resumo(e, H);
  assert.ok(!depois.atrasadas.find(x => x.conta.pendente));
  assert.strictEqual(depois.livre, antes.livre);
  assert.strictEqual(antes.saldoEstimado - depois.saldoEstimado, 90);
  assert.strictEqual(e.contas.find(c => c.id === "agua").paga, null, "a água deste ciclo continua a pagar");
});
test("salvar e apagar conta", () => {
  const e = ex(), id = M.salvarConta(e, { nome: "Gás", tipo: "casa", valor: "120", dia: "8", rec: "mensal" });
  const c = e.contas.find(x => x.id === id);
  assert.deepStrictEqual([c.nome, c.valor, c.dia, c.paga], ["Gás", 120, 8, null]);
  M.salvarConta(e, { id, nome: "Gás de cozinha", valor: "130" });
  assert.strictEqual(e.contas.find(x => x.id === id).nome, "Gás de cozinha");
  assert.strictEqual(e.contas.find(x => x.id === id).dia, 8, "edição mantém o resto");
  M.apagarConta(e, id);
  assert.ok(!e.contas.find(x => x.id === id));
});
test("ajustar saldo cria ajuste visível", () => {
  const e = ex(), r = M.resumo(e, H);
  const d = M.ajustarSaldo(e, r.saldoEstimado - 50, H);
  assert.strictEqual(d, -50);
  assert.strictEqual(M.resumo(e, H).livre, r.livre - 50);
  assert.strictEqual(e.lanc.filter(l => l.tipo === "ajuste").length, 1);
  assert.strictEqual(M.ajustarSaldo(e, M.resumo(e, H).saldoEstimado, H), 0);
  assert.strictEqual(e.lanc.filter(l => l.tipo === "ajuste").length, 1, "sem diferença não cria nada");
});
const RASCUNHO = {
  casa: [{ nome: "Aluguel", valor: "900", dia: "5" }, { nome: "Luz", valor: "180", dia: "12" }, { nome: "Água", valor: "90", dia: "19" }, { nome: "Internet", valor: "100", dia: "20" }],
  cartoes: [{ nome: "Nubank", valor: "640", dia: "10", limite: "1.500" }],
  parcelas: [{ nome: "Geladeira", valor: "210", dia: "25", pAtual: "4", pTotal: "10" }],
  pagamentos: [{ valor: "2.400", modo: "util", dia: 5 }], guardar: "", saldo: "310", jaPagas: [0]
};
test("concluir apresentação monta o estado", () => {
  const e = M.novoEstado();
  M.concluirApresentacao(e, RASCUNHO, "2026-12-09");
  assert.strictEqual(e.contas.length, 6);
  assert.deepStrictEqual(e.contas.map(c => c.tipo), ["casa", "casa", "casa", "casa", "cartao", "parcela"]);
  const gel = e.contas[5]; assert.deepStrictEqual([gel.rec, gel.pAtual, gel.pTotal], ["parcelada", 4, 10]);
  assert.strictEqual(e.contas[4].limite, 1500);
  assert.deepStrictEqual(e.pagamentos, [{ valor: 2400, modo: "util", dia: 5 }]);
  assert.strictEqual(e.ciclo.inicio, "2026-12-07");
  assert.strictEqual(e.ciclo.incluiSalario, false);
  assert.strictEqual(e.ciclo.saldoInicial, 310);
  assert.strictEqual(e.ciclo.medirDe, "2026-12-09");
  assert.deepStrictEqual(e.ciclo.jaPagas, [e.contas[0].id]);
  assert.strictEqual(e.contas[0].paga, "2026-12-07");
  assert.strictEqual(e.apresentacao.feita, true);
  const r = M.resumo(e, "2026-12-09");
  assert.strictEqual(r.base, 310 - (640 + 180 + 90 + 100 + 210));
});
test("validar cópia", () => {
  const boa = M.validarCopia(JSON.parse(JSON.stringify(ex())));
  assert.strictEqual(boa.ok, true);
  assert.deepStrictEqual(M.validarCopia({ rev: 3, entradas: [], mov: [], contas: [] }), { ok: false, erro: "Esta cópia é do Painel Financeiro de vendas, não do Painel Casa." });
  assert.deepStrictEqual(M.validarCopia(null), { ok: false, erro: "Esse arquivo não é uma cópia do Painel Casa. Escolha o arquivo que começa com painel-casa-." });
  assert.deepStrictEqual(M.validarCopia("texto"), { ok: false, erro: "Esse arquivo não é uma cópia do Painel Casa. Escolha o arquivo que começa com painel-casa-." });
  assert.deepStrictEqual(M.validarCopia({ app: "painel-casa", v: 99 }), { ok: false, erro: "Esta cópia veio de uma versão mais nova. Atualize o app (feche e abra de novo) e tente outra vez." });
  assert.deepStrictEqual(M.validarCopia({ app: "painel-casa", v: 1 }), { ok: false, erro: "Esse arquivo não é uma cópia do Painel Casa. Escolha o arquivo que começa com painel-casa-." }, "sem contas/ciclo");
});
