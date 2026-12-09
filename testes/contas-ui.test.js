const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), H = "2026-12-18";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
async function contas(estado){ const p = await abrir({ hoje: H, estado }); await p.clicar('[data-ir="contas"]'); return p; }

test("listas a pagar e pagas com totais", async () => {
  const e = ex(); e.contas.find(c => c.id === "aluguel").paga = "2026-12-07";
  const p = await contas(e);
  assert.strictEqual(p.txt("#aPagarTotal"), "R$ 1.010");
  assert.strictEqual(p.txt("#pagasTotal"), "R$ 900");
  assert.strictEqual(p.d.querySelectorAll("#aPagarLista [data-conta]").length, 4);
  assert.strictEqual(p.d.querySelectorAll("#pagasLista [data-conta]").length, 1);
});
test("marcar como paga pelo menu não muda o livre", async () => {
  const p = await contas(ex());
  await p.clicar('#aPagarLista [data-conta="luz"]');
  assert.ok(visivel(p, "#folhaAcao"));
  await p.clicar("#mPagar");
  assert.ok(p.q('#pagasLista [data-conta="luz"]'));
  assert.deepStrictEqual(p.salvo().contas.find(c => c.id === "luz").pagasEm, ["2026-12-12"]);
  await p.clicar('[data-ir="inicio"]');
  assert.strictEqual(p.txt("#livreValor"), "R$ 680");
});
test("desmarcar conta paga", async () => {
  const e = ex(); e.contas.find(c => c.id === "luz").paga = "2026-12-07";
  const p = await contas(e);
  await p.clicar('#pagasLista [data-conta="luz"]');
  assert.strictEqual(p.txt("#mPagar"), "Desmarcar pagamento");
  await p.clicar("#mPagar");
  assert.ok(p.q('#aPagarLista [data-conta="luz"]'));
});
test("pendente do ciclo anterior aparece como atrasada", async () => {
  const e = ex(); e.pendentes = [{ contaId: "agua", nome: "Água", valor: 90, venc: "2026-11-19", paga: null }];
  const p = await contas(e);
  const linha = p.q('#aPagarLista [data-conta="agua"][data-pendente]');
  assert.ok(linha);
  assert.match(linha.textContent, /Atrasada há 29 dias/);
  await p.clicar(linha);
  await p.clicar("#mPagar");
  assert.ok(!p.q('#aPagarLista [data-conta="agua"][data-pendente]'));
});
test("nova conta", async () => {
  const p = await contas(ex());
  await p.clicar("#novaConta");
  assert.ok(visivel(p, "#folhaConta"));
  await p.digitar("#cNome", "Gás");
  await p.digitar("#cValor", "120");
  await p.digitar("#cDia", "8");
  await p.clicar("#cSalvar");
  assert.ok(!visivel(p, "#folhaConta"));
  const g = p.salvo().contas.find(c => c.nome === "Gás");
  assert.deepStrictEqual([g.valor, g.dia, g.tipo, g.rec], [120, 8, "casa", "mensal"]);
});
test("campos mudam com o tipo e não há multa nem juros", async () => {
  const p = await contas(ex());
  await p.clicar("#novaConta");
  assert.ok(!visivel(p, "#cPAtual")); assert.ok(!visivel(p, "#cLimite"));
  await p.clicar('[data-ctipo="parcela"]');
  assert.ok(visivel(p, "#cPAtual")); assert.ok(visivel(p, "#cPTotal"));
  await p.clicar('[data-ctipo="cartao"]');
  assert.ok(visivel(p, "#cLimite")); assert.ok(!visivel(p, "#cPAtual"));
  assert.ok(!/multa|juros/i.test(p.d.body.textContent));
});
test("salvar exige nome e valor", async () => {
  const p = await contas(ex());
  await p.clicar("#novaConta");
  assert.ok(p.q("#cSalvar").disabled);
  await p.digitar("#cNome", "Gás");
  assert.ok(p.q("#cSalvar").disabled);
  await p.digitar("#cValor", "120");
  assert.ok(!p.q("#cSalvar").disabled);
});
test("editar e apagar com confirmação", async () => {
  const p = await contas(ex());
  await p.clicar('#aPagarLista [data-conta="internet"]');
  await p.clicar("#mEditar");
  assert.strictEqual(p.q("#cNome").value, "Internet");
  assert.strictEqual(p.q("#cValor").value, "100");
  await p.digitar("#cValor", "110");
  await p.clicar("#cSalvar");
  assert.strictEqual(p.salvo().contas.find(c => c.id === "internet").valor, 110);
  await p.clicar('#aPagarLista [data-conta="internet"]');
  await p.clicar("#mApagar");
  assert.ok(p.salvo().contas.find(c => c.id === "internet"), "primeiro pergunta");
  assert.ok(p.q("#pPular") && p.q("#pApagar"));
  await p.clicar("#pApagar");
  assert.ok(!p.salvo().contas.find(c => c.id === "internet"));
  await p.clicar("#toastAcao");
  assert.ok(p.salvo().contas.find(c => c.id === "internet"), "desfazer traz de volta");
});
