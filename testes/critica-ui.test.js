// Telas mudadas pela crítica de design (dez/2026).
const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo");
const H = "2026-12-09";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
const tela = p => p.q("#apres").getAttribute("data-tela");

test("herói explica o que o livre já desconta", async () => {
  const p = await abrir({ hoje: H, estado: ex({ guardar: 300 }) });
  assert.strictEqual(p.txt("#desconta"), "Já descontadas as contas que vencem até lá e os R$ 300 que você guarda.");
  assert.ok(!visivel(p, "#subtitulo"), "Início não repete a data do salário no topo");
  assert.strictEqual(p.txt("#barraHoje"), "hoje");
  assert.ok(p.q("#barraMarca").contains(p.q("#barraHoje")), "o rótulo hoje fica junto da marca");
});
test("páginas de dentro têm Voltar; Ajustes esconde a engrenagem", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.ok(!visivel(p, "#btnVoltar"));
  await p.clicar('[data-ir="contas"]'); await p.clicar("#btnAjustes");
  assert.ok(visivel(p, "#btnVoltar")); assert.ok(!visivel(p, "#btnAjustes"));
  await p.clicar("#btnVoltar");
  assert.ok(visivel(p, "#pg-contas"), "volta para onde estava");
});
test("botão de lançar tem nome escrito", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.strictEqual(p.txt("#btnMais"), "Lançar");
});
test("cada conta diz o tipo por escrito e o mês quando é outro", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.match(p.txt('#fixasLista [data-conta="luz"]'), /Conta da casa/);
  assert.match(p.txt('#fixasLista [data-conta="nubank"]'), /Cartão/);
  assert.match(p.txt('#fixasLista [data-conta="aluguel"]'), /Vence 5\/jan/);
});
test("dica de primeiro uso aparece depois da apresentação e some no Entendi", async () => {
  const velho = await abrir({ hoje: H, estado: ex() });
  assert.ok(!visivel(velho, "#dicaUso"), "quem já usava não vê a dica");
  const p = await abrir({ hoje: H, estado: ex({ dicaVista: false }) });
  assert.ok(visivel(p, "#dicaUso"));
  await p.clicar("#dicaOk");
  assert.ok(!visivel(p, "#dicaUso"));
  assert.strictEqual(p.salvo().dicaVista, true);
});
test("dica no Safari do iPhone pede uma cópia", async () => {
  const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const p = await abrir({ hoje: H, estado: ex({ dicaVista: false }), ua, standalone: false });
  assert.ok(visivel(p, "#dicaSafari")); assert.ok(visivel(p, "#dicaCopia"));
});

test("lançar gasto de ontem", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar("#btnMais");
  await p.clicar('[data-quando="ontem"]');
  await p.digitar("#lValor", "30");
  await p.clicar("#lOk");
  assert.strictEqual(p.salvo().lanc.slice(-1)[0].data, "2026-12-08");
});
test("dia no futuro não lança; dia do ciclo passado avisa", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar("#btnMais");
  await p.digitar("#lValor", "30");
  await p.clicar('[data-quando="outro"]');
  assert.ok(visivel(p, "#lDataW"));
  await p.digitar("#lData", "2026-12-20");
  assert.ok(p.q("#lOk").disabled); assert.strictEqual(p.txt("#lPrevia"), "Escolha um dia até hoje.");
  await p.digitar("#lData", "2026-12-01");
  assert.ok(!p.q("#lOk").disabled); assert.match(p.txt("#lPrevia"), /ciclo passado/);
});
test("conta que não veio sai só deste ciclo, com desfazer", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar('#fixasLista [data-conta="luz"]');
  await p.clicar("#mApagar");
  await p.clicar("#pPular");
  assert.ok(!p.q('#fixasLista [data-conta="luz"]'));
  assert.ok(p.salvo().contas.find(c => c.id === "luz"), "continua cadastrada");
  await p.clicar("#toastAcao");
  assert.ok(p.q('#fixasLista [data-conta="luz"]'));
});
test("salário com dia errado avisa no próprio campo", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar("#btnAjustes"); await p.clicar("#salarioEditar");
  await p.digitar("#sal-0-dia", "40");
  await p.clicar("#salSalvar");
  assert.strictEqual(p.txt("#salErro"), "Falta o dia (de 1 a 31).");
  assert.strictEqual(p.q("#sal-0-dia").getAttribute("aria-invalid"), "true");
  assert.strictEqual(p.d.activeElement, p.q("#sal-0-dia"));
});
test("restaurar pede confirmação e dá para desfazer", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  await p.clicar("#btnAjustes");
  const outra = ex(); outra.contas = outra.contas.slice(0, 1);
  const inp = p.q("#restaurarArq"), f = new p.w.File([JSON.stringify(outra)], "c.json", { type: "application/json" });
  Object.defineProperty(inp, "files", { value: [f], configurable: true });
  inp.dispatchEvent(new p.w.Event("change", { bubbles: true }));
  await new Promise(r => setTimeout(r, 60));
  await p.clicar("#pRestaurar");
  assert.strictEqual(p.salvo().contas.length, 1);
  await p.clicar("#toastAcao");
  assert.strictEqual(p.salvo().contas.length, 5);
});

/* ---- virada ---- */
function dezembro(extra){ const e = ex(extra); e.contas.forEach(c => { if (c.id !== "luz") c.paga = "2026-12-07"; }); return e; }
test("virada: salário atrasado pode esperar até amanhã", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro() });
  assert.ok(visivel(p, "#virada"));
  await p.clicar("#vAdiar");
  assert.ok(visivel(p, "#app")); assert.ok(!visivel(p, "#virada"));
  assert.strictEqual(p.salvo().viradaAdiada, "2027-01-07");
  const amanha = await abrir({ hoje: "2027-01-08", estado: p.salvo() });
  assert.ok(visivel(amanha, "#virada"), "no dia seguinte pergunta de novo");
});
test("virada mostra o que guardou e o que passa para o ciclo", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro({ guardar: 300 }) });
  assert.match(p.txt("#vGuardado"), /Você guardou neste ciclo\s*R\$ 300/);
  assert.match(p.txt("#vPassam"), /Luz/);
});
test("virada: fatura em branco não passa; zero passa", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro() });
  await p.clicar("#vComecar");
  assert.ok(visivel(p, "#virada"));
  assert.strictEqual(p.txt("#vErroFatura"), "Falta a fatura do Nubank. Se não veio, ponha 0.");
  await p.digitar('[data-fatura="nubank"]', "0");
  await p.clicar("#vComecar");
  assert.ok(visivel(p, "#app"));
  assert.strictEqual(p.salvo().contas.find(c => c.id === "nubank").valor, 0);
});

/* ---- apresentação ---- */
async function ateResumo(p, saldo){
  await p.clicar("#aComecar");
  await p.clicar('[data-casa="aluguel"]');
  assert.notStrictEqual(p.d.activeElement, p.q("#casa-aluguel-valor"), "marcar não abre o teclado");
  assert.strictEqual(p.d.activeElement, p.q('[data-casa="aluguel"]'), "o foco fica no item marcado");
  await p.digitar("#casa-aluguel-valor", "900"); await p.digitar("#casa-aluguel-dia", "15");
  await p.clicar("#aSeguir"); await p.clicar("#aPular"); await p.clicar("#aPular");
  await p.digitar("#pag-0-valor", "2000"); await p.clicar('[data-pag="0"][data-modo="util"]'); await p.digitar("#pag-0-dia", "5");
  await p.clicar("#aSeguir"); await p.clicar("#aPular");
  await p.digitar("#aSaldo", saldo); await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "8");
}
test("erro aparece embaixo do campo também", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar"); await p.clicar('[data-casa="luz"]'); await p.clicar("#aSeguir");
  assert.strictEqual(p.txt("#aErroCampo"), "Falta o valor de Luz.");
  assert.strictEqual(p.q("#casa-luz-valor").getAttribute("aria-describedby"), "aErroCampo");
});
test("resumo final mostra o que preencheu e deixa mudar direto", async () => {
  const p = await abrir({ hoje: H });
  await ateResumo(p, "1500");
  assert.match(p.txt("#aRecap"), /Contas da casa\s*1 conta · R\$ 900/);
  await p.clicar("#aMudar-7");
  assert.strictEqual(tela(p), "7");
  assert.strictEqual(p.txt("#aSeguir"), "Voltar ao resumo");
  await p.digitar("#aSaldo", "1800"); await p.clicar("#aSeguir");
  assert.strictEqual(tela(p), "8");
  assert.match(p.txt("#aRecap"), /Saldo de hoje\s*R\$ 1.800/);
});
test("resumo negativo traz um caminho, sem bronca", async () => {
  const p = await abrir({ hoje: H });
  await ateResumo(p, "-500");
  assert.match(p.txt("#livreRotulo") || p.txt("#aResumo"), /Vai faltar até/);
  assert.ok(visivel(p, "#aPlano"));
  assert.match(p.txt("#aPlano"), /Pague primeiro o que vence antes: Aluguel/);
});
test("apresentação concluída liga a dica de primeiro uso", async () => {
  const p = await abrir({ hoje: H });
  await ateResumo(p, "1500");
  await p.clicar("#aAbrir");
  assert.ok(visivel(p, "#dicaUso"));
});

/* ---- correções da revisão ---- */
test("salário adiado: gasto de hoje conta no ciclo que está na tela", async () => {
  const e = ex(); e.contas.forEach(c => c.paga = "2026-12-07"); e.viradaAdiada = "2027-01-08";
  const p = await abrir({ hoje: "2027-01-08", estado: e });
  assert.ok(visivel(p, "#app"));
  const antes = p.txt("#livreValor");
  await p.clicar("#btnMais"); await p.digitar("#lValor", "50"); await p.clicar("#lOk");
  assert.notStrictEqual(p.txt("#livreValor"), antes, "o herói muda");
  assert.strictEqual(p.salvo().lanc.slice(-1)[0].data, "2027-01-06", "fica no último dia do ciclo (véspera do salário)");
});
test("voltar do Mudar não pula a checagem", async () => {
  const p = await abrir({ hoje: H });
  await p.clicar("#aComecar"); await p.clicar('[data-casa="luz"]'); await p.digitar("#casa-luz-valor", "180"); await p.digitar("#casa-luz-dia", "12");
  await p.clicar("#aSeguir"); await p.clicar("#aPular"); await p.clicar("#aPular");
  await p.digitar("#pag-0-valor", "2000"); await p.clicar('[data-pag="0"][data-modo="util"]'); await p.digitar("#pag-0-dia", "5");
  await p.clicar("#aSeguir"); await p.clicar("#aPular"); await p.digitar("#aSaldo", "100"); await p.clicar("#aSeguir");
  await p.clicar("#aMudar-5"); await p.digitar("#pag-0-valor", ""); await p.clicar("#aVoltar");
  assert.strictEqual(tela(p), "5"); assert.strictEqual(p.txt("#aErro"), "Falta o valor do salário.");
});
test("mudar contas no resumo limpa as marcadas como pagas", async () => {
  const p = await abrir({ hoje: H });
  await ateResumo(p, "1500");
  await p.clicar('[data-japaga="0"]');
  assert.strictEqual(p.salvo().apresentacao.rascunho.jaPagas.length, 1);
  await p.clicar("#aMudar-2");
  assert.strictEqual(p.salvo().apresentacao.rascunho.jaPagas.length, 0);
});
test("duas pendências da mesma conta: paga e tira só a tocada", async () => {
  const e = ex(); e.pendentes = [
    { contaId: "nubank", nome: "Nubank", valor: 700, venc: "2026-10-10", paga: null },
    { contaId: "nubank", nome: "Nubank", valor: 900, venc: "2026-11-10", paga: null }];
  const p = await abrir({ hoje: H, estado: e });
  await p.clicar('#fixasLista [data-pendente][data-venc="2026-11-10"]');
  await p.clicar("#mPagar");
  const s = p.salvo().pendentes;
  assert.strictEqual(s.find(x => x.venc === "2026-11-10").paga, "2026-12-07");
  assert.strictEqual(s.find(x => x.venc === "2026-10-10").paga, null);
  await p.clicar('#fixasLista [data-pendente][data-venc="2026-10-10"]');
  await p.clicar("#mApagar"); await p.clicar("#pTirar");
  assert.deepStrictEqual(p.salvo().pendentes.map(x => x.venc), ["2026-11-10"]);
});
