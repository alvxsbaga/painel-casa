const test = require("node:test"), assert = require("node:assert");
const { abrir } = require("./abrir"), ex = require("./exemplo");
const visivel = (p, s) => { const e = p.q(s); return !!e && !e.closest("[hidden]"); };
function dezembro(){ const e = ex.gastos(ex(), 380, "2026-12-12"); e.contas.forEach(c => c.paga = "2026-12-07");
  e.lanc.push({ id: "t1", tipo: "gasto", valor: 140, cat: "transporte", data: "2026-12-15" }); return e; }

test("no dia do salário mostra a virada", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro() });
  assert.ok(visivel(p, "#virada")); assert.ok(!visivel(p, "#app"));
  assert.match(p.txt("#vResumo"), /Sobrou R\$ 160/);
  assert.match(p.txt('[data-vcat="mercado"]'), /R\$ 380/);
  assert.match(p.txt('[data-vcat="transporte"]'), /R\$ 140/);
  assert.strictEqual(p.q('[data-fatura="nubank"]').value, "", "a fatura nova vem em branco");
  assert.match(p.txt("#virada"), /Mês passado: R\$ 640/);
});
test("começar ciclo novo com a fatura nova", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro() });
  await p.digitar('[data-fatura="nubank"]', "720");
  await p.clicar("#vComecar");
  assert.ok(visivel(p, "#app")); assert.ok(!visivel(p, "#virada"));
  const e = p.salvo();
  assert.strictEqual(e.ciclo.inicio, "2027-01-07");
  assert.strictEqual(e.contas.find(c => c.id === "nubank").valor, 720);
});
test("três ciclos perdidos viram um bloco só", async () => {
  const p = await abrir({ hoje: "2027-03-08", estado: dezembro() });
  assert.match(p.txt("#vResumo"), /Últimos 3 ciclos/);
});
test("dois ciclos perdidos mostram um bloco cada", async () => {
  const p = await abrir({ hoje: "2027-02-10", estado: dezembro() });
  assert.strictEqual(p.d.querySelectorAll("#vResumo .ciclo-bloco").length, 2);
});
test("lembrete de cópia na virada", async () => {
  const p = await abrir({ hoje: "2027-01-07", estado: dezembro() });
  assert.ok(visivel(p, "#vCopia"));
});
test("antes do salário não mostra a virada", async () => {
  const p = await abrir({ hoje: "2027-01-06", estado: dezembro() });
  assert.ok(!visivel(p, "#virada"));
});
