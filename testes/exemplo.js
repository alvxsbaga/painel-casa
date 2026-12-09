// Estado de exemplo usado em vários testes (o mesmo do rascunho aprovado).
module.exports = function exemplo(extra){
  const e = {
    app: "painel-casa", v: 1,
    apresentacao: { feita: true, tela: 8, rascunho: {} },
    pagamentos: [{ valor: 2400, modo: "util", dia: 5 }],
    guardar: 0,
    contas: [
      { id: "aluguel", nome: "Aluguel", tipo: "casa", valor: 900, dia: 5, rec: "mensal", paga: null },
      { id: "nubank", nome: "Nubank", tipo: "cartao", valor: 640, dia: 10, rec: "mensal", limite: 1500, paga: null },
      { id: "luz", nome: "Luz", tipo: "casa", valor: 180, dia: 12, rec: "mensal", paga: null },
      { id: "agua", nome: "Água", tipo: "casa", valor: 90, dia: 19, rec: "mensal", paga: null },
      { id: "internet", nome: "Internet", tipo: "casa", valor: 100, dia: 20, rec: "mensal", paga: null }
    ],
    pendentes: [],
    ciclo: { inicio: "2026-12-07", saldoInicial: 190, incluiSalario: true, jaPagas: [], medirDe: "2026-12-07" },
    lanc: [],
    ultimaCopia: "2026-12-07"
  };
  return Object.assign(e, extra || {});
};
module.exports.gastos = function(e, total, data){ e.lanc.push({ id: "g" + e.lanc.length, tipo: "gasto", valor: total, cat: "mercado", desc: "", data: data || "2026-12-10" }); return e; };
