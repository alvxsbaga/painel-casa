/* Painel Casa: motor (regras de datas, ciclo e dinheiro). Sem DOM.
   Datas são sempre strings "AAAA-MM-DD". */
(function (root, M) { if (typeof module === "object" && module.exports) module.exports = M; else root.Motor = M; })(this, (function () {
  "use strict";

  /* ---------- datas ---------- */
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function iso(a, m, d){ return a + "-" + pad(m) + "-" + pad(d); }
  function partes(s){ return { a: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10) }; }
  function utc(s){ var p = partes(s); return Date.UTC(p.a, p.m - 1, p.d, 12); }
  function deUtc(t){ var x = new Date(t); return iso(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); }
  function somaDias(s, n){ return deUtc(utc(s) + n * 864e5); }
  function diasEntre(a, b){ return Math.round((utc(b) - utc(a)) / 864e5); }
  function diaSemana(s){ return new Date(utc(s)).getUTCDay(); }
  function diasNoMes(a, m){ return new Date(Date.UTC(a, m, 0)).getUTCDate(); }
  function somaMeses(a, m, n){ var t = a * 12 + (m - 1) + n; return { a: Math.floor(t / 12), m: t % 12 + 1 }; }

  /* data em que um pagamento cai no mês (m de 1 a 12) */
  function dataPagamento(pag, a, m){
    var n = Math.max(1, Math.round(+pag.dia || 1));
    if (pag.modo === "util"){
      var cont = 0;
      for (var d = 1; d <= diasNoMes(a, m); d++){
        var w = diaSemana(iso(a, m, d));
        if (w !== 0 && w !== 6 && ++cont === n) return iso(a, m, d);
      }
      return iso(a, m, diasNoMes(a, m));
    }
    var s = iso(a, m, Math.min(n, diasNoMes(a, m))), ws = diaSemana(s);
    return ws === 6 ? somaDias(s, -1) : ws === 0 ? somaDias(s, -2) : s;
  }

  /* ciclo que contém hoje: do último pagamento <= hoje até a véspera do próximo */
  function cicloEm(pagamentos, hoje){
    var h = partes(hoje), datas = [];
    for (var k = -2; k <= 2; k++){
      var mm = somaMeses(h.a, h.m, k);
      pagamentos.forEach(function(p, i){ datas.push({ d: dataPagamento(p, mm.a, mm.m), i: i }); });
    }
    datas.sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.i - y.i; });
    var atual = null, prox = null;
    for (var j = 0; j < datas.length; j++){
      if (datas[j].d <= hoje) atual = datas[j];
      else if (atual && datas[j].d > atual.d){ prox = datas[j]; break; }
    }
    return { inicio: atual.d, proximo: prox.d, fim: somaDias(prox.d, -1), indice: atual.i };
  }

  /* ---------- valores ---------- */
  function lerValor(v){
    if (typeof v === "number") return isFinite(v) ? v : 0;
    var s = String(v == null ? "" : v).replace(/R\$/i, "").replace(/\s/g, "").replace(/[−–]/g, "-");
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  }
  function temNumero(v){ return /\d/.test(String(v == null ? "" : v)); }
  /* com centavos=true mostra ",90" quando o valor tem centavos; sem, arredonda para reais */
  function brl(n, centavos){
    var c = Math.round(Math.abs(n) * 100), temC = centavos && c % 100 !== 0;
    var r = temC ? Math.floor(c / 100) : Math.round(Math.abs(n)), s = String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    var neg = temC ? n < 0 : n <= -0.5;
    return (neg ? "−R$ " : "R$ ") + s + (temC ? "," + pad(c % 100) : "");
  }

  /* ---------- contas ---------- */
  function ativa(c){ return !(c.rec === "parcelada" && +c.pTotal > 0 && +c.pAtual > +c.pTotal); }
  /* todas as datas em que a conta vence dentro do ciclo (um ciclo pode ter o mesmo dia duas vezes) */
  function vencimentosNoCiclo(conta, ciclo){
    var p = partes(ciclo.inicio), dia = Math.max(1, Math.round(+conta.dia || 1)), out = [];
    for (var k = 0; k <= 2; k++){
      var mm = somaMeses(p.a, p.m, k), s = iso(mm.a, mm.m, Math.min(dia, diasNoMes(mm.a, mm.m)));
      if (s > ciclo.fim) break;
      if (s >= ciclo.inicio) out.push(s);
    }
    return out;
  }
  function vencimentoNoCiclo(conta, ciclo){ return vencimentosNoCiclo(conta, ciclo)[0] || null; }
  function contasDoCiclo(estado, ciclo){
    var out = [];
    (estado.contas || []).forEach(function(c){
      if (!ativa(c)) return;
      var vs = vencimentosNoCiclo(c, ciclo).filter(function(v){ return !(c.pulos && c.pulos.indexOf(v) >= 0); });
      if (c.rec === "unica") vs = vs.slice(0, 1);
      if (c.rec === "parcelada" && +c.pTotal > 0) vs = vs.slice(0, Math.max(0, +c.pTotal - (+c.pAtual || 1) + 1));
      vs.forEach(function(v, i){ out.push({ conta: c, venc: v, valor: lerValor(c.valor), n: i }); });
    });
    return out.sort(function(a, b){ return a.venc < b.venc ? -1 : a.venc > b.venc ? 1 : b.valor - a.valor; });
  }
  function situacao(conta, venc, ciclo, hoje){
    if ((conta.paga && conta.paga === ciclo.inicio) || (conta.pagasEm && conta.pagasEm.indexOf(venc) >= 0)) return { k: "paga", dias: 0, texto: "Paga" };
    var n = diasEntre(hoje, venc);
    if (n < 0) return { k: "atrasada", dias: -n, texto: "Atrasada há " + (-n) + (n === -1 ? " dia" : " dias") };
    if (n === 0) return { k: "hoje", dias: 0, texto: "Vence hoje" };
    if (n === 1) return { k: "amanha", dias: 1, texto: "Vence amanhã" };
    var pv = partes(venc), ph = partes(hoje);
    return { k: "futura", dias: n, texto: pv.m === ph.m && pv.a === ph.a ? "Vence dia " + pv.d : "Vence " + pv.d + "/" + MESES_CURTOS[pv.m - 1] };
  }

  /* ---------- dinheiro do ciclo ---------- */
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function soma(l, f){ return l.reduce(function(s, x){ return s + f(x); }, 0); }
  function cicloDoEstado(estado){
    var c = cicloEm(estado.pagamentos, estado.ciclo.inicio);
    return c;
  }
  function lancDoCiclo(estado, ciclo){
    var ign = (estado.ciclo && estado.ciclo.lancIgnorar) || [];
    return (estado.lanc || []).filter(function(l){ return l.data >= ciclo.inicio && l.data <= ciclo.fim && ign.indexOf(l.id) < 0; });
  }
  function resumo(estado, hoje){
    var C = estado.ciclo, ciclo = cicloDoEstado(estado), ja = jaPagaFn(C);
    var salario = C.incluiSalario ? lerValor((estado.pagamentos[ciclo.indice] || {}).valor) : 0;
    var guardar = ciclo.indice === 0 && !C.semGuardar ? lerValor(estado.guardar) : 0;
    var lista = contasDoCiclo(estado, ciclo).map(function(x){ x.sit = situacao(x.conta, x.venc, ciclo, hoje); return x; });
    var devidas = lista.filter(function(x){ return !ja(x); });
    var pend = estado.pendentes || [];
    var base = lerValor(C.saldoInicial) + salario - guardar - soma(devidas, function(x){ return x.valor; }) - soma(pend, function(p){ return lerValor(p.valor); });
    var L = lancDoCiclo(estado, ciclo);
    function tot(t){ return soma(L.filter(function(l){ return l.tipo === t; }), function(l){ return lerValor(l.valor); }); }
    var gasto = tot("gasto"), extras = tot("extra"), ajustes = tot("ajuste");
    var livre = base - gasto + extras + ajustes;
    var diasRestantes = Math.max(1, diasEntre(hoje, ciclo.fim) + 1);
    var medir = C.medirDe && C.medirDe > ciclo.inicio ? C.medirDe : ciclo.inicio;
    var fracTempo = (diasEntre(medir, hoje) + 1) / (diasEntre(medir, ciclo.fim) + 1);
    var fracGasto = gasto / Math.max(base, 1);
    var ritmo = livre < 0 ? "falta" : fracGasto - fracTempo > 0.10 ? "acima" : "ok";
    var extraParaRitmo = Math.max(0, Math.ceil((gasto - fracTempo * base) / 10) * 10);
    var ativas = (estado.contas || []).filter(ativa);
    var totalFixas = soma(ativas, function(c){ return lerValor(c.valor); });
    var totalSal = soma(estado.pagamentos || [], function(p){ return lerValor(p.valor); });
    var terminando = [];
    lista.forEach(function(x){
      var c = x.conta; if (x.n) return;
      if (c.rec !== "parcelada" || !(+c.pTotal > 0)) return;
      var falta = +c.pTotal - +c.pAtual; if (falta > 3) return;
      var p = partes(x.venc), mm = somaMeses(p.a, p.m, falta);
      terminando.push({ nome: c.nome, mesNome: MESES[mm.m - 1], valor: x.valor });
    });
    var pendAbertas = pend.filter(function(p){ return !p.paga; }).map(function(p){
      return { conta: { id: p.contaId, nome: p.nome, pendente: true }, venc: p.venc, valor: lerValor(p.valor), sit: situacao({}, p.venc, ciclo, hoje) };
    });
    var atrasadas = pendAbertas.concat(lista.filter(function(x){ return x.sit.k === "atrasada" && !ja(x); }));
    var pagasAgora = soma(devidas.filter(function(x){ return x.sit.k === "paga"; }), function(x){ return x.valor; })
      + soma(pend.filter(function(p){ return p.paga; }), function(p){ return lerValor(p.valor); });
    var saldoEstimado = lerValor(C.saldoInicial) + salario - guardar - pagasAgora - gasto + extras + ajustes;
    var abertos = pendAbertas.concat(devidas.filter(function(x){ return x.sit.k !== "paga"; }));
    var ate7 = somaDias(hoje, 6);
    var porTipo = { casa: 0, cartao: 0, parcela: 0 };
    lista.forEach(function(x){ porTipo[porTipo.hasOwnProperty(x.conta.tipo) ? x.conta.tipo : "casa"] += x.valor; });
    return {
      emAberto: soma(abertos, function(x){ return x.valor; }),
      em7: soma(abertos.filter(function(x){ return x.venc <= ate7; }), function(x){ return x.valor; }),
      jaPago: pagasAgora, porTipo: porTipo, porCategoria: porCategoria(L),
      ciclo: ciclo, base: base, gasto: gasto, extras: extras, ajustes: ajustes, livre: livre,
      diasRestantes: diasRestantes, porDia: Math.max(0, livre) / diasRestantes,
      fracGasto: fracGasto, fracTempo: fracTempo, ritmo: ritmo, extraParaRitmo: extraParaRitmo,
      contas: lista, pendentes: pendAbertas, atrasadas: atrasadas, totalFixas: totalFixas,
      pctSalario: totalSal > 0 ? Math.round(totalFixas / totalSal * 100) : 0,
      terminando: terminando, saldoEstimado: saldoEstimado, lanc: L, guardar: guardar
    };
  }

  var NOMES_CATEGORIA = { mercado: "Mercado", transporte: "Transporte", casa: "Casa", outros: "Outros" };
  /* gastos por categoria, só as que têm valor, maior primeiro; categoria desconhecida vira "outros" */
  function porCategoria(lanc){
    var t = { mercado: 0, transporte: 0, casa: 0, outros: 0 };
    lanc.forEach(function(l){ if (l.tipo === "gasto") t[t.hasOwnProperty(l.cat) ? l.cat : "outros"] += lerValor(l.valor); });
    return Object.keys(t).filter(function(k){ return t[k] > 0; }).map(function(k){ return { cat: k, valor: t[k] }; })
      .sort(function(a, b){ return b.valor - a.valor; });
  }

  function jaPagaFn(C){
    var l = (C && C.jaPagas) || [];
    return function(x){ return l.indexOf(x.conta.id) >= 0 || l.indexOf(x.conta.id + "@" + x.venc) >= 0; };
  }

  /* ---------- próximos meses ---------- */
  var MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  /* mês do salário de um ciclo: o mês a que o pagamento pertence, mesmo que tenha recuado por causa do fim de semana */
  function mesDoCiclo(pagamentos, c){
    var p = partes(c.inicio), pag = pagamentos[c.indice];
    for (var k = 0; k <= 1; k++){
      var mm = somaMeses(p.a, p.m, k);
      if (dataPagamento(pag, mm.a, mm.m) === c.inicio) return mm.a + "-" + (mm.m < 10 ? "0" : "") + mm.m;
    }
    return c.inicio.slice(0, 7);
  }
  /* o que já está para pagar em cada mês de salário, do ciclo atual em diante */
  function projecao(estado, hoje, meses){
    if (!estado.pagamentos || !estado.pagamentos.length) return [];
    var e = clone(estado), R = resumo(estado, hoje), c = cicloDoEstado(e), out = [], guarda = 0;
    while (guarda++ < 40){
      var mes = mesDoCiclo(e.pagamentos, c), ult = out[out.length - 1];
      if (!ult || ult.mes !== mes){
        if (out.length === meses) break;
        var mm = +mes.slice(5, 7);
        ult = { mes: mes, rotulo: MESES_CURTOS[mm - 1], nome: MESES[mm - 1], aPagar: 0, salario: soma(e.pagamentos, function(x){ return lerValor(x.valor); }), aperta: false };
        out.push(ult);
      }
      var lista = contasDoCiclo(e, c);
      ult.aPagar += guarda === 1 ? R.emAberto : soma(lista, function(x){ return x.valor; });
      var ocorreu = {}; lista.forEach(function(x){ ocorreu[x.conta.id] = (ocorreu[x.conta.id] || 0) + 1; });
      e.contas = e.contas.filter(function(k){
        if (!ocorreu[k.id]) return true;
        if (k.rec === "unica") return false;
        if (k.rec === "parcelada" && +k.pTotal > 0) k.pAtual = (+k.pAtual || 1) + ocorreu[k.id];
        return true;
      });
      c = cicloEm(e.pagamentos, c.proximo);
    }
    out.forEach(function(x, i){ x.aperta = i === 0 ? R.livre < 0 : x.aPagar > x.salario; });
    return out;
  }

  /* ---------- virada de ciclo ---------- */
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function precisaVirar(estado, hoje){
    return !!(estado.ciclo && estado.pagamentos && estado.pagamentos.length) && hoje > cicloDoEstado(estado).fim;
  }
  function virar(entrada, hoje, faturas){
    var e = clone(entrada), resumos = [], guarda = 0;
    while (precisaVirar(e, hoje) && guarda++ < 60){
      var ciclo = cicloDoEstado(e), r = resumo(e, ciclo.fim), ja = jaPagaFn(e.ciclo);
      var cat = { mercado: 0, transporte: 0, casa: 0, outros: 0 };
      r.porCategoria.forEach(function(x){ cat[x.cat] = x.valor; });
      resumos.push({ inicio: ciclo.inicio, fim: ciclo.fim, sobra: r.livre, gasto: r.gasto, extras: r.extras, porCategoria: cat, guardado: r.guardar });
      var novosPend = (e.pendentes || []).filter(function(p){ return !p.paga; });
      r.contas.forEach(function(x){
        if (x.sit.k !== "paga" && !ja(x)) novosPend.push({ contaId: x.conta.id, nome: x.conta.nome, valor: x.valor, venc: x.venc, paga: null });
      });
      var ocorreu = {}; r.contas.forEach(function(x){ ocorreu[x.conta.id] = (ocorreu[x.conta.id] || 0) + 1; });
      e.contas = e.contas.filter(function(c){
        if (!ocorreu[c.id]) return true;
        if (c.rec === "unica") return false;
        if (c.rec === "parcelada" && +c.pTotal > 0){ c.pAtual = (+c.pAtual || 1) + ocorreu[c.id]; return c.pAtual <= +c.pTotal; }
        return true;
      });
      var corte = ciclo.proximo;
      e.contas.forEach(function(c){
        if (c.pagasEm) c.pagasEm = c.pagasEm.filter(function(d){ return d >= corte; });
        if (c.pulos){ c.pulos = c.pulos.filter(function(d){ return d >= corte; }); if (!c.pulos.length) delete c.pulos; }
      });
      e.pendentes = novosPend;
      e.ciclo = { inicio: ciclo.proximo, saldoInicial: Math.round(r.saldoEstimado * 100) / 100, incluiSalario: true, jaPagas: [], medirDe: ciclo.proximo };
    }
    if (faturas) e.contas.forEach(function(c){ if (faturas[c.id] != null) c.valor = lerValor(faturas[c.id]); });
    var limite = somaDias(hoje, -400);
    e.lanc = (e.lanc || []).filter(function(l){ return l.data >= limite; });
    return { estado: e, resumos: resumos };
  }
  function cartoesParaFatura(estado, hoje){
    var ciclo = cicloEm(estado.pagamentos, hoje);
    return (estado.contas || []).filter(function(c){ return c.tipo === "cartao" && vencimentoNoCiclo(c, ciclo); });
  }

  /* ---------- ações ---------- */
  var seq = 0;
  function novoId(p){ return (p || "x") + Date.now().toString(36) + (seq++).toString(36); }
  function novoEstado(){
    return { app: "painel-casa", v: 1, apresentacao: { feita: false, tela: 1, rascunho: {} },
      pagamentos: [], guardar: 0, contas: [], pendentes: [], ciclo: null, lanc: [], ultimaCopia: null, criado: null };
  }
  function lancar(estado, d, hoje){
    var id = novoId("l");
    estado.lanc.push({ id: id, tipo: d.tipo, valor: lerValor(d.valor), cat: d.tipo === "gasto" ? (d.cat || "outros") : null, desc: d.desc || "", data: d.data || hoje });
    return id;
  }
  function apagarLanc(estado, id){ estado.lanc = estado.lanc.filter(function(l){ return l.id !== id; }); }
  function editarLanc(estado, id, campos){
    estado.lanc.forEach(function(l){ if (l.id !== id) return;
      if (campos.valor != null) l.valor = lerValor(campos.valor);
      ["cat", "desc", "data"].forEach(function(k){ if (campos[k] != null) l[k] = campos[k]; }); });
  }
  function marcarPaga(estado, contaId, hoje, op){
    var ini = estado.ciclo.inicio;
    if (op && op.pendente){
      var p = (estado.pendentes || []).filter(function(x){ return x.contaId === contaId && !x.paga && (!op.venc || x.venc === op.venc); })[0];
      if (p) p.paga = ini; return;
    }
    var c = estado.contas.filter(function(x){ return x.id === contaId; })[0]; if (!c) return;
    var venc = op && op.venc;
    if (!venc){
      var ciclo = cicloDoEstado(estado);
      venc = vencimentosNoCiclo(c, ciclo).filter(function(v){ return !(c.pagasEm && c.pagasEm.indexOf(v) >= 0) && c.paga !== ini; })[0];
      if (!venc) return;
    }
    c.pagasEm = (c.pagasEm || []).filter(function(v){ return v !== venc; }).concat([venc]);
  }
  function desmarcar(estado, contaId, op){
    if (op && op.pendente){
      var p = (estado.pendentes || []).filter(function(x){ return x.contaId === contaId && x.paga && (!op.venc || x.venc === op.venc); }).pop();
      if (p) p.paga = null; return;
    }
    var ini = estado.ciclo.inicio, ciclo = cicloDoEstado(estado), venc = op && op.venc;
    estado.contas.forEach(function(c){
      if (c.id !== contaId) return;
      var todas = vencimentosNoCiclo(c, ciclo);
      if (c.paga === ini){ c.paga = null; c.pagasEm = (c.pagasEm || []).concat(todas); }
      c.pagasEm = (c.pagasEm || []).filter(function(v){ return venc ? v !== venc : todas.indexOf(v) < 0; });
    });
    estado.ciclo.jaPagas = (estado.ciclo.jaPagas || []).filter(function(i){ return i !== contaId && (!venc || i !== contaId + "@" + venc) && (venc || i.indexOf(contaId + "@") !== 0); });
  }
  /* troca as datas/valores do salário sem perder o dinheiro já contado: recomeça o ciclo a partir do saldo estimado */
  function trocarPagamentos(estado, novos, hoje){
    var R = resumo(estado, hoje), velho = estado.ciclo.inicio;
    var pagas = R.contas.filter(function(x){ return x.sit.k === "paga"; });
    estado.pagamentos = novos;
    var n = cicloEm(novos, hoje);
    if (n.inicio === velho) return false;
    pagas.forEach(function(x){ var c = x.conta; c.pagasEm = (c.pagasEm || []).filter(function(v){ return v !== x.venc; }).concat([x.venc]); if (c.paga === velho) c.paga = null; });
    var nc = { inicio: n.inicio, proximo: n.proximo, fim: n.fim }, ja = [];
    contasDoCiclo(estado, nc).forEach(function(x){ if (x.conta.pagasEm && x.conta.pagasEm.indexOf(x.venc) >= 0) ja.push(x.conta.id + "@" + x.venc); });
    estado.ciclo = { inicio: n.inicio, saldoInicial: Math.round(R.saldoEstimado * 100) / 100, incluiSalario: false, jaPagas: ja,
      medirDe: hoje, semGuardar: true, lancIgnorar: (estado.lanc || []).map(function(l){ return l.id; }) };
    return true;
  }
  function int(v, pad){ var n = Math.round(lerValor(v)); return n > 0 ? n : pad; }
  function salvarConta(estado, d){
    var c = d.id ? estado.contas.filter(function(x){ return x.id === d.id; })[0] : null;
    if (!c){ c = { id: novoId("c"), nome: "", tipo: "casa", valor: 0, dia: 1, rec: "mensal", paga: null }; estado.contas.push(c); }
    if (d.nome != null) c.nome = String(d.nome).trim() || "Conta";
    if (d.tipo != null) c.tipo = d.tipo;
    if (d.valor != null) c.valor = lerValor(d.valor);
    if (d.dia != null) c.dia = Math.min(31, int(d.dia, 1));
    if (d.rec != null) c.rec = d.rec;
    if (d.pAtual != null) c.pAtual = int(d.pAtual, 1);
    if (d.pTotal != null) c.pTotal = int(d.pTotal, 1);
    if (d.limite != null) c.limite = lerValor(d.limite) || null;
    if (c.tipo === "parcela") c.rec = "parcelada";
    if (c.rec !== "parcelada"){ delete c.pAtual; delete c.pTotal; }
    if (c.tipo !== "cartao") delete c.limite;
    return c.id;
  }
  function apagarConta(estado, id){
    var hoje = estado.ciclo ? estado.ciclo.inicio : null;
    if (estado.ciclo && estado.pagamentos && estado.pagamentos.length){
      /* o que já foi pago saiu da conta: registra como ajuste para o livre e o saldo não subirem */
      var R = resumo(estado, estado.ciclo.inicio), pago = 0, ja = jaPagaFn(estado.ciclo);
      R.contas.forEach(function(x){ if (x.conta.id === id && x.sit.k === "paga" && !ja(x)) pago += x.valor; });
      (estado.pendentes || []).forEach(function(p){ if (p.contaId === id && p.paga) pago += lerValor(p.valor); });
      var nome = (estado.contas.filter(function(c){ return c.id === id; })[0] || {}).nome || "Conta";
      if (pago > 0) estado.lanc.push({ id: novoId("a"), tipo: "ajuste", valor: -pago, cat: null, desc: nome + " (paga e apagada)", data: hoje });
    }
    estado.contas = estado.contas.filter(function(c){ return c.id !== id; });
    estado.pendentes = (estado.pendentes || []).filter(function(p){ return p.contaId !== id; });
  }
  /* "não veio este mês": a conta continua cadastrada, só não conta neste vencimento */
  function pularVez(estado, contaId, venc){
    estado.contas.forEach(function(c){ if (c.id === contaId && (c.pulos || []).indexOf(venc) < 0) c.pulos = (c.pulos || []).concat([venc]); });
  }
  function ajustarSaldo(estado, saldoReal, hoje){
    var dif = Math.round((lerValor(saldoReal) - resumo(estado, hoje).saldoEstimado) * 100) / 100;
    if (Math.abs(dif) < 0.005) return 0;
    estado.lanc.push({ id: novoId("a"), tipo: "ajuste", valor: dif, cat: null, desc: "Ajuste de saldo", data: hoje });
    return dif;
  }
  function concluirApresentacao(estado, r, hoje){
    estado.contas = [];
    (r.casa || []).forEach(function(x){ salvarConta(estado, { nome: x.nome, tipo: "casa", valor: x.valor, dia: x.dia, rec: "mensal" }); });
    (r.cartoes || []).forEach(function(x){ salvarConta(estado, { nome: x.nome, tipo: "cartao", valor: x.valor, dia: x.dia, rec: "mensal", limite: x.limite || "" }); });
    (r.parcelas || []).forEach(function(x){ salvarConta(estado, { nome: x.nome, tipo: "parcela", valor: x.valor, dia: x.dia, rec: "parcelada", pAtual: x.pAtual, pTotal: x.pTotal }); });
    estado.pagamentos = (r.pagamentos || []).map(function(p){ return { valor: lerValor(p.valor), modo: p.modo === "fixo" ? "fixo" : "util", dia: int(p.dia, 5) }; });
    estado.guardar = Math.max(0, lerValor(r.guardar));
    var ciclo = cicloEm(estado.pagamentos, hoje);
    var ja = [];
    (r.jaPagas || []).forEach(function(i){
      if (typeof i === "number"){ var c = estado.contas[i]; if (c){ c.paga = ciclo.inicio; ja.push(c.id); } return; }
      var k = String(i).split("@"), c2 = estado.contas[+k[0]];
      if (c2 && k[1]){ c2.pagasEm = (c2.pagasEm || []).concat([k[1]]); ja.push(c2.id + "@" + k[1]); }
    });
    estado.pendentes = []; estado.lanc = estado.lanc || [];
    estado.ciclo = { inicio: ciclo.inicio, saldoInicial: lerValor(r.saldo), incluiSalario: false, jaPagas: ja, medirDe: hoje };
    estado.apresentacao = { feita: true, tela: 8, rascunho: {} };
    estado.criado = estado.criado || hoje;
    return estado;
  }
  function validarCopia(o){
    var NAO = { ok: false, erro: "Esse arquivo não é uma cópia do Painel Casa. Escolha o arquivo que começa com painel-casa-." };
    if (!o || typeof o !== "object") return NAO;
    if (o.app !== "painel-casa"){
      if (o.entradas && o.mov) return { ok: false, erro: "Esta cópia é do Painel Financeiro de vendas, não do Painel Casa." };
      return NAO;
    }
    if (+o.v > 1) return { ok: false, erro: "Esta cópia veio de uma versão mais nova. Atualize o app (feche e abra de novo) e tente outra vez." };
    if (!Array.isArray(o.contas) || !Array.isArray(o.lanc) || !Array.isArray(o.pagamentos) || !o.apresentacao) return NAO;
    if (o.apresentacao.feita && (!o.pagamentos.length || !o.ciclo || !/^\d{4}-\d{2}-\d{2}$/.test(o.ciclo.inicio || ""))) return NAO;
    var e = Object.assign(novoEstado(), o);
    e.pendentes = e.pendentes || [];
    return { ok: true, estado: e };
  }

  return {
    novoEstado: novoEstado, lancar: lancar, apagarLanc: apagarLanc, editarLanc: editarLanc, marcarPaga: marcarPaga, desmarcar: desmarcar,
    salvarConta: salvarConta, apagarConta: apagarConta, pularVez: pularVez, trocarPagamentos: trocarPagamentos, ajustarSaldo: ajustarSaldo, concluirApresentacao: concluirApresentacao, validarCopia: validarCopia,
    precisaVirar: precisaVirar, virar: virar, cartoesParaFatura: cartoesParaFatura, clone: clone,
    MESES: MESES, MESES_CURTOS: MESES_CURTOS, projecao: projecao, NOMES_CATEGORIA: NOMES_CATEGORIA, resumo: resumo, lancDoCiclo: lancDoCiclo,
    lerValor: lerValor, temNumero: temNumero, brl: brl, vencimentosNoCiclo: vencimentosNoCiclo, ativa: ativa, vencimentoNoCiclo: vencimentoNoCiclo, contasDoCiclo: contasDoCiclo, situacao: situacao,
    somaDias: somaDias, diasEntre: diasEntre, diaSemana: diaSemana, diasNoMes: diasNoMes,
    dataPagamento: dataPagamento, cicloEm: cicloEm, _iso: iso, _partes: partes, _somaMeses: somaMeses
  };
})());
