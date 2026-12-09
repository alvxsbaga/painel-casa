const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo"), H = "2026-12-09";
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };

test("herói mostra em aberto, em 7 dias e já pago", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.txt("#nAberto"), "R$ 1.910");
  assert.strictEqual(p.txt("#n7"), "R$ 820");
  assert.strictEqual(p.txt("#nPago"), "R$ 0");
});
test("a pagar por mês: 6 barras com valores e março apertando", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  const meses = [...p.d.querySelectorAll("#mesesBarras .mes")];
  assert.strictEqual(meses.length, 6);
  assert.deepStrictEqual(meses.map(m => m.querySelector(".mes-v").textContent), ["1,9k","1k","1,9k","2,8k","1,9k","1,9k"]);
  assert.deepStrictEqual(meses.map(m => m.querySelector(".mes-r").textContent), ["dez","jan","fev","mar","abr","mai"]);
  assert.ok(meses[0].classList.contains("agora"));
  assert.ok(meses[3].classList.contains("aperta"));
  assert.match(meses[3].getAttribute("aria-label").replace(/ /g, " "), /^Março: R\$ 2\.810 a pagar, passa do salário em R\$ 410$/);
  assert.match(meses[1].getAttribute("aria-label").replace(/ /g, " "), /^Janeiro: R\$ 1\.010 a pagar, cabe no salário$/);
  assert.strictEqual(p.txt("#mesesResumo"), "mar aperta");
  assert.ok(parseFloat(meses[1].querySelector("i").style.height) >= 2);
});
test("valor abaixo de mil sem k", async () => {
  const e = ex(); e.contas = e.contas.filter(c => c.id === "luz");
  const p = await abrir({ hoje: H, estado: e });
  assert.strictEqual(p.q("#mesesBarras .mes .mes-v").textContent, "180");
  assert.strictEqual(p.txt("#mesesResumo"), "todos os meses fecham");
  assert.ok(visivel(p, "#meses"));
});
