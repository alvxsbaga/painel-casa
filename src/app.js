/* Painel Casa: telas. Usa window.Motor. */
(function () {
  "use strict";
  var M = window.Motor, CHAVE = "painelCasa";
  var S = null, pagina = "inicio", TELAS = {};

  /* ---------- utilidades ---------- */
  function $(id){ return document.getElementById(id); }
  function el(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function hojeISO(){
    if (window.PAINEL_HOJE) return window.PAINEL_HOJE;
    var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  var MES3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  /* valor curto das barras: "850", "1,9k", "2k" */
  function abreviar(n){
    var r = Math.round(n);
    if (r < 1000) return String(r);
    return String(Math.round(r / 100) / 10).replace(".", ",") + "k";
  }
  function dataCurta(iso){ return (+iso.slice(8, 10)) + "/" + MES3[+iso.slice(5, 7) - 1]; }
  function brl(n){ return M.brl(n).replace("R$ ", "R$ "); }
  function dias(n){ return n + (n === 1 ? " dia" : " dias"); }
  function mostrar(id, sim){ var e = $(id); if (e) e.hidden = !sim; }

  /* ---------- guardar no aparelho ---------- */
  function carregar(){
    var bruto = null, o = null;
    try { bruto = localStorage.getItem(CHAVE); o = JSON.parse(bruto || "null"); } catch (e) { o = null; }
    var v = o ? M.validarCopia(o) : null;
    if (v && v.ok) return v.estado;
    /* dados que não reconheço não são apagados: ficam guardados à parte */
    if (bruto) try { if (!localStorage.getItem(CHAVE + "-recusado")) localStorage.setItem(CHAVE + "-recusado", bruto); } catch (e) {}
    return M.novoEstado();
  }
  function salvar(){
    try { localStorage.setItem(CHAVE, JSON.stringify(S)); mostrar("avisoSalvar", false); return true; }
    catch (e) { mostrar("avisoSalvar", true); return false; }
  }

  /* ---------- toast ---------- */
  var toastT = null;
  function toast(txt, acao){
    $("toastTxt").textContent = txt;
    var b = $("toastAcao");
    if (acao){ b.textContent = acao.rotulo; b.hidden = false; b.onclick = function(){ esconderToast(); acao.fn(); }; }
    else { b.hidden = true; b.onclick = null; }
    $("toast").hidden = false; clearTimeout(toastT);
    toastT = setTimeout(esconderToast, acao ? 6000 : 3200);
  }
  function esconderToast(){ $("toast").hidden = true; }

  /* ---------- navegação ---------- */
  var TITULOS = { inicio: "Início", contas: "Contas", ajustes: "Ajustes", historico: "Gastos do ciclo" };
  function ir(p){
    pagina = p;
    ["inicio", "contas", "ajustes", "historico"].forEach(function(k){ mostrar("pg-" + k, k === p); });
    document.querySelectorAll("[data-ir]").forEach(function(b){
      if (b.getAttribute("data-ir") === p) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------- render ---------- */
  function render(){
    var feita = S.apresentacao && S.apresentacao.feita && S.ciclo;
    mostrar("apres", !feita);
    if (!feita){ mostrar("app", false); mostrar("virada", false); if (TELAS.apres) TELAS.apres(); return; }
    var h = hojeISO();
    if (M.precisaVirar(S, h) && TELAS.virada){ mostrar("app", false); mostrar("virada", true); TELAS.virada(h); return; }
    mostrar("virada", false); mostrar("app", true);
    var R = M.resumo(S, h);
    $("titulo").textContent = TITULOS[pagina];
    $("subtitulo").textContent = pagina === "inicio" || pagina === "contas" ? "Salário em " + dataCurta(R.ciclo.proximo) + " · faltam " + dias(R.diasRestantes) : "";
    var badge = $("badgeAtraso"); badge.textContent = String(R.atrasadas.length); badge.hidden = !R.atrasadas.length;
    if (pagina === "inicio") renderInicio(R, h);
    if (TELAS[pagina]) TELAS[pagina](R, h);
  }

  function renderInicio(R, h){
    /* faixa de atraso */
    var fx = $("faixaAtraso"), at = R.atrasadas;
    fx.hidden = !at.length; fx.textContent = "";
    if (at.length === 1){
      var a = at[0];
      fx.appendChild(document.createTextNode(a.conta.nome + " atrasada há " + dias(a.sit.dias) + " · " + brl(a.valor)));
      fx.appendChild(el("small", null, "Toque para marcar como paga"));
      fx.onclick = function(){ pagar(a.conta.id, !!a.conta.pendente, a.venc); };
    } else if (at.length > 1){
      fx.appendChild(document.createTextNode(at.length + " contas atrasadas · " + brl(at.reduce(function(s, x){ return s + x.valor; }, 0))));
      fx.appendChild(el("small", null, "Toque para ver em Contas"));
      fx.onclick = function(){ ir("contas"); };
    }

    /* lembrete de cópia */
    var semCopia = S.ultimaCopia ? M.diasEntre(S.ultimaCopia, h) > 35 : (S.criado ? M.diasEntre(S.criado, h) > 7 : false);
    mostrar("lembreteCopia", semCopia);

    /* herói */
    var box = $("livre"), falta = R.ritmo === "falta";
    box.className = "cartao heroi" + (falta ? " falta" : R.ritmo === "acima" ? " acima" : "");
    $("livreRotulo").textContent = falta ? "Faltam até o salário de " + dataCurta(R.ciclo.proximo) : "Livre para gastar até " + dataCurta(R.ciclo.proximo);
    $("livreValor").textContent = brl(Math.abs(R.livre));
    $("porDia").textContent = falta ? "As contas e os gastos passaram do dinheiro do ciclo · faltam " + dias(R.diasRestantes)
      : "cerca de " + brl(R.porDia) + " por dia · faltam " + dias(R.diasRestantes);
    var base = Math.max(R.base, 0);
    $("barraFill").style.width = Math.min(100, R.fracGasto * 100).toFixed(1) + "%";
    $("barraMarca").style.left = Math.min(100, R.fracTempo * 100).toFixed(1) + "%";
    $("gastouDe").textContent = "gastou " + brl(R.gasto) + " de " + brl(base);
    var rt = $("ritmo");
    rt.textContent = falta ? "Passou do limite" : R.ritmo === "acima" ? "Acima do ritmo" : "No ritmo";
    rt.className = "chip " + (falta ? "late" : R.ritmo === "acima" ? "warn" : "ok");
    var dica = $("dica");
    if (R.ritmo === "acima"){
      dica.textContent = "Para chegar a " + dataCurta(R.ciclo.proximo) + ", segure em " + brl(R.porDia) + " por dia." +
        (R.extraParaRitmo > 0 ? " Um extra de " + brl(R.extraParaRitmo) + " te devolve ao ritmo." : "");
      dica.hidden = false;
    } else if (falta){
      var antes = R.contas.filter(function(x){ return x.sit.k !== "paga"; }).map(function(x){ return x.conta.nome; });
      dica.textContent = antes.length ? "Ainda vencem antes do salário: " + antes.join(", ") + ". Um extra ajuda a cobrir." : "Um extra ajuda a cobrir até o salário.";
      dica.hidden = false;
    } else dica.hidden = true;

    /* três números */
    $("nAberto").textContent = brl(R.emAberto); $("n7").textContent = brl(R.em7); $("nPago").textContent = brl(R.jaPago);

    /* a pagar por mês */
    var P = M.projecao(S, h, 6), mb = $("mesesBarras"); mb.textContent = "";
    $("meses").hidden = !P.length;
    var maior = Math.max.apply(null, P.map(function(m){ return m.aPagar; }).concat([1]));
    P.forEach(function(m, i){
      var d = el("div", "mes" + (i === 0 ? " agora" : "") + (m.aperta ? " aperta" : ""));
      d.setAttribute("role", "img");
      d.setAttribute("aria-label", m.nome.charAt(0).toUpperCase() + m.nome.slice(1) + ": " + brl(m.aPagar) + " a pagar, " +
        (m.aperta && i > 0 ? "passa do salário em " + brl(m.aPagar - m.salario) : m.aperta ? "passa do que você tem" : "cabe no salário"));
      d.appendChild(el("span", "mes-v", abreviar(m.aPagar)));
      var b = el("i"); b.style.height = Math.max(2, m.aPagar / maior * 56).toFixed(1) + "px"; d.appendChild(b);
      d.appendChild(el("span", "mes-r", m.rotulo));
      mb.appendChild(d);
    });
    var apertam = P.filter(function(m){ return m.aperta; }), mr = $("mesesResumo");
    mr.textContent = !apertam.length ? "todos os meses fecham" : apertam.length === 1 ? apertam[0].rotulo + " aperta" : apertam.length + " meses apertam";
    mr.className = "cab-dir" + (apertam.length ? " aviso" : "");

    /* contas fixas */
    $("fixasTotal").textContent = brl(R.totalFixas);
    $("fixasPct").textContent = "· " + R.pctSalario + "% do salário";
    var L = $("fixasLista"); L.textContent = "";
    var itens = R.pendentes.concat(R.contas.filter(function(x){ return x.sit.k !== "paga"; }), R.contas.filter(function(x){ return x.sit.k === "paga"; }));
    itens.forEach(function(x){ L.appendChild(linhaConta(x)); });
    mostrar("fixasVazio", !itens.length);

    /* contas por tipo */
    var NT = [["casa", "Casa"], ["cartao", "Cartão"], ["parcela", "Parcelas"]], tb = $("tiposBarra"), tl = $("tiposLeg");
    tb.textContent = ""; tl.textContent = "";
    var totTipos = NT.reduce(function(s, t){ return s + R.porTipo[t[0]]; }, 0);
    $("tipos").hidden = !(totTipos > 0);
    $("tiposTotal").textContent = brl(totTipos);
    NT.forEach(function(t){
      var v = R.porTipo[t[0]]; if (!(v > 0)) return;
      var i = el("i", "t-" + t[0]); i.style.flex = String(v); tb.appendChild(i);
      var li = el("li"), pt = el("span", "ponto t-" + t[0]); pt.setAttribute("aria-hidden", "true");
      li.appendChild(pt); li.appendChild(el("span", "nome", t[1] + " ")); li.appendChild(el("b", null, brl(v))); tl.appendChild(li);
    });

    /* gastos do ciclo por categoria */
    var cl = $("catsLista"); cl.textContent = "";
    var maiorCat = R.porCategoria.length ? R.porCategoria[0].valor : 1;
    $("cats").hidden = !R.porCategoria.length;
    $("catsTotal").textContent = brl(R.porCategoria.reduce(function(s, x){ return s + x.valor; }, 0));
    R.porCategoria.forEach(function(x){
      var li = el("li"), topo = el("div", "cat-topo");
      topo.appendChild(el("span", "nome", M.NOMES_CATEGORIA[x.cat])); topo.appendChild(el("b", null, brl(x.valor)));
      var tr = el("span", "cat-trilho"), i = el("i"); i.style.width = Math.round(x.valor / maiorCat * 100) + "%"; tr.appendChild(i);
      li.appendChild(topo); li.appendChild(tr); cl.appendChild(li);
    });

    /* parcela terminando */
    var t = R.terminando[0], tm = $("terminando");
    tm.hidden = !t;
    if (t) tm.textContent = t.nome + " termina em " + t.mesNome + ": sobra +" + brl(t.valor) + " por mês" + (R.terminando.length > 1 ? " (e mais " + (R.terminando.length - 1) + ")" : "") + ".";
  }

  function chipDe(sit){
    var c = el("span", "chip", sit.texto);
    if (sit.k === "paga") c.className = "chip ok";
    else if (sit.k === "atrasada") c.className = "chip late";
    else if (sit.k === "hoje" || sit.k === "amanha") c.className = "chip warn";
    return c;
  }
  /* tipo da conta para a cor (pendente procura a conta original; sem tipo vale casa) */
  function tipoDe(c){
    if (c.pendente){ c = (S.contas || []).filter(function(k){ return k.id === c.id; })[0] || {}; }
    return c.tipo === "cartao" || c.tipo === "parcela" ? c.tipo : "casa";
  }
  function linhaConta(x){
    var li = el("li", x.sit.k === "paga" ? "paga" : x.sit.k === "atrasada" ? "atrasada" : "");
    var b = el("button", "linha"); b.type = "button";
    b.setAttribute("data-conta", x.conta.id); b.setAttribute("data-venc", x.venc); if (x.conta.pendente) b.setAttribute("data-pendente", "1");
    var esq = el("span", "esq"), pt = el("span", "ponto t-" + tipoDe(x.conta)); pt.setAttribute("aria-hidden", "true");
    esq.appendChild(pt); esq.appendChild(el("span", "nome", x.conta.nome));
    var sub = [];
    if (x.conta.rec === "parcelada" && x.conta.pTotal) sub.push("Parcela " + x.conta.pAtual + " de " + x.conta.pTotal);
    if (x.conta.tipo === "cartao") sub.push("Cartão");
    if (x.conta.pendente) sub.push("do ciclo anterior");
    if (sub.length) esq.appendChild(el("span", "sublinha", sub.join(" · ")));
    var dir = el("span", "dir"); dir.appendChild(el("span", "val", brl(x.valor))); dir.appendChild(chipDe(x.sit));
    b.appendChild(esq); b.appendChild(dir); li.appendChild(b);
    return li;
  }

  /* ---------- ações comuns ---------- */
  function pagar(id, pendente, venc){
    var op = pendente ? { pendente: true } : { venc: venc };
    M.marcarPaga(S, id, hojeISO(), op); salvar(); render();
    toast("Marcada como paga", { rotulo: "Desfazer", fn: function(){ M.desmarcar(S, id, op); salvar(); render(); } });
  }

  /* ---------- eventos ---------- */
  function ligar(){
    document.querySelectorAll("[data-ir]").forEach(function(b){ b.addEventListener("click", function(){ ir(b.getAttribute("data-ir")); }); });
    $("btnAjustes").addEventListener("click", function(){ ir("ajustes"); });
    $("verGastos").addEventListener("click", function(){ ir("historico"); });
    $("btnMais").addEventListener("click", function(){ abrirLancar(null); });
    $("lFechar").addEventListener("click", fecharLancar);
    $("folhaLancar").addEventListener("click", function(ev){
      if (ev.target === $("folhaLancar")) return fecharLancar();
      var t = ev.target.closest("[data-tipo]"), c = ev.target.closest("[data-cat]");
      if (t){ L.tipo = t.getAttribute("data-tipo"); atualizarLancar(); }
      if (c){ L.cat = c.getAttribute("data-cat"); atualizarLancar(); }
    });
    $("lValor").addEventListener("input", atualizarLancar);
    $("lValor").addEventListener("keydown", function(ev){ if (ev.key === "Enter") confirmarLancar(); });
    $("lOk").addEventListener("click", confirmarLancar);
    $("pg-historico").addEventListener("click", cliqueHistorico);
    document.addEventListener("click", function(ev){
      var b = ev.target.closest("[data-conta]");
      if (b && !ev.target.closest(".folha-fundo")) abrirAcao(b.getAttribute("data-conta"), b.hasAttribute("data-pendente"), b.getAttribute("data-venc"));
      if (ev.target.closest("#novaConta")) abrirConta(null);
    });
    $("mFechar").addEventListener("click", fecharAcao);
    $("folhaAcao").addEventListener("click", function(ev){ if (ev.target === $("folhaAcao")) fecharAcao(); });
    $("mPagar").addEventListener("click", function(){
      var paga = $("mPagar").getAttribute("data-paga") === "1", id = A.id, pend = A.pendente, venc = A.venc; fecharAcao();
      if (paga){ M.desmarcar(S, id, pend ? { pendente: true } : { venc: venc }); salvar(); render(); toast("Pagamento desmarcado"); }
      else pagar(id, pend, venc);
    });
    $("mEditar").addEventListener("click", function(){
      var c = S.contas.filter(function(x){ return x.id === A.id; })[0]; fecharAcao(); if (c) abrirConta(c);
    });
    $("mApagar").addEventListener("click", function(){
      if (!A.confirma){ A.confirma = true; $("mApagar").textContent = "Toque de novo para apagar";
        clearTimeout(A.t); A.t = setTimeout(function(){ A.confirma = false; $("mApagar").textContent = "Apagar conta"; }, 4000); return; }
      var id = A.id, pend = A.pendente; fecharAcao();
      if (pend) S.pendentes = S.pendentes.filter(function(p){ return !(p.contaId === id && !p.paga); }); else M.apagarConta(S, id);
      salvar(); render(); toast("Conta apagada");
    });
    $("cFechar").addEventListener("click", function(){ $("folhaConta").hidden = true; });
    $("folhaConta").addEventListener("click", function(ev){
      if (ev.target === $("folhaConta")) { $("folhaConta").hidden = true; return; }
      var t = ev.target.closest("[data-ctipo]"), r = ev.target.closest("[data-crec]");
      if (t){ C.tipo = t.getAttribute("data-ctipo"); atualizarConta(); }
      if (r){ C.rec = r.getAttribute("data-crec"); atualizarConta(); }
    });
    ["cNome", "cValor"].forEach(function(i){ $(i).addEventListener("input", atualizarConta); });
    $("cSalvar").addEventListener("click", salvarContaForm);
    $("pg-ajustes").addEventListener("click", cliqueAjustes);
    $("restaurarArq").addEventListener("change", restaurar);
    document.addEventListener("click", function(ev){ if (ev.target.closest('[data-acao="copia"]')) fazerCopia(); });
    $("salFechar").addEventListener("click", function(){ $("folhaSalario").hidden = true; });
    $("folhaSalario").addEventListener("click", function(ev){ if (ev.target === $("folhaSalario")) $("folhaSalario").hidden = true; });
    document.addEventListener("keydown", function(ev){ if (ev.key === "Escape") document.querySelectorAll(".folha-fundo").forEach(function(f){ f.hidden = true; }); });
    document.addEventListener("visibilitychange", function(){ if (!document.hidden) render(); });
  }

  /* ---------- lançar gasto ou extra ---------- */
  var L = { tipo: "gasto", cat: "mercado", editando: null };
  var NOME_CAT = { mercado: "Mercado", transporte: "Transporte", casa: "Casa", outros: "Outros" };
  function pressionar(sel, attr, val){ document.querySelectorAll(sel).forEach(function(b){ b.setAttribute("aria-pressed", String(b.getAttribute(attr) === val)); }); }
  function abrirLancar(lanc){
    L.editando = lanc ? lanc.id : null;
    L.tipo = lanc ? lanc.tipo : "gasto"; L.cat = lanc && lanc.cat ? lanc.cat : "mercado";
    $("lValor").value = lanc ? String(lanc.valor).replace(".", ",") : "";
    $("lDesc").value = lanc ? lanc.desc || "" : "";
    $("lTitulo").textContent = lanc ? "Editar lançamento" : "Lançar";
    $("lTipo").hidden = !!lanc;
    $("folhaLancar").hidden = false; atualizarLancar();
    try { $("lValor").focus(); } catch (e) {}
  }
  function fecharLancar(){ $("folhaLancar").hidden = true; }
  function atualizarLancar(){
    pressionar("[data-tipo]", "data-tipo", L.tipo); pressionar("[data-cat]", "data-cat", L.cat);
    $("lCats").hidden = L.tipo !== "gasto"; $("lDescW").hidden = L.tipo !== "extra";
    var v = M.lerValor($("lValor").value), ok = v > 0;
    $("lOk").disabled = !ok; $("lOk").textContent = L.editando ? "Salvar" : L.tipo === "gasto" ? "Lançar gasto" : "Lançar extra";
    if (!ok){ $("lPrevia").textContent = ""; return; }
    var h = hojeISO(), antes = M.resumo(S, h).livre, velho = 0;
    if (L.editando){ S.lanc.forEach(function(l){ if (l.id === L.editando) velho = l.tipo === "gasto" ? -l.valor : l.valor; }); }
    var depois = antes - velho + (L.tipo === "gasto" ? -v : v);
    $("lPrevia").textContent = (depois < 0 ? "Passa do limite em " + brl(-depois) : "Livre passa para " + brl(depois));
  }
  function confirmarLancar(){
    var v = M.lerValor($("lValor").value); if (!(v > 0)) return;
    var h = hojeISO(), dados = { tipo: L.tipo, valor: v, cat: L.cat, desc: $("lDesc").value.trim() };
    if (L.editando){ M.editarLanc(S, L.editando, { valor: v, cat: L.tipo === "gasto" ? L.cat : null, desc: dados.desc }); salvar(); fecharLancar(); render(); toast("Lançamento salvo"); return; }
    var id = M.lancar(S, dados, h); salvar(); fecharLancar(); render();
    toast("Lançado", { rotulo: "Desfazer", fn: function(){ M.apagarLanc(S, id); salvar(); render(); } });
  }

  /* ---------- histórico do ciclo ---------- */
  var confirmaApagar = null;
  TELAS.historico = function(R){
    var pg = $("pg-historico"); pg.textContent = "";
    var card = el("section", "cartao");
    var cab = el("div", "cab"); cab.appendChild(el("h2", null, "Desde " + dataCurta(R.ciclo.inicio)));
    cab.appendChild(el("p", "cab-dir", "gastos " + brl(R.gasto) + (R.extras ? " · extras +" + brl(R.extras) : "")));
    card.appendChild(cab);
    var ul = el("ul", "lista hist"); ul.id = "histLista";
    var lista = R.lanc.slice().sort(function(a, b){ return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
    lista.forEach(function(l){
      var li = el("li"), esq = el("span");
      var nome = l.tipo === "gasto" ? NOME_CAT[l.cat] || "Outros" : l.tipo === "extra" ? (l.desc || "Extra") : (l.desc || "Ajuste de saldo");
      esq.appendChild(el("span", "nome", nome));
      esq.appendChild(el("span", "sublinha", dataCurta(l.data) + (l.tipo === "extra" ? " · extra" : l.tipo === "ajuste" ? " · ajuste" : l.desc ? " · " + l.desc : "")));
      var dir = el("span", "dir");
      var sinal = l.tipo === "gasto" ? -l.valor : l.valor;
      dir.appendChild(el("span", "val" + (sinal > 0 ? " extra" : ""), (sinal > 0 ? "+" : "−") + brl(Math.abs(sinal))));
      var ac = el("span", "acoes");
      if (l.tipo !== "ajuste"){ var be = el("button", "link", "Editar"); be.type = "button"; be.setAttribute("data-editar", l.id); ac.appendChild(be); }
      var ba = el("button", "link", confirmaApagar === l.id ? "Toque de novo para apagar" : "Apagar"); ba.type = "button"; ba.setAttribute("data-apagar", l.id); ac.appendChild(ba);
      dir.appendChild(ac); li.appendChild(esq); li.appendChild(dir); ul.appendChild(li);
    });
    card.appendChild(ul);
    if (!lista.length) card.appendChild(el("p", "vazio", "Nenhum gasto lançado neste ciclo. Use o botão + para lançar."));
    pg.appendChild(card);
  };
  function cliqueHistorico(ev){
    var a = ev.target.closest("[data-apagar]"), e = ev.target.closest("[data-editar]");
    if (a){
      var id = a.getAttribute("data-apagar");
      if (confirmaApagar !== id){ confirmaApagar = id; render(); setTimeout(function(){ if (confirmaApagar === id){ confirmaApagar = null; render(); } }, 4000); return; }
      confirmaApagar = null; M.apagarLanc(S, id); salvar(); render(); toast("Lançamento apagado");
    } else if (e){
      var l = S.lanc.filter(function(x){ return x.id === e.getAttribute("data-editar"); })[0]; if (l) abrirLancar(l);
    }
  }

  /* ---------- página Contas ---------- */
  TELAS.contas = function(R){
    var pg = $("pg-contas"); pg.textContent = "";
    var abertas = R.pendentes.concat(R.contas.filter(function(x){ return x.sit.k !== "paga"; }));
    var pagas = R.contas.filter(function(x){ return x.sit.k === "paga"; });
    function bloco(titulo, idTot, idLista, itens, vazio){
      var c = el("section", "cartao"), cab = el("div", "cab");
      cab.appendChild(el("h2", null, titulo)); var t = el("b", null, brl(itens.reduce(function(s, x){ return s + x.valor; }, 0))); t.id = idTot;
      var dir = el("p", "cab-dir"); dir.appendChild(t); cab.appendChild(dir); c.appendChild(cab);
      var ul = el("ul", "lista"); ul.id = idLista; itens.forEach(function(x){ ul.appendChild(linhaConta(x)); }); c.appendChild(ul);
      if (!itens.length) c.appendChild(el("p", "vazio", vazio));
      return c;
    }
    pg.appendChild(bloco("A pagar", "aPagarTotal", "aPagarLista", abertas, "Tudo pago neste ciclo."));
    pg.appendChild(bloco("Pagas", "pagasTotal", "pagasLista", pagas, "Nenhuma conta paga ainda."));
    var nova = el("button", "btn sec bloco", "+ Nova conta"); nova.type = "button"; nova.id = "novaConta"; pg.appendChild(nova);
    pg.appendChild(el("p", "nota centro", "Toque numa conta para marcar como paga, editar ou apagar. Contas que vencem depois de " + dataCurta(R.ciclo.fim) + " ficam para o próximo ciclo."));
  };

  /* menu de ação da conta */
  var A = { id: null, pendente: false, venc: null, confirma: false, t: null };
  function abrirAcao(id, pendente, venc){
    var h = hojeISO(), R = M.resumo(S, h);
    var x = (pendente ? R.pendentes : R.contas).filter(function(y){ return y.conta.id === id && (!venc || y.venc === venc); })[0]; if (!x) return;
    A = { id: id, pendente: pendente, venc: x.venc, confirma: false, t: null };
    $("mTitulo").textContent = x.conta.nome + " · " + brl(x.valor);
    $("mSub").textContent = x.sit.texto + (pendente ? " · do ciclo anterior" : " · vence " + dataCurta(x.venc));
    var paga = x.sit.k === "paga";
    $("mPagar").textContent = paga ? "Desmarcar pagamento" : "Paguei " + brl(x.valor);
    $("mPagar").className = paga ? "btn sec bloco" : "btn ok bloco";
    $("mPagar").setAttribute("data-paga", paga ? "1" : "");
    $("mEditar").hidden = pendente; $("mApagar").textContent = "Apagar conta";
    $("folhaAcao").hidden = false;
  }
  function fecharAcao(){ $("folhaAcao").hidden = true; clearTimeout(A.t); }

  /* formulário de conta */
  var C = { id: null, tipo: "casa", rec: "mensal" };
  function abrirConta(conta){
    C = { id: conta ? conta.id : null, tipo: conta ? conta.tipo || "casa" : "casa", rec: conta && conta.rec !== "parcelada" ? conta.rec : "mensal" };
    $("cTitulo").textContent = conta ? "Editar conta" : "Nova conta";
    $("cNome").value = conta ? conta.nome : "";
    $("cValor").value = conta ? String(conta.valor).replace(".", ",") : "";
    $("cDia").value = conta ? String(conta.dia) : "";
    $("cPAtual").value = conta && conta.pAtual ? String(conta.pAtual) : "";
    $("cPTotal").value = conta && conta.pTotal ? String(conta.pTotal) : "";
    $("cLimite").value = conta && conta.limite ? String(conta.limite).replace(".", ",") : "";
    $("folhaConta").hidden = false; atualizarConta();
  }
  function atualizarConta(){
    pressionar("[data-ctipo]", "data-ctipo", C.tipo); pressionar("[data-crec]", "data-crec", C.rec);
    $("cParcW").hidden = C.tipo !== "parcela"; $("cLimW").hidden = C.tipo !== "cartao"; $("cRecW").hidden = C.tipo === "parcela";
    $("cValorL").firstChild.textContent = C.tipo === "cartao" ? "Fatura deste mês" : C.tipo === "parcela" ? "Valor da parcela" : "Valor por mês";
    $("cNome").placeholder = C.tipo === "cartao" ? "Ex.: Nubank" : C.tipo === "parcela" ? "Ex.: Geladeira" : "Ex.: Luz";
    $("cSalvar").disabled = !($("cNome").value.trim() && M.lerValor($("cValor").value) > 0);
  }
  function salvarContaForm(){
    if ($("cSalvar").disabled) return;
    var d = { id: C.id || undefined, nome: $("cNome").value, tipo: C.tipo, valor: $("cValor").value, dia: $("cDia").value || "1",
      rec: C.tipo === "parcela" ? "parcelada" : C.rec };
    if (C.tipo === "parcela"){ d.pAtual = $("cPAtual").value || "1"; d.pTotal = $("cPTotal").value || "1"; }
    if (C.tipo === "cartao") d.limite = $("cLimite").value;
    M.salvarConta(S, d); salvar(); $("folhaConta").hidden = true; render(); toast(C.id ? "Conta salva" : "Conta adicionada");
  }

  /* ---------- apresentação (8 telas) ---------- */
  var CASA = [["aluguel", "Aluguel"], ["luz", "Luz"], ["agua", "Água"], ["internet", "Internet"], ["gas", "Gás"], ["celular", "Celular"], ["condominio", "Condomínio"]];
  var instalarVisto = false;
  function rasc(){
    var a = S.apresentacao; a.rascunho = a.rascunho || {};
    var r = a.rascunho;
    r.casa = r.casa || {}; r.outras = r.outras || []; r.cartoes = r.cartoes || [{}]; r.parcelas = r.parcelas || [{}];
    r.vezes = r.vezes || 1; r.pagamentos = r.pagamentos || [{ valor: "", modo: "util", dia: "5" }]; r.jaPagas = r.jaPagas || [];
    return r;
  }
  function vazio(o, campos){ return campos.every(function(k){ return !String(o[k] || "").trim(); }); }
  function diaOk(v){ var n = Math.round(M.lerValor(v)); return n >= 1 && n <= 31; }
  function itemOk(o, comNome){ return (!comNome || String(o.nome || "").trim()) && M.lerValor(o.valor) > 0 && diaOk(o.dia); }
  function paraMotor(r){
    var casa = [];
    CASA.forEach(function(c){ var x = r.casa[c[0]]; if (x && x.on) casa.push({ nome: c[1], valor: x.valor, dia: x.dia }); });
    r.outras.forEach(function(o){ if (!vazio(o, ["nome", "valor", "dia"])) casa.push(o); });
    return {
      casa: casa,
      cartoes: r.semCartao ? [] : r.cartoes.filter(function(o){ return !vazio(o, ["nome", "valor", "dia", "limite"]); }),
      parcelas: r.semParcela ? [] : r.parcelas.filter(function(o){ return !vazio(o, ["nome", "valor", "dia", "pAtual", "pTotal"]); }),
      pagamentos: r.pagamentos.slice(0, r.vezes), guardar: r.guardar || 0, saldo: r.saldo || 0, jaPagas: r.jaPagas
    };
  }
  /* o que falta em cada tela, na ordem dos campos: [{ id do campo, frase }] */
  function faltas(n, r){
    var f = [];
    function falta(id, msg){ f.push({ id: id, msg: msg }); }
    function dia(id, nome, v){ if (!diaOk(v)) falta(id, "Falta o dia em que " + nome + " vence (de 1 a 31)."); }
    if (n === 2){
      CASA.forEach(function(c){
        var x = r.casa[c[0]]; if (!x || !x.on) return;
        if (!(M.lerValor(x.valor) > 0)) falta("casa-" + c[0] + "-valor", "Falta o valor de " + c[1] + ".");
        dia("casa-" + c[0] + "-dia", c[1], x.dia);
      });
      r.outras.forEach(function(o, i){
        if (vazio(o, ["nome", "valor", "dia"])) return;
        var nome = String(o.nome || "").trim();
        if (!nome) falta("outra-" + i + "-nome", "Falta o nome da conta.");
        if (!(M.lerValor(o.valor) > 0)) falta("outra-" + i + "-valor", "Falta o valor de " + (nome || "a conta") + ".");
        dia("outra-" + i + "-dia", nome || "a conta", o.dia);
      });
    }
    if (n === 3) r.cartoes.forEach(function(o, i){
      if (vazio(o, ["nome", "valor", "dia", "limite"])) return;
      var nome = String(o.nome || "").trim();
      if (!nome) falta("cartao-" + i + "-nome", "Falta o nome do cartão.");
      if (!M.temNumero(o.valor) || M.lerValor(o.valor) < 0) falta("cartao-" + i + "-valor", "Falta a fatura do " + (nome || "cartão") + ". Se não tem fatura este mês, ponha 0.");
      dia("cartao-" + i + "-dia", nome || "o cartão", o.dia);
    });
    if (n === 4) r.parcelas.forEach(function(o, i){
      if (vazio(o, ["nome", "valor", "dia", "pAtual", "pTotal"])) return;
      var nome = String(o.nome || "").trim();
      if (!nome) falta("parcela-" + i + "-nome", "Falta dizer o que é a parcela.");
      if (!(M.lerValor(o.valor) > 0)) falta("parcela-" + i + "-valor", "Falta o valor da parcela de " + (nome || "compra") + ".");
      dia("parcela-" + i + "-dia", "a parcela", o.dia);
      if (!(M.lerValor(o.pTotal) >= 1)) falta("parcela-" + i + "-total", "Falta de quantas parcelas é " + (nome || "a compra") + ".");
    });
    if (n === 5) r.pagamentos.slice(0, r.vezes).forEach(function(p, i){
      var qual = r.vezes > 1 ? (i === 0 ? "do primeiro pagamento" : "do segundo pagamento") : "do salário";
      if (!(M.lerValor(p.valor) > 0)) falta("pag-" + i + "-valor", "Falta o valor " + qual + ".");
      if (!diaOk(p.dia)) falta("pag-" + i + "-dia", p.modo === "util" ? "Falta qual dia útil o salário cai." : "Falta o dia em que o salário cai (de 1 a 31).");
    });
    if (n === 7 && !M.temNumero(r.saldo)) falta("aSaldo", "Digite o saldo de hoje. Pode ser 0.");
    return f;
  }
  function telaValida(n, r){ return !faltas(n, r).length; }
  /* mostra a primeira coisa que falta; com levar=true também põe o cursor no campo */
  function mostrarFalta(levar){
    var box = $("aErro"); if (!box) return;
    var f = faltas(S.apresentacao.tela, rasc());
    document.querySelectorAll("#apres [aria-invalid]").forEach(function(i){ i.removeAttribute("aria-invalid"); });
    box.hidden = !f.length; box.textContent = f.length ? f[0].msg : "";
    if (!f.length) return;
    var campo = $(f[0].id); if (!campo) return;
    campo.setAttribute("aria-invalid", "true");
    if (levar){ try { campo.focus(); } catch (e) {} }
  }
  function campo(rotulo, id, valor, op){
    op = op || {};
    var l = el("label", "campo" + (op.cls ? " " + op.cls : "")); l.appendChild(document.createTextNode(rotulo));
    var i = el("input"); i.id = id; i.value = valor == null ? "" : valor; i.autocomplete = "off";
    i.setAttribute("inputmode", op.modo || "decimal"); if (op.ph) i.placeholder = op.ph;
    i.addEventListener("input", function(){ op.set(i.value); salvar(); atualizarPe(); });
    l.appendChild(i); return l;
  }
  function atualizarPe(){
    var n = S.apresentacao.tela, e = $("aErro"); if (e && !e.hidden) mostrarFalta(false);
    if (n === 8) resumoApres();
  }
  function irTela(n){ S.apresentacao.tela = n; salvar(); TELAS.apres(); try { window.scrollTo(0, 0); } catch (e) {} }

  TELAS.apres = function(){
    var box = $("apres"), n = S.apresentacao.tela || 1, r = rasc();
    box.setAttribute("data-tela", String(n)); box.textContent = "";
    var topo = el("div", "apres-topo");
    var volta = el("button", "btn-icone", "‹"); volta.type = "button"; volta.id = "aVoltar"; volta.setAttribute("aria-label", "Voltar");
    var trilho = el("div", "prog"); var fill = el("i"); fill.id = "aProg"; fill.style.width = Math.round((n - 1) / 7 * 100) + "%"; trilho.appendChild(fill);
    topo.appendChild(volta); topo.appendChild(trilho); topo.appendChild(el("span", "passo", (n - 1) + "/7"));
    topo.hidden = n === 1; box.appendChild(topo);
    var corpo = el("div", "apres-corpo"); box.appendChild(corpo);
    var pe = el("div", "apres-pe");
    var seguir = el("button", "btn bloco", n === 8 ? "Abrir meu painel" : "Continuar"); seguir.type = "button"; seguir.id = n === 8 ? "aAbrir" : "aSeguir";
    var aviso = el("p", "apres-erro"); aviso.id = "aErro"; aviso.setAttribute("role", "alert"); aviso.hidden = true;
    pe.appendChild(aviso); pe.appendChild(seguir);
    var pular = { 3: "Não uso cartão", 4: "Não tenho parcelas", 6: "Agora não" }[n];
    if (pular){ var pb = el("button", "link", pular); pb.type = "button"; pb.id = "aPular"; pe.appendChild(pb); }
    pe.hidden = n === 1; box.appendChild(pe);
    volta.onclick = function(){ irTela(Math.max(1, n - 1)); };
    if (pular) pb.onclick = function(){
      if (n === 3){ r.semCartao = true; } if (n === 4){ r.semParcela = true; } if (n === 6){ r.guardar = ""; }
      irTela(n + 1);
    };
    seguir.onclick = function(){
      if (!telaValida(n, r)){ mostrarFalta(true); return; }
      if (n === 3) r.semCartao = false; if (n === 4) r.semParcela = false;
      if (n === 8){ M.concluirApresentacao(S, paraMotor(r), hojeISO()); salvar(); pagina = "inicio"; ir("inicio"); toast("Pronto! Este é o seu painel."); return; }
      irTela(n + 1);
    };
    ({ 1: tela1, 2: tela2, 3: tela3, 4: tela4, 5: tela5, 6: tela6, 7: tela7, 8: tela8 })[n](corpo, r);
    atualizarPe();
  };
  function titulo(corpo, t, s){ corpo.appendChild(el("h1", "apres-h", t)); if (s) corpo.appendChild(el("p", "apres-s", s)); }

  function tela1(c){
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
    var inst = el("div", "instalar"); inst.id = "aInstalar"; inst.hidden = !ios || instalarVisto;
    inst.appendChild(el("h1", "apres-h", "Primeiro, coloque o painel na Tela de Início"));
    var ol = el("ol", "passos");
    ["Toque no botão Compartilhar do Safari (o quadrado com a seta para cima).", "Role e escolha “Adicionar à Tela de Início”.", "Toque em Adicionar. Depois abra o Painel Casa pelo ícone novo."]
      .forEach(function(t){ ol.appendChild(el("li", null, t)); });
    inst.appendChild(ol);
    inst.appendChild(el("p", "apres-s", "Assim ele funciona sem internet e seus dados ficam guardados no iPhone."));
    var seg = el("button", "link", "Continuar no Safari mesmo assim"); seg.type = "button"; seg.id = "aInstalarSeguir";
    seg.onclick = function(){ instalarVisto = true; TELAS.apres(); };
    inst.appendChild(seg); c.appendChild(inst);
    var bv = el("div", "boas-vindas"); bv.hidden = !inst.hidden;
    bv.appendChild(el("h1", "apres-h grande", "Vamos organizar as contas da casa"));
    bv.appendChild(el("p", "apres-s", "Leva uns 5 minutos. Tenha à mão as contas de água e luz e o app do banco."));
    bv.appendChild(el("p", "apres-s", "No fim você vê quanto pode gastar até o próximo salário, sem atrasar nenhuma conta."));
    var com = el("button", "btn bloco", "Começar"); com.type = "button"; com.id = "aComecar"; com.onclick = function(){ irTela(2); };
    var res = el("button", "link", "Já tenho uma cópia · restaurar"); res.type = "button"; res.id = "aRestaurar";
    res.onclick = function(){ var f = $("restaurarArq"); if (f) f.click(); };
    var pe = el("div", "apres-acoes"); pe.appendChild(com); pe.appendChild(res); bv.appendChild(pe);
    c.appendChild(bv);
  }
  function tela2(c, r){
    titulo(c, "Contas da casa", "Marque as que você paga. Depois informe o valor médio e o dia em que vence.");
    var ul = el("div", "itens");
    CASA.forEach(function(k){
      var x = r.casa[k[0]] || {}, on = !!x.on;
      var it = el("div", "item" + (on ? " on" : ""));
      var b = el("button", "item-tog"); b.type = "button"; b.setAttribute("data-casa", k[0]); b.setAttribute("aria-pressed", String(on));
      b.appendChild(el("span", "marca", on ? "✓" : "")); b.appendChild(el("span", "item-nome", k[1]));
      b.onclick = function(){ var y = r.casa[k[0]] = r.casa[k[0]] || {}; y.on = !y.on; salvar(); TELAS.apres(); if (y.on) try { $("casa-" + k[0] + "-valor").focus(); } catch (e) {} };
      it.appendChild(b);
      if (on){
        var d = el("div", "dois");
        d.appendChild(campo("Valor médio", "casa-" + k[0] + "-valor", x.valor, { ph: "0,00", set: function(v){ x.valor = v; } }));
        d.appendChild(campo("Vence no dia", "casa-" + k[0] + "-dia", x.dia, { modo: "numeric", ph: "10", set: function(v){ x.dia = v; } }));
        it.appendChild(d);
      }
      ul.appendChild(it);
    });
    r.outras.forEach(function(o, i){
      var it = el("div", "item on");
      it.appendChild(campo("Nome da conta", "outra-" + i + "-nome", o.nome, { modo: "text", ph: "Ex.: escola", set: function(v){ o.nome = v; } }));
      var d = el("div", "dois");
      d.appendChild(campo("Valor médio", "outra-" + i + "-valor", o.valor, { ph: "0,00", set: function(v){ o.valor = v; } }));
      d.appendChild(campo("Vence no dia", "outra-" + i + "-dia", o.dia, { modo: "numeric", ph: "10", set: function(v){ o.dia = v; } }));
      it.appendChild(d); ul.appendChild(it);
    });
    c.appendChild(ul);
    var mais = el("button", "link", "+ Outra conta"); mais.type = "button"; mais.id = "aOutraConta";
    mais.onclick = function(){ r.outras.push({}); salvar(); TELAS.apres(); }; c.appendChild(mais);
  }
  function repetivel(c, lista, prefixo, campos, rotuloMais, idMais){
    lista.forEach(function(o, i){
      var it = el("div", "item on");
      if (lista.length > 1) it.appendChild(el("p", "item-num", (i + 1) + "º"));
      campos.forEach(function(linha){
        var alvo = it; if (linha.length > 1){ alvo = el("div", "dois"); it.appendChild(alvo); }
        linha.forEach(function(f){ alvo.appendChild(campo(f[1], prefixo + "-" + i + "-" + f[0], o[f[2]], { modo: f[3] || "decimal", ph: f[4], set: function(v){ o[f[2]] = v; } })); });
      });
      c.appendChild(it);
    });
    var mais = el("button", "link", rotuloMais); mais.type = "button"; mais.id = idMais;
    mais.onclick = function(){ lista.push({}); salvar(); TELAS.apres(); }; c.appendChild(mais);
  }
  function tela3(c, r){
    titulo(c, "Cartões de crédito", "Um por vez. Use o valor da fatura deste mês, que aparece no app do cartão.");
    repetivel(c, r.cartoes, "cartao", [[["nome", "Qual cartão", "nome", "text", "Ex.: Nubank"]], [["valor", "Fatura deste mês", "valor", "decimal", "0,00"], ["dia", "Vence no dia", "dia", "numeric", "10"]], [["limite", "Limite (opcional)", "limite", "decimal", "0,00"]]], "+ Outro cartão", "aMaisCartao");
  }
  function tela4(c, r){
    titulo(c, "Parcelas", "Carnês e compras parceladas fora do cartão.");
    repetivel(c, r.parcelas, "parcela", [[["nome", "O que é", "nome", "text", "Ex.: geladeira"]], [["valor", "Valor da parcela", "valor", "decimal", "0,00"], ["dia", "Vence no dia", "dia", "numeric", "25"]], [["atual", "Parcela atual", "pAtual", "numeric", "4"], ["total", "De quantas", "pTotal", "numeric", "10"]]], "+ Outra parcela", "aMaisParcela");
  }
  function tela5(c, r){
    titulo(c, "Seu salário", "Quanto cai na conta, já com os descontos.");
    var seg = el("div", "seg"); seg.setAttribute("role", "group");
    [[1, "Uma vez no mês"], [2, "Duas vezes"]].forEach(function(v){
      var b = el("button", null, v[1]); b.type = "button"; b.setAttribute("data-vezes", String(v[0])); b.setAttribute("aria-pressed", String(r.vezes === v[0]));
      b.onclick = function(){ r.vezes = v[0]; while (r.pagamentos.length < r.vezes) r.pagamentos.push({ valor: "", modo: "fixo", dia: "20" }); salvar(); TELAS.apres(); };
      seg.appendChild(b);
    });
    c.appendChild(seg);
    r.pagamentos.slice(0, r.vezes).forEach(function(p, i){
      var it = el("div", "item on");
      if (r.vezes > 1) it.appendChild(el("p", "item-num", i === 0 ? "Primeiro pagamento" : "Segundo pagamento"));
      it.appendChild(campo("Valor que cai", "pag-" + i + "-valor", p.valor, { ph: "0,00", set: function(v){ p.valor = v; } }));
      var s2 = el("div", "seg"); s2.setAttribute("role", "group");
      [["util", "Dia útil"], ["fixo", "Dia fixo"]].forEach(function(m){
        var b = el("button", null, m[1]); b.type = "button"; b.setAttribute("data-pag", String(i)); b.setAttribute("data-modo", m[0]); b.setAttribute("aria-pressed", String(p.modo === m[0]));
        b.onclick = function(){ p.modo = m[0]; salvar(); TELAS.apres(); }; s2.appendChild(b);
      });
      it.appendChild(s2);
      it.appendChild(campo(p.modo === "util" ? "Qual dia útil (ex.: 5 = 5º dia útil)" : "Dia do mês", "pag-" + i + "-dia", p.dia, { modo: "numeric", ph: "5", set: function(v){ p.dia = v; } }));
      c.appendChild(it);
    });
    c.appendChild(el("p", "apres-s", "Se o dia fixo cair no fim de semana, o painel conta que o dinheiro entra na sexta antes."));
  }
  function tela6(c, r){
    titulo(c, "Quer guardar um valor todo mês?", "Ele sai do salário antes de tudo, como se fosse uma conta. O resto é o que você pode gastar.");
    c.appendChild(campo("Guardar por mês", "aGuardar", r.guardar, { ph: "0,00", set: function(v){ r.guardar = v; } }));
  }
  function tela7(c, r){
    titulo(c, "Quanto tem na conta hoje?", "Abra o app do banco e copie o saldo. Pode ser zero ou negativo.");
    c.appendChild(campo("Saldo de hoje", "aSaldo", r.saldo, { ph: "0,00", set: function(v){ r.saldo = v; } }));
    c.appendChild(el("p", "apres-s", "Faz extras às vezes? Você lança cada um quando receber, pelo botão +. Eles não entram nas previsões, só somam quando chegam."));
  }
  function tela8(c, r){
    titulo(c, "Seu mês", null);
    var res = el("div", "cartao resumo-apres"); res.id = "aResumo"; c.appendChild(res);
    var h = hojeISO(), m = paraMotor(r); m.jaPagas = [];
    var tmp = M.concluirApresentacao(M.novoEstado(), m, h), R = M.resumo(tmp, h);
    if (R.contas.length){
      c.appendChild(el("p", "apres-s", "Alguma destas já foi paga? Toque para marcar."));
      var chips = el("div", "chips-sel");
      R.contas.forEach(function(x, i){
        var chave = tmp.contas.indexOf(x.conta) + "@" + x.venc, on = r.jaPagas.indexOf(chave) >= 0;
        var b = el("button", null, (on ? "✓ " : "") + x.conta.nome + " · " + dataCurta(x.venc)); b.type = "button";
        b.setAttribute("data-japaga", String(i)); b.setAttribute("aria-pressed", String(on));
        b.onclick = function(){ var k = r.jaPagas.indexOf(chave); if (k >= 0) r.jaPagas.splice(k, 1); else r.jaPagas.push(chave); salvar(); TELAS.apres(); };
        chips.appendChild(b);
      });
      c.appendChild(chips);
    }
  }
  function resumoApres(){
    var box = $("aResumo"); if (!box) return;
    var h = hojeISO(), e = M.concluirApresentacao(M.novoEstado(), paraMotor(rasc()), h), R = M.resumo(e, h);
    box.textContent = "";
    var falta = R.livre < 0;
    box.appendChild(el("p", "rotulo", falta ? "Faltam até o salário de " + dataCurta(R.ciclo.proximo) : "Livre para gastar até " + dataCurta(R.ciclo.proximo)));
    box.appendChild(el("p", "valor-grande" + (falta ? " neg" : ""), brl(Math.abs(R.livre))));
    var abertas = R.contas.filter(function(x){ return x.sit.k !== "paga"; });
    box.appendChild(el("p", "nota", "Contas até lá: " + brl(abertas.reduce(function(s, x){ return s + x.valor; }, 0)) + " · saldo de hoje: " + brl(e.ciclo.saldoInicial)));
    var p = abertas[0];
    box.appendChild(el("p", "chip " + (falta ? "late" : "ok"), falta ? "Vai faltar até o salário" : "Fecha até o salário"));
    if (p) box.appendChild(el("p", "nota", "Próxima conta: " + p.conta.nome + ", " + dataCurta(p.venc) + "."));
  }

  /* ---------- virada de ciclo (salário caiu) ---------- */
  var faturasDigitadas = {};
  var NOMES_CAT = [["mercado", "Mercado"], ["transporte", "Transporte"], ["casa", "Casa"], ["outros", "Outros"]];
  TELAS.virada = function(h){
    var box = $("virada"), v = M.virar(S, h), rs = v.resumos;
    box.textContent = "";
    var cab = el("header", "virada-cab");
    cab.appendChild(el("h1", "apres-h", "Salário caiu!"));
    cab.appendChild(el("p", "apres-s", "Começa um ciclo novo hoje, " + dataCurta(v.estado.ciclo.inicio) + "."));
    box.appendChild(cab);
    var res = el("div", "virada-res"); res.id = "vResumo"; box.appendChild(res);
    function bloco(titulo, sobra, gasto, extras, cat){
      var c = el("section", "cartao ciclo-bloco");
      c.appendChild(el("p", "rotulo", titulo));
      c.appendChild(el("p", "valor-grande medio" + (sobra < 0 ? " neg" : ""), (sobra < 0 ? "Faltou " : "Sobrou ") + brl(Math.abs(sobra))));
      c.appendChild(el("p", "nota", "Dia a dia: " + brl(gasto) + (extras ? " · extras: +" + brl(extras) : "")));
      var ul = el("ul", "lista cats-res");
      NOMES_CAT.forEach(function(k){ if (!cat[k[0]]) return; var li = el("li"); li.setAttribute("data-vcat", k[0]);
        li.appendChild(el("span", "nome", k[1])); li.appendChild(el("span", "val", brl(cat[k[0]]))); ul.appendChild(li); });
      if (ul.children.length) c.appendChild(ul);
      res.appendChild(c);
    }
    if (rs.length > 2){
      var tot = { mercado: 0, transporte: 0, casa: 0, outros: 0 }, g = 0, x = 0;
      rs.forEach(function(r){ g += r.gasto; x += r.extras; for (var k in tot) tot[k] += r.porCategoria[k]; });
      bloco("Últimos " + rs.length + " ciclos (" + dataCurta(rs[0].inicio) + " a " + dataCurta(rs[rs.length - 1].fim) + ")", rs[rs.length - 1].sobra, g, x, tot);
    } else rs.forEach(function(r){ bloco("Ciclo de " + dataCurta(r.inicio) + " a " + dataCurta(r.fim), r.sobra, r.gasto, r.extras, r.porCategoria); });

    var cartoes = M.cartoesParaFatura(S, h);
    if (cartoes.length){
      var cf = el("section", "cartao");
      cf.appendChild(el("h2", "cab-h", cartoes.length === 1 ? "A fatura do " + cartoes[0].nome + " fechou. Qual o valor?" : "As faturas fecharam. Quais os valores?"));
      cartoes.forEach(function(c){
        var l = el("label", "campo"); l.appendChild(document.createTextNode(c.nome + " · vence dia " + c.dia));
        var i = el("input"); i.setAttribute("inputmode", "decimal"); i.setAttribute("data-fatura", c.id); i.autocomplete = "off";
        i.value = faturasDigitadas[c.id] != null ? faturasDigitadas[c.id] : String(c.valor).replace(".", ",");
        i.addEventListener("input", function(){ faturasDigitadas[c.id] = i.value; });
        l.appendChild(i); cf.appendChild(l);
      });
      box.appendChild(cf);
    }
    var cp = el("div", "cartao lembrete"); cp.id = "vCopia";
    cp.appendChild(el("p", null, "Faça a cópia do mês. Leva 5 segundos e protege seus dados."));
    var bc = el("button", "btn sec pequeno", "Fazer cópia"); bc.type = "button"; bc.setAttribute("data-acao", "copia"); cp.appendChild(bc);
    box.appendChild(cp);
    var go = el("button", "btn bloco", "Começar novo ciclo"); go.type = "button"; go.id = "vComecar";
    go.onclick = function(){
      var fat = {}; box.querySelectorAll("[data-fatura]").forEach(function(i){ var n = M.lerValor(i.value); if (n > 0) fat[i.getAttribute("data-fatura")] = n; });
      S = M.virar(S, hojeISO(), fat).estado; faturasDigitadas = {}; salvar(); pagina = "inicio"; ir("inicio"); toast("Ciclo novo começou");
    };
    var pe = el("div", "apres-pe"); pe.appendChild(go); box.appendChild(pe);
  };

  /* ---------- ajustes ---------- */
  function linhaAjuste(rotulo, valor){ var li = el("li"); li.appendChild(el("span", "nome", rotulo)); li.appendChild(el("span", "val", valor)); return li; }
  function campoBotao(rotulo, idIn, valor, idBt, txtBt){
    var w = el("div", "campo-botao");
    var l = el("label", "campo"); l.appendChild(document.createTextNode(rotulo));
    var i = el("input"); i.id = idIn; i.setAttribute("inputmode", "decimal"); i.autocomplete = "off"; i.value = valor; i.placeholder = "0,00"; l.appendChild(i);
    var b = el("button", "btn sec", txtBt); b.type = "button"; b.id = idBt;
    w.appendChild(l); w.appendChild(b); return w;
  }
  function textoPag(p){ return brl(p.valor) + " · " + (p.modo === "util" ? p.dia + "º dia útil" : "dia " + p.dia); }
  TELAS.ajustes = function(R, h){
    var pg = $("pg-ajustes"); pg.textContent = "";
    var c1 = el("section", "cartao"); c1.appendChild(el("h2", "cab-h", "Salário e guardar"));
    var ul = el("ul", "lista"); S.pagamentos.forEach(function(p, i){ ul.appendChild(linhaAjuste(S.pagamentos.length > 1 ? (i + 1) + "º pagamento" : "Salário", textoPag(p))); });
    c1.appendChild(ul);
    var be = el("button", "btn sec pequeno", "Editar salário"); be.type = "button"; be.id = "salarioEditar"; c1.appendChild(be);
    c1.appendChild(campoBotao("Guardar por mês", "guardarValor", S.guardar ? String(S.guardar).replace(".", ",") : "", "guardarSalvar", "Salvar"));
    pg.appendChild(c1);

    var c2 = el("section", "cartao"); c2.appendChild(el("h2", "cab-h", "O saldo do banco não bate?"));
    c2.appendChild(el("p", "nota", "Pelo que foi lançado, o painel acha que você tem " + brl(R.saldoEstimado) + " na conta. Digite o saldo real e ele corrige o livre para gastar."));
    c2.appendChild(campoBotao("Saldo real hoje", "saldoReal", "", "saldoAjustar", "Ajustar"));
    pg.appendChild(c2);

    var c3 = el("section", "cartao"); c3.appendChild(el("h2", "cab-h", "Cópia de segurança"));
    c3.appendChild(el("p", "nota", "Seus dados ficam só neste aparelho. A cópia é um arquivo que você guarda no WhatsApp, em Arquivos ou no Drive." +
      (S.ultimaCopia ? " Última cópia: " + dataCurta(S.ultimaCopia) + "." : " Você ainda não fez nenhuma.")));
    var ac = el("div", "dois");
    var bf = el("button", "btn", "Fazer cópia"); bf.type = "button"; bf.id = "fazerCopia";
    var br = el("button", "btn sec", "Restaurar"); br.type = "button"; br.id = "restaurarBtn";
    ac.appendChild(bf); ac.appendChild(br); c3.appendChild(ac); pg.appendChild(c3);

    var c4 = el("section", "cartao"); c4.appendChild(el("h2", "cab-h", "Começar do zero"));
    c4.appendChild(el("p", "nota", "Apaga tudo e abre a apresentação de novo. Faça uma cópia antes."));
    var rf = el("button", "btn perigo", "Refazer apresentação"); rf.type = "button"; rf.id = "refazer"; c4.appendChild(rf); pg.appendChild(c4);

    var sb = el("p", "nota centro sobre"); sb.id = "sobre";
    sb.textContent = "Painel Casa · versão " + (window.PAINEL_VERSAO || "dev") + " · Seus dados ficam só neste aparelho.";
    pg.appendChild(sb);
  };
  function fazerCopia(){
    var h = hojeISO(), nome = "painel-casa-" + h + ".json", txt = JSON.stringify(S, null, 1);
    function feito(){ S.ultimaCopia = h; salvar(); render(); toast("Cópia pronta: " + nome); }
    var arq = null;
    try { arq = new File([txt], nome, { type: "application/json" }); } catch (e) {}
    if (arq && navigator.canShare && navigator.share && navigator.canShare({ files: [arq] })){
      navigator.share({ files: [arq], title: "Cópia do Painel Casa" }).then(feito, function(){});
      return;
    }
    var url = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
    var a = document.createElement("a"); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
    feito();
  }
  function restaurar(ev){
    var f = ev.target.files && ev.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function(){
      var o = null; try { o = JSON.parse(rd.result); } catch (e) {}
      var v = M.validarCopia(o);
      if (!v.ok){ toast(v.erro); return; }
      S = v.estado; salvar(); pagina = "inicio"; ir("inicio"); toast("Cópia restaurada");
    };
    rd.readAsText(f);
    ev.target.value = "";
  }
  function abrirSalario(){
    var box = $("salCampos"); box.textContent = "";
    var tmp = S.pagamentos.map(function(p){ return { valor: String(p.valor).replace(".", ","), modo: p.modo, dia: String(p.dia) }; });
    tmp.forEach(function(p, i){
      var it = el("div", "item on");
      if (tmp.length > 1) it.appendChild(el("p", "item-num", (i + 1) + "º pagamento"));
      it.appendChild(campo("Valor que cai", "sal-" + i + "-valor", p.valor, { ph: "0,00", set: function(v){ p.valor = v; } }));
      var s2 = el("div", "seg");
      [["util", "Dia útil"], ["fixo", "Dia fixo"]].forEach(function(m){
        var b = el("button", null, m[1]); b.type = "button"; b.setAttribute("aria-pressed", String(p.modo === m[0]));
        b.onclick = function(){ p.modo = m[0]; s2.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); }); };
        s2.appendChild(b);
      });
      it.appendChild(s2);
      it.appendChild(campo("Dia", "sal-" + i + "-dia", p.dia, { modo: "numeric", set: function(v){ p.dia = v; } }));
      box.appendChild(it);
    });
    $("salSalvar").onclick = function(){
      if (!tmp.every(function(p){ return M.lerValor(p.valor) > 0 && diaOk(p.dia); })){ toast("Preencha valor e dia"); return; }
      M.trocarPagamentos(S, tmp.map(function(p){ return { valor: M.lerValor(p.valor), modo: p.modo, dia: Math.round(M.lerValor(p.dia)) }; }), hojeISO());
      salvar(); $("folhaSalario").hidden = true; render(); toast("Salário salvo");
    };
    $("folhaSalario").hidden = false;
  }
  function cliqueAjustes(ev){
    var t = ev.target.closest("button"); if (!t) return;
    var h = hojeISO();
    if (t.id === "saldoAjustar"){
      var v = $("saldoReal").value; if (!M.temNumero(v)){ toast("Digite o saldo em números"); return; }
      var d = M.ajustarSaldo(S, v, h); salvar(); render();
      toast(d === 0 ? "O saldo já batia" : "Saldo ajustado: " + (d < 0 ? "−" : "+") + brl(Math.abs(d)));
    } else if (t.id === "guardarSalvar"){ S.guardar = Math.max(0, M.lerValor($("guardarValor").value)); salvar(); render(); toast("Guardar por mês salvo"); }
    else if (t.id === "salarioEditar") abrirSalario();
    else if (t.id === "fazerCopia") fazerCopia();
    else if (t.id === "restaurarBtn") $("restaurarArq").click();
    else if (t.id === "refazer"){
      if (!window.confirm("Apagar todos os dados e começar de novo?")) return;
      S = M.novoEstado(); salvar(); render();
    }
  }

  window.PainelCasa = {
    hojeISO: hojeISO, $: $, el: el, brl: brl, dias: dias, dataCurta: dataCurta, toast: toast, ir: ir, render: render,
    salvar: salvar, pagar: pagar, linhaConta: linhaConta, chipDe: chipDe,
    estado: function(){ return S; }, trocarEstado: function(n){ S = n; salvar(); pagina = "inicio"; ir("inicio"); }
  };

  /* ---------- app instalável: service worker só em https ou localhost ---------- */
  function registrarSW(){
    var ok = location.protocol === "https:" || location.hostname === "localhost";
    if (!ok || !("serviceWorker" in navigator)) return;
    var tinha = !!navigator.serviceWorker.controller;
    try {
      navigator.serviceWorker.register("sw.js").catch(function(){});
      navigator.serviceWorker.addEventListener("controllerchange", function(){ if (tinha) toast("Painel atualizado"); });
    } catch (e) {}
  }

  function iniciar(){
    S = carregar();
    ligar();
    ir("inicio");
    salvar();
    registrarSW();
  }
  window.PainelCasa.iniciar = iniciar;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ setTimeout(iniciar, 0); });
  else setTimeout(iniciar, 0);
})();
