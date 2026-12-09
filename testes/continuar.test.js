// "Continuar" nunca fica cinza: ao tocar com algo faltando, diz o que falta e leva até o campo.
const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir");
const tela = p => p.q("#apres").getAttribute("data-tela");
const naTela = n => ({ app: "painel-casa", v: 1, apresentacao: { feita: false, tela: n, rascunho: {} }, pagamentos: [], guardar: 0, contas: [], pendentes: [], ciclo: null, lanc: [] });
const erro = p => { const e = p.q("#aErro"); return e && !e.hidden ? e.textContent : null; };

test("Continuar nunca fica desativado", async () => {
  for (const n of [2, 3, 4, 5, 7]){
    const p = await abrir({ estado: naTela(n) });
    if (n === 2) await p.clicar('[data-casa="luz"]');
    if (n === 3) await p.digitar("#cartao-0-nome", "Nubank");
    assert.ok(!p.q("#aSeguir").disabled, "tela " + n);
  }
});
test("conta da casa sem valor: diz o que falta e marca o campo", async () => {
  const p = await abrir({ estado: naTela(2) });
  await p.clicar('[data-casa="luz"]');
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "2");
  assert.strictEqual(erro(p), "Falta o valor de Luz.");
  assert.strictEqual(p.q("#casa-luz-valor").getAttribute("aria-invalid"), "true");
  assert.strictEqual(p.d.activeElement, p.q("#casa-luz-valor"));
  await p.digitar("#casa-luz-valor", "120");
  assert.strictEqual(erro(p), "Falta o dia em que Luz vence (de 1 a 31).");
  assert.strictEqual(p.q("#casa-luz-valor").getAttribute("aria-invalid"), null);
  await p.digitar("#casa-luz-dia", "12");
  assert.strictEqual(erro(p), null, "aviso some quando fica certo");
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "3");
});
test("cartão: fatura zero pode; fatura em branco explica", async () => {
  const p = await abrir({ estado: naTela(3) });
  await p.digitar("#cartao-0-nome", "Nubank");
  await p.clicar("#aSeguir");
  assert.strictEqual(erro(p), "Falta a fatura do Nubank. Se não tem fatura este mês, ponha 0.");
  await p.digitar("#cartao-0-valor", "0"); await p.digitar("#cartao-0-dia", "10");
  await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "4");
});
test("cartão só com limite pede o nome", async () => {
  const p = await abrir({ estado: naTela(3) });
  await p.digitar("#cartao-0-limite", "1500");
  await p.clicar("#aSeguir");
  assert.strictEqual(erro(p), "Falta o nome do cartão.");
});
test("parcela sem total, salário e saldo em branco explicam", async () => {
  const a = await abrir({ estado: naTela(4) });
  await a.digitar("#parcela-0-nome", "Geladeira"); await a.digitar("#parcela-0-valor", "200"); await a.digitar("#parcela-0-dia", "10");
  await a.clicar("#aSeguir");
  assert.strictEqual(erro(a), "Falta de quantas parcelas é Geladeira.");
  const b = await abrir({ estado: naTela(5) });
  await b.clicar("#aSeguir");
  assert.strictEqual(erro(b), "Falta o valor do salário.");
  const c = await abrir({ estado: naTela(7) });
  await c.clicar("#aSeguir");
  assert.strictEqual(erro(c), "Digite o saldo de hoje. Pode ser 0.");
  assert.strictEqual(tela(c), "7");
});
