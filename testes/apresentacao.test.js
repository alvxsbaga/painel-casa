const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), M = require("../src/motor.js");
const H = "2026-12-09";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
const tela = p => p.q("#apres").getAttribute("data-tela");

async function ateTela4(p){
  await p.clicar("#aComecar");
  assert.strictEqual(tela(p), "2");
  for (const [k, v, d] of [["aluguel", "900", "5"], ["luz", "180", "12"], ["agua", "90", "19"], ["internet", "100", "20"]]){
    await p.clicar(`[data-casa="${k}"]`);
    await p.clicar("#aSeguir"); assert.strictEqual(tela(p), "2", "marcado sem valor não passa"); assert.ok(p.txt("#aErro"));
    await p.digitar(`#casa-${k}-valor`, v); await p.digitar(`#casa-${k}-dia`, d);
  }
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "3");
  await p.digitar("#cartao-0-nome", "Nubank"); await p.digitar("#cartao-0-valor", "640"); await p.digitar("#cartao-0-dia", "10");
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "4");
}

test("sem dados abre a apresentação; com dados abre o Início", async () => {
  const p = await abrir({ hoje: H });
  assert.ok(visivel(p, "#apres")); assert.strictEqual(tela(p), "1"); assert.ok(!visivel(p, "#app"));
  const q = await abrir({ hoje: H, estado: ex() });
  assert.ok(!visivel(q, "#apres")); assert.ok(visivel(q, "#app"));
});
test("caminho completo monta o painel", async () => {
  const p = await abrir({ hoje: H });
  await ateTela4(p);
  await p.clicar("#aPular");
  assert.strictEqual(tela(p), "5");
  await p.clicar("#aSeguir"); assert.strictEqual(tela(p), "5", "salário é obrigatório");
  await p.digitar("#pag-0-valor", "2.400");
  await p.clicar('[data-pag="0"][data-modo="util"]');
  await p.digitar("#pag-0-dia", "5");
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "6");
  await p.clicar("#aPular");
  assert.strictEqual(tela(p), "7");
  await p.digitar("#aSaldo", "310");
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "8");
  const antes = p.txt("#aResumo");
  const chip = [...p.d.querySelectorAll("[data-japaga]")].find(b => /Aluguel · 5\/jan/.test(b.textContent));
  await p.clicar(chip);
  assert.notStrictEqual(p.txt("#aResumo"), antes, "marcar já paga refaz o resumo");
  await p.clicar("#aAbrir");
  assert.ok(visivel(p, "#app")); assert.ok(!visivel(p, "#apres"));
  const e = p.salvo();
  assert.strictEqual(e.contas.length, 5);
  assert.strictEqual(e.pagamentos[0].valor, 2400);
  assert.deepStrictEqual(e.ciclo.jaPagas, [e.contas[0].id + "@2027-01-05"]);
  const r = M.resumo(e, H);
  assert.strictEqual(r.ritmo, "falta");
  assert.strictEqual(p.txt("#livreValor"), M.brl(Math.abs(r.livre)));
  assert.match(p.txt("#livreRotulo"), /Vai faltar/);
});
test("interromper e retomar na mesma tela", async () => {
  const p = await abrir({ hoje: H });
  await ateTela4(p);
  const q = await abrir({ hoje: H, estado: p.salvo() });
  assert.strictEqual(tela(q), "4");
  await q.clicar("#aVoltar"); await q.clicar("#aVoltar");
  assert.strictEqual(tela(q), "2");
  assert.strictEqual(q.q("#casa-aluguel-valor").value, "900");
});
test("pular cartões não cria cartão", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar"); await p.clicar("#aSeguir");
  await p.digitar("#cartao-0-nome", "Rascunho");
  await p.clicar("#aPular");
  await p.clicar("#aPular");
  await p.digitar("#pag-0-valor", "2000"); await p.clicar('[data-pag="0"][data-modo="util"]'); await p.digitar("#pag-0-dia", "5"); await p.clicar("#aSeguir");
  await p.clicar("#aPular");
  await p.digitar("#aSaldo", "0"); await p.clicar("#aSeguir");
  await p.clicar("#aAbrir");
  assert.strictEqual(p.salvo().contas.filter(c => c.tipo === "cartao").length, 0);
});
test("duas datas de salário", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar"); await p.clicar("#aSeguir"); await p.clicar("#aPular"); await p.clicar("#aPular");
  await p.clicar('[data-vezes="2"]');
  await p.digitar("#pag-0-valor", "1400");
  await p.clicar("#aSeguir"); assert.strictEqual(p.txt("#aErro"), "Escolha se o primeiro pagamento cai em dia útil ou em dia fixo.", "o dia não vem escolhido");
  await p.clicar('[data-pag="0"][data-modo="util"]'); await p.digitar("#pag-0-dia", "5");
  await p.clicar("#aSeguir"); assert.strictEqual(p.txt("#aErro"), "Falta o valor do segundo pagamento.");
  await p.digitar("#pag-1-valor", "1000");
  await p.clicar('[data-pag="1"][data-modo="fixo"]');
  await p.digitar("#pag-1-dia", "20");
  await p.clicar("#aSeguir");
  assert.strictEqual(p.salvo().apresentacao.rascunho.pagamentos.length, 2);
  assert.deepStrictEqual(p.salvo().apresentacao.rascunho.pagamentos[1], { valor: "1000", modo: "fixo", dia: "20" });
});
test("outra conta da casa", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar");
  await p.clicar("#aOutraConta");
  await p.digitar("#outra-0-nome", "Escola");
  await p.clicar("#aSeguir"); assert.strictEqual(p.txt("#aErro"), "Falta o valor de Escola.", "linha começada precisa de valor e dia");
  await p.digitar("#outra-0-valor", "300"); await p.digitar("#outra-0-dia", "10");
  await p.clicar("#aSeguir"); assert.strictEqual(tela(p), "3");
});
test("linha em branco é ignorada", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar"); await p.clicar("#aOutraConta");
  await p.clicar("#aSeguir"); assert.strictEqual(tela(p), "3");
});
test("iPhone no Safari mostra como instalar", async () => {
  const p = await abrir({ hoje: H, ua: IPHONE, standalone: false });
  assert.ok(visivel(p, "#aInstalar"));
  assert.ok(!visivel(p, "#aComecar"));
  await p.clicar("#aInstalarSeguir");
  assert.ok(visivel(p, "#aComecar"));
  const q = await abrir({ hoje: H, ua: IPHONE, standalone: true });
  assert.ok(!visivel(q, "#aInstalar"));
  const r = await abrir({ hoje: H });
  assert.ok(!visivel(r, "#aInstalar"));
});
test("barra de progresso avança", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar");
  const w1 = p.q("#aProg").style.width;
  await p.clicar("#aSeguir");
  assert.ok(parseFloat(p.q("#aProg").style.width) > parseFloat(w1));
});
