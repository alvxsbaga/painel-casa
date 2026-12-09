const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), M = require("../src/motor.js"), H = "2026-12-18";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
function captura(w){ w.__baixou = []; w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function(){ w.__baixou.push(this.download); }; }
async function ajustes(estado, antes){ const p = await abrir({ hoje: H, estado, antes }); await p.clicar("#btnAjustes"); return p; }
async function enviarArquivo(p, texto){
  const inp = p.q("#restaurarArq"), f = new p.w.File([texto], "copia.json", { type: "application/json" });
  Object.defineProperty(inp, "files", { value: [f], configurable: true });
  inp.dispatchEvent(new p.w.Event("change", { bubbles: true }));
  await new Promise(r => setTimeout(r, 60));
}

test("ajustar saldo", async () => {
  const e = ex(), est = M.resumo(e, H).saldoEstimado;
  const p = await ajustes(e);
  await p.clicar("#saldoMudar");
  await p.digitar("#saldoReal", String(est - 50).replace(".", ","));
  await p.clicar("#saldoAjustar");
  assert.strictEqual(p.txt("#toastTxt"), "Saldo ajustado: −R$ 50");
  assert.strictEqual(M.resumo(p.salvo(), H).livre, 680 - 50);
});
test("fazer cópia baixa o arquivo e guarda a data", async () => {
  const p = await ajustes(ex({ ultimaCopia: null }), captura);
  await p.clicar("#fazerCopia");
  assert.strictEqual(p.w.__baixou.length, 1);
  assert.match(p.w.__baixou[0], /^painel-casa-2026-12-18\.json$/);
  assert.strictEqual(p.salvo().ultimaCopia, H);
});
test("cópia usa o compartilhar do iPhone quando existe", async () => {
  let compartilhado = null;
  const p = await ajustes(ex(), w => { captura(w); w.navigator.canShare = () => true; w.navigator.share = d => { compartilhado = d; return Promise.resolve(); }; });
  await p.clicar("#fazerCopia");
  await new Promise(r => setTimeout(r, 20));
  assert.ok(compartilhado && compartilhado.files && compartilhado.files[0].name.startsWith("painel-casa-"));
  assert.strictEqual(p.w.__baixou.length, 0);
});
test("restaurar cópia válida", async () => {
  const outra = ex(); outra.contas = outra.contas.slice(0, 2);
  const p = await ajustes(ex());
  await enviarArquivo(p, JSON.stringify(outra));
  assert.strictEqual(p.salvo().contas.length, 5, "pergunta antes de trocar");
  assert.match(p.txt("#pTitulo"), /Restaurar esta cópia/);
  await p.clicar("#pRestaurar");
  assert.strictEqual(p.salvo().contas.length, 2);
  assert.ok(visivel(p, "#pg-inicio"));
});
test("restaurar cópia do painel de vendas é recusado", async () => {
  const p = await ajustes(ex());
  await enviarArquivo(p, JSON.stringify({ rev: 3, entradas: [], mov: [], contas: [] }));
  assert.match(p.txt("#toastTxt"), /Esta cópia é do Painel Financeiro de vendas/);
  assert.strictEqual(p.salvo().contas.length, 5);
});
test("restaurar arquivo quebrado", async () => {
  const p = await ajustes(ex());
  await enviarArquivo(p, "{isso não é json");
  assert.strictEqual(p.txt("#toastTxt"), "Esse arquivo não é uma cópia do Painel Casa. Escolha o arquivo que começa com painel-casa-.");
});
test("restaurar pela apresentação", async () => {
  const p = await abrir({ hoje: H });
  await enviarArquivo(p, JSON.stringify(ex()));
  assert.ok(visivel(p, "#app"));
});
test("refazer apresentação", async () => {
  const p = await ajustes(ex());
  await p.clicar("#refazer");
  assert.strictEqual(p.salvo().contas.length, 5, "pergunta antes de apagar");
  await p.clicar("#pZerar");
  assert.ok(visivel(p, "#apres"));
  assert.strictEqual(p.q("#apres").getAttribute("data-tela"), "1");
  assert.strictEqual(p.salvo().contas.length, 0);
});
test("refazer cancelado não apaga", async () => {
  const p = await ajustes(ex());
  await p.clicar("#refazer");
  await p.clicar("#pCancelar");
  assert.strictEqual(p.salvo().contas.length, 5);
});
test("editar guardar por mês", async () => {
  const p = await ajustes(ex());
  await p.clicar("#guardarMudar");
  await p.digitar("#guardarValor", "200");
  await p.clicar("#guardarSalvar");
  assert.strictEqual(p.salvo().guardar, 200);
  assert.strictEqual(M.resumo(p.salvo(), H).base, 480);
});
test("editar salário", async () => {
  const p = await ajustes(ex());
  await p.clicar("#salarioEditar");
  assert.ok(visivel(p, "#folhaSalario"));
  await p.digitar("#sal-0-valor", "2.500");
  await p.clicar("#salSalvar");
  assert.strictEqual(p.salvo().pagamentos[0].valor, 2500);
  assert.strictEqual(M.resumo(p.salvo(), H).base, 780);
});
test("sobre", async () => {
  const p = await ajustes(ex());
  assert.match(p.txt("#sobre"), /Seus dados ficam só neste aparelho/);
});
