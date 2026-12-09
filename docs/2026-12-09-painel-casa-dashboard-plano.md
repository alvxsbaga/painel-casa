# Tela inicial com gráficos e paleta Rosé e ameixa: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A tela inicial do Painel Casa ganha:

- três números no herói;
- o gráfico "A pagar por mês";
- a cor por tipo nas contas;
- a barra "Contas por tipo";
- os gastos por categoria.

O app inteiro passa para a paleta Rosé e ameixa.

**Architecture:**

- Todo cálculo novo fica no motor puro (`src/motor.js`):
  - `resumo()` ganha campos novos;
  - entra uma função nova, `projecao()`.
- A interface (`src/app.js` + `src/index.src.html` + `src/estilo.css`) só desenha o que o motor devolve.
- `build.py` junta tudo em `index.html` e `Painel_Casa.html`.

**Tech Stack:**

- HTML, CSS e JS puros (ES5, IIFE e UMD);
- testes com `node --test` e jsdom (`testes/abrir.js`);
- `npm test` roda `python build.py && node --test testes/`.

**Spec:** `docs/2026-12-09-painel-casa-dashboard-design.md` (ler junto). Contexto do produto: `PRODUCT.md`.

## Global Constraints

- **Branch:** trabalhar no ramo `dashboard`. Não publicar: a publicação no GitHub Pages só acontece com o "sim" do dono, fora deste plano.
- **Arquivos proibidos:** nunca tocar em `../app/`, `../Painel_Financeiro*.html`, `../servidor.py`, `../dados/` nem `../DESIGN.md`.
- **Dados reais:**
  - nenhum dado real em código, testes ou commits;
  - o teste "sem dados do dono" (`testes/fumaca.test.js`) continua passando.
- **Commits:** e-mail `alvxsbaga@users.noreply.github.com`, já configurado no repositório. Mensagem termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Modo live:**
  - o `index.html` é gerado;
  - o modo live do impeccable injeta um script nele, entre `<!-- impeccable-live-start -->` e `<!-- impeccable-live-end -->`;
  - antes da Task 1, rodar `sh ../.claude/skills/impeccable/scripts/impeccable live-server stop` e parar o `python -m http.server 8093`;
  - o build sobrescreve o `index.html` de qualquer jeito.
- **Status:**
  - vermelho, amarelo e verde só para atrasada, apertado e paga;
  - nenhuma cor de tipo usa esses tons.
- **Letra maior (PRODUCT.md):**
  - valores e rótulos de mês dos gráficos com no mínimo 13 px;
  - legendas com no mínimo 14 px;
  - nenhum texto abaixo de 12 px.
- **Contraste:**
  - texto com no mínimo 4,5:1;
  - barras e bolinhas com no mínimo 3:1 contra `--card`, no claro e no escuro.
- **Escrita:** falar simples, por "você", sem jargão. Os textos fixados neste plano são exatos.
- **Valores em dinheiro:**
  - sempre `M.brl()`, com nbsp depois de "R$" já aplicado pelo `brl` do app;
  - valores abreviados das barras com a regra da Task 4.

## Review Focus

1. **Valores guardados como texto** (`"1.200,50"`) em `conta.valor` ou `pagamentos[].valor` precisam somar igual a números. A `projecao` usa `lerValor`. Teste na Task 2.
2. **Pendente de uma conta que foi apagada:** a bolinha cai para "casa", sem erro no console. Teste na Task 5.
3. **Lançamento com `cat` nulo ou desconhecido:** entra em "Outros" nas categorias e não some. Teste na Task 1.
4. **Dois salários, com hoje no segundo ciclo do mês:**
   - o mês atual soma só o ciclo atual em diante;
   - o salário do mês continua sendo a soma dos dois.

   Teste na Task 2.
5. **Texto aumentado no iPhone:** com `html{font-size:150%}`, as 6 barras não estouram a largura de 390 px. Verificação visual na Task 6.

---

### Task 1: Motor: números do herói, contas por tipo e gastos por categoria

**Files:**
- Modify: `src/motor.js` (função `resumo`, linhas ~107-151)
- Test: `testes/painel.test.js` (novo)

**Interfaces:**
- Produces: `resumo(estado, hoje)` passa a devolver também:
  - `emAberto: number`: ocorrências do ciclo não pagas e fora de `jaPagas`, mais as pendentes abertas.
  - `em7: number`: a parte de `emAberto` com `venc <= somaDias(hoje, 6)`. As atrasadas entram.
  - `jaPago: number`: igual ao `pagasAgora` que já existe.
  - `porTipo: { casa: number, cartao: number, parcela: number }`: todas as ocorrências de `lista`, pagas ou não, sem pendentes. Tipo ausente ou desconhecido conta como `casa`.
  - `porCategoria: Array<{ cat: "mercado"|"transporte"|"casa"|"outros", valor: number }>`:
    - só as categorias com valor maior que zero;
    - em ordem decrescente de valor;
    - `cat` desconhecido ou nulo conta como `outros`.
- Também é exportado `NOMES_CATEGORIA = { mercado: "Mercado", transporte: "Transporte", casa: "Casa", outros: "Outros" }`.
- `virar` passa a usar `porCategoria` internamente, mantendo o formato de objeto que já grava em `resumos[].porCategoria`. Não mudar esse formato.

- [ ] **Step 1: Escrever o teste que falha** em `testes/painel.test.js`

```js
const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-09";

test("herói: em aberto, em 7 dias, já pago", () => {
  const R = M.resumo(ex(), H);
  assert.strictEqual(R.emAberto, 1910);
  assert.strictEqual(R.em7, 820);        // Nubank dia 10 + Luz dia 12
  assert.strictEqual(R.jaPago, 0);
  const e = ex(); M.marcarPaga(e, "nubank", H, { venc: "2026-12-10" });
  const R2 = M.resumo(e, H);
  assert.strictEqual(R2.emAberto, 1270); assert.strictEqual(R2.em7, 180); assert.strictEqual(R2.jaPago, 640);
});
test("herói: atrasada entra em 7 dias", () => {
  const R = M.resumo(ex(), "2026-12-18");
  assert.strictEqual(R.em7, 640 + 180 + 90 + 100); // atrasadas + Água 19 + Internet 20 (até 24/12)
});
test("contas por tipo", () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  e.contas.push({ id: "x", nome: "Gás", valor: 120, dia: 25, rec: "mensal" }); // sem tipo
  assert.deepStrictEqual(M.resumo(e, H).porTipo, { casa: 1390, cartao: 640, parcela: 210 });
});
test("gastos por categoria, maior primeiro, nulo vira Outros", () => {
  const e = ex();
  e.lanc.push({ id: "a", tipo: "gasto", valor: 180, cat: "mercado", data: "2026-12-07" });
  e.lanc.push({ id: "b", tipo: "gasto", valor: 45, cat: "transporte", data: "2026-12-08" });
  e.lanc.push({ id: "c", tipo: "gasto", valor: 60, cat: null, data: "2026-12-08" });
  e.lanc.push({ id: "d", tipo: "gasto", valor: 30, cat: "xyz", data: "2026-12-09" });
  e.lanc.push({ id: "f", tipo: "extra", valor: 500, cat: null, data: "2026-12-09" });
  assert.deepStrictEqual(M.resumo(e, H).porCategoria,
    [{ cat: "mercado", valor: 180 }, { cat: "outros", valor: 90 }, { cat: "transporte", valor: 45 }]);
  assert.deepStrictEqual(M.resumo(ex(), H).porCategoria, []);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test testes/painel.test.js`
Expected: FAIL (`R.emAberto` é `undefined`).

- [ ] **Step 3: Implementar** os campos novos em `resumo` e `NOMES_CATEGORIA` em `src/motor.js`.

Em `virar`, troque o objeto `cat` montado à mão por um reduce de `r.porCategoria` sobre `{ mercado:0, transporte:0, casa:0, outros:0 }`. Exporte `NOMES_CATEGORIA`.

- [ ] **Step 4: Rodar tudo**

Run: `npm test`
Expected: todos passam (116 antigos + 4 novos), sem falha em `virada.test.js`.

- [ ] **Step 5: Commit**

```bash
git add src/motor.js testes/painel.test.js
git commit -m "feat(motor): números do herói, contas por tipo e gastos por categoria"
```

---

### Task 2: Motor: `projecao` dos próximos meses

**Files:**
- Modify: `src/motor.js` (função nova `projecao` e export)
- Test: `testes/projecao.test.js` (novo)

**Interfaces:**
- Consumes:
  - `cicloEm(pagamentos, hoje)`, `contasDoCiclo(estado, ciclo)`, `resumo(estado, hoje)`;
  - `clone`, `lerValor`, `MESES`.
- Produces:
  - `projecao(estado, hoje, meses) -> Array<{ mes: "AAAA-MM", rotulo: "dez", nome: "dezembro", aPagar: number, salario: number, aperta: boolean }>`, com tamanho `meses` (o app usa 6);
  - devolve `[]` quando `estado.pagamentos` está vazio.
- Exportado também: `MESES_CURTOS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"]`.

**Algoritmo:**

1. Trabalhe num `clone(estado)`.
2. Parta do ciclo do estado: `cicloEm(e.pagamentos, e.ciclo.inicio)`. Avance com `cicloEm(e.pagamentos, c.proximo)`.
3. O mês de um ciclo é `c.inicio.slice(0, 7)`.
4. Junte os ciclos até completar `meses` meses distintos e pare no primeiro ciclo do mês seguinte ao último. Limite de segurança: 40 ciclos.
5. Ciclo atual:
   - `aPagar` = `resumo(estado, hoje).emAberto`, que já tira as pagas e as `jaPagas` e soma as pendentes;
   - os outros ciclos do mesmo mês entram com o total.
6. Ciclos seguintes: soma de `contasDoCiclo(e, c)`.
7. Depois de cada ciclo, inclusive o atual, avance o clone como faz `virar`:
   - conte as ocorrências por conta;
   - `parcelada`: `pAtual += ocorrências`;
   - `unica` que ocorreu: sai.
8. `salario` = soma de `lerValor(e.pagamentos[c.indice].valor)` dos ciclos do mês, contando todos os do mês, inclusive um ciclo anterior ao atual dentro do mesmo mês.
9. `aperta`:
   - mês 0: `resumo(estado, hoje).livre < 0`;
   - demais meses: `aPagar > salario`.

- [ ] **Step 1: Escrever o teste que falha** em `testes/projecao.test.js`

```js
const test = require("node:test"), assert = require("node:assert");
const M = require("../src/motor.js"), ex = require("./exemplo"), H = "2026-12-09";
const val = r => r.map(m => m.aPagar);

test("um salário: 6 meses, aluguel dia 5 oscila com o 5º dia útil", () => {
  const P = M.projecao(ex(), H, 6);
  assert.deepStrictEqual(P.map(m => m.mes), ["2026-12","2027-01","2027-02","2027-03","2027-04","2027-05"]);
  assert.deepStrictEqual(P.map(m => m.rotulo), ["dez","jan","fev","mar","abr","mai"]);
  assert.strictEqual(P[1].nome, "janeiro");
  assert.deepStrictEqual(val(P), [1910, 1010, 1910, 2810, 1910, 1910]);
  assert.deepStrictEqual(P.map(m => m.salario), [2400,2400,2400,2400,2400,2400]);
  assert.deepStrictEqual(P.map(m => m.aperta), [false,false,false,true,false,false]);
});
test("mês atual conta só o que falta pagar", () => {
  const e = ex(); M.marcarPaga(e, "nubank", H, { venc: "2026-12-10" });
  assert.strictEqual(M.projecao(e, H, 6)[0].aPagar, 1270);
});
test("parcela termina no meio da janela", () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [2120, 1220, 2120, 2810, 1910, 1910]);
});
test("conta única só uma vez; dia 31 em mês curto", () => {
  const e = ex();
  e.contas.push({ id: "u", nome: "IPVA", tipo: "casa", valor: 300, dia: 25, rec: "unica" });
  e.contas.push({ id: "t", nome: "Condomínio", tipo: "casa", valor: 50, dia: 31, rec: "mensal" });
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [2260, 1060, 1960, 2860, 1960, 1960]);
});
test("mês atual aperta quando o livre está negativo", () => {
  const e = ex.gastos(ex(), 700);
  assert.strictEqual(M.projecao(e, H, 6)[0].aperta, true);
});
test("valores em texto somam igual a números", () => {
  const e = ex(); e.contas.forEach(c => c.valor = String(c.valor).replace(".", ",")); e.pagamentos[0].valor = "2.400,00";
  assert.deepStrictEqual(val(M.projecao(e, H, 6)), [1910, 1010, 1910, 2810, 1910, 1910]);
  assert.strictEqual(M.projecao(e, H, 6)[0].salario, 2400);
});
test("dois salários: o mês soma os dois ciclos", () => {
  const pg = [{ valor: 1200, modo: "fixo", dia: 5 }, { valor: 1200, modo: "fixo", dia: 20 }];
  const e = ex({ pagamentos: pg, ciclo: { inicio: "2026-12-04", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, H, 6);
  assert.strictEqual(P.length, 6); assert.strictEqual(P[0].mes, "2026-12");
  assert.strictEqual(P[0].salario, 2400); assert.strictEqual(P[1].salario, 2400);
  assert.strictEqual(P[0].aPagar, 1910); // ciclo 04/12 em aberto (Aluguel 05/12, Nubank, Luz = 1720) + ciclo 18/12 inteiro (Água, Internet = 190)
});
test("dois salários, hoje no segundo ciclo do mês", () => {
  const pg = [{ valor: 1200, modo: "fixo", dia: 5 }, { valor: 1200, modo: "fixo", dia: 20 }];
  const e = ex({ pagamentos: pg, ciclo: { inicio: "2026-12-18", saldoInicial: 190, incluiSalario: true, jaPagas: [] } });
  const P = M.projecao(e, "2026-12-20", 6);
  assert.strictEqual(P[0].aPagar, 90 + 100); // só o ciclo 18/12 em diante (Aluguel caiu no ciclo 04/12)
  assert.strictEqual(P[0].salario, 2400);
});
test("sem salário, nada", () => {
  assert.deepStrictEqual(M.projecao(ex({ pagamentos: [] }), H, 6), []);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test testes/projecao.test.js`
Expected: FAIL (`M.projecao is not a function`).

- [ ] **Step 3: Implementar** `projecao` e `MESES_CURTOS` em `src/motor.js`, seguindo o algoritmo acima, e exportar.

Os valores dos testes foram conferidos com `cicloEm` e `contasDoCiclo`:

- ciclos de 2026-12-04 a 2026-12-17: Aluguel, Nubank e Luz;
- ciclos de 2026-12-18 a 2027-01-04: Água e Internet.

Se um número divergir, o erro está na implementação, não no teste.

- [ ] **Step 4: Rodar tudo**

Run: `npm test`
Expected: todos passam.

- [ ] **Step 5: Commit**

```bash
git add src/motor.js testes/projecao.test.js
git commit -m "feat(motor): projeção do que já está para pagar nos próximos meses"
```

---

### Task 3: Paleta Rosé e ameixa

**Files:**
- Modify: `src/estilo.css` (tokens linhas 2-20 e regras que usam `--btn`, `--ink` em barra, link e foco)
- Modify: `src/index.src.html:7` (`theme-color` claro)
- Modify: `manifest.webmanifest` (`background_color` e `theme_color`)
- Test: `testes/pwa.test.js` (acrescentar)

**Interfaces:**
- Produces: tokens CSS usados pelas Tasks 4 e 5:
  - `--acc` e `--acc-soft`;
  - `--acc-ink` (texto sobre `--acc`);
  - `--t-casa`, `--t-cartao`, `--t-parcela`;
  - `--t-parcela-borda`;
  - `--barra-mes`.

**Valores do claro**, fixados pelo spec:

| Token | Valor |
|---|---|
| `--bg` | `#FBF5F7` |
| `--acc` | `#C2417A` |
| `--acc-soft` | `#F8DCE8` |
| `--acc-ink` | `#FFFFFF` |
| `--t-casa` | `#C2417A` |
| `--t-cartao` | `#7A4FA0` |
| `--t-parcela` | `#E9B3CB` |
| `--barra-mes` | `#E9B3CB` |
| `--neg` | `#D4380F` (puxado para o laranja) |

- **`--card2`, `--fill` e `--line`:** tons rosados equivalentes aos atuais.
- **`--t-parcela-borda`:** `color-mix(in srgb, var(--t-cartao) 40%, transparent)`.
- **Escuro:** fica a cargo do construtor, com os contrastes das Global Constraints; anote os valores escolhidos no commit.
- **O que usa `--acc`:**
  - `.btn` (fundo `--acc`, texto `--acc-ink`);
  - `.barra i`, no estado normal;
  - `.link`;
  - o foco (`outline`);
  - o disco central das abas;
  - os itens selecionados da seg e das categorias.

  `.btn.sec`, `.btn.perigo` e `.btn.ok` continuam como estão.
- **`theme-color` claro:** `#FBF5F7`.

- [ ] **Step 1: Escrever o teste que falha** (acrescentar em `testes/pwa.test.js`)

```js
test("paleta Rosé e ameixa no arquivo gerado", () => {
  const html = require("./abrir").ler();
  for (const t of ["--acc:#C2417A", "--t-cartao:#7A4FA0", "--t-parcela:#E9B3CB", "--bg:#FBF5F7"]) assert.ok(html.includes(t), t);
  assert.match(html, /<meta name="theme-color" content="#FBF5F7" media="\(prefers-color-scheme: light\)">/);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `python build.py && node --test testes/pwa.test.js`
Expected: FAIL em `--acc:#C2417A`.

- [ ] **Step 3: Implementar** os tokens e as trocas de uso em `src/estilo.css`, o `theme-color` e o manifest.

- [ ] **Step 4: Conferir contraste.**

Rode um script no scratchpad que calcule a razão WCAG destes pares, no claro e no escuro:

- `--acc-ink`/`--acc`;
- `--ink`/`--bg`;
- `--ink2`/`--card`;
- `--card`/`--neg`;
- `--neg`/`--neg-soft`;
- `--t-casa`, `--t-cartao` e `--t-parcela-borda` contra `--card`.

Expected: texto com no mínimo 4,5 e gráficos com no mínimo 3, menos `--t-parcela`, que é compensado pela borda. Ajuste o escuro até passar.

- [ ] **Step 5: Rodar tudo**

Run: `npm test`
Expected: todos passam.

- [ ] **Step 6: Commit**

```bash
git add src/estilo.css src/index.src.html manifest.webmanifest testes/pwa.test.js index.html Painel_Casa.html sw.js
git commit -m "style: paleta Rosé e ameixa"
```

---

### Task 4: Herói com três números e o gráfico "A pagar por mês"

**Files:**
- Modify: `src/index.src.html`:
  - dentro de `#livre`, depois de `.linha-selo`;
  - uma seção nova logo depois de `#livre`.
- Modify: `src/app.js` (`renderInicio`, linhas 76-132)
- Modify: `src/estilo.css`
- Test: `testes/painel-ui.test.js` (novo)

**Interfaces:**
- Consumes:
  - `R.emAberto`, `R.em7`, `R.jaPago` (Task 1);
  - `M.projecao(S, h, 6)` (Task 2);
  - os tokens `--acc`, `--barra-mes` e `--warn-fill` (Task 3).
- Produces: a marcação, com ids que os testes usam:
  - os números: `#nAberto`, `#n7`, `#nPago`;
  - a seção: `#meses`;
  - o resumo à direita do título: `#mesesResumo`;
  - a lista de barras: `#mesesBarras`, com um `.mes` por mês. Cada `.mes` tem:
    - `role="img"` e `aria-label`;
    - um `.mes-v` com o valor abreviado;
    - um `i` com a barra;
    - um `.mes-r` com o rótulo;
    - a classe `.agora` no índice 0 e `.aperta` quando `aperta` for verdadeiro.

**Textos exatos:**

- **Rótulos dos números:** "Em aberto", "Em 7 dias", "Já pago".
- **Título da seção:** `<h2>A pagar por mês</h2>`.
- **`#mesesResumo`:**
  - nenhum mês aperta: "todos os meses fecham";
  - um aperta: "`<rotulo>` aperta" (por exemplo "mar aperta");
  - N apertam: "N meses apertam". Esse texto ganha a classe `aviso` (cor `--warn`).
- **Valor abreviado (`abreviar(n)` em `app.js`):**
  - abaixo de 1000: o número inteiro arredondado ("850");
  - a partir de 1000: uma casa decimal com vírgula e "k" ("1,9k"; "2k" quando a casa decimal for 0).
- **`aria-label`:** `"<nome>: R$ X a pagar, cabe no salário"` ou `"<nome>: R$ X a pagar, passa do salário em R$ Y"`. Use `nome` capitalizado e `M.brl` para os valores.
- **Barra:** altura = `max(2, aPagar / maior * 56)` px. A cor vem por classe: `.agora` usa `--acc`, as outras `--barra-mes`, e `.aperta` usa `--warn-fill`.
- **Sem projeção:** quando `projecao` devolve `[]`, `#meses` fica com `hidden`.
- **Tamanhos:** `.mes-v` e `.mes-r` com no mínimo 13 px.

- [ ] **Step 1: Escrever o teste que falha** em `testes/painel-ui.test.js`

```js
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
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `python build.py && node --test testes/painel-ui.test.js`
Expected: FAIL (`#nAberto` é `null`).

- [ ] **Step 3: Implementar** a marcação, `abreviar(n: number) -> string` e o desenho em `renderInicio`, mais o CSS.

O espaçamento é `.st`-like, como no rascunho aprovado: três colunas iguais, rótulo em cima em `--ink2` e valor embaixo em negrito.

- [ ] **Step 4: Rodar tudo**

Run: `npm test`
Expected: todos passam, inclusive `inicio.test.js`.

- [ ] **Step 5: Commit**

```bash
git add src/ testes/painel-ui.test.js index.html Painel_Casa.html sw.js
git commit -m "feat: herói com três números e gráfico a pagar por mês"
```

---

### Task 5: Cor por tipo nas contas, barra "Contas por tipo" e gastos por categoria

**Files:**
- Modify: `src/app.js` (`linhaConta`, linhas 141-154, e `renderInicio`)
- Modify: `src/index.src.html` (duas seções novas depois da seção "Contas fixas", antes de `#terminando`)
- Modify: `src/estilo.css`
- Test: `testes/painel-ui.test.js` (acrescentar)

**Interfaces:**
- Consumes:
  - `R.porTipo`, `R.porCategoria` e `M.NOMES_CATEGORIA` (Task 1);
  - os tokens `--t-*` (Task 3).
- Produces:
  - **Bolinha:** `linhaConta` põe `<span class="ponto t-<tipo>" aria-hidden="true">` antes do nome.
    - O tipo vem de `x.conta.tipo`.
    - Pendente: procura `S.contas` por `id === x.conta.id`; não achou, vale `casa`.
    - Tipo ausente vale `casa`.
  - **Contas por tipo:** seção `#tipos` com:
    - `#tiposTotal`, a soma em `M.brl`;
    - `#tiposBarra`, com um `i.t-<tipo>` por tipo com valor > 0, cada um com `style.flex = valor`;
    - `#tiposLeg`, com um `li` por tipo > 0, no texto "Casa R$ 1.270" e com bolinha.
    - A ordem é casa, cartão, parcela, e os nomes são "Casa", "Cartão", "Parcelas".
  - **Gastos por categoria:** seção `#cats`. O título é `<h2>Gastos do ciclo</h2>`, e ela tem:
    - `#catsTotal`;
    - `#catsLista`, com um `li` por item de `porCategoria`, contendo nome, valor e `i` com `style.width` = `valor/maior*100 + "%"`.
  - `#tipos` some sem contas no ciclo, e `#cats` some sem gastos.
  - **Tamanhos:** as legendas e os nomes ficam com no mínimo 14 px.

- [ ] **Step 1: Escrever o teste que falha** (acrescentar em `testes/painel-ui.test.js`)

```js
test("bolinha com a cor do tipo, também na página Contas", async () => {
  const e = ex(); e.contas.push({ id: "gel", nome: "Geladeira", tipo: "parcela", valor: 210, dia: 15, rec: "parcelada", pAtual: 4, pTotal: 6 });
  const p = await abrir({ hoje: H, estado: e });
  const ponto = id => p.q(`#fixasLista [data-conta="${id}"] .ponto`).className;
  assert.strictEqual(ponto("luz"), "ponto t-casa");
  assert.strictEqual(ponto("nubank"), "ponto t-cartao");
  assert.strictEqual(ponto("gel"), "ponto t-parcela");
  await p.clicar('[data-ir="contas"]');
  assert.ok(p.q('#pg-contas [data-conta="nubank"] .ponto.t-cartao'));
});
test("pendente de conta apagada usa casa, sem erro", async () => {
  const e = ex(); e.pendentes = [{ contaId: "sumiu", nome: "Gás", valor: 120, venc: "2026-12-01", paga: null }];
  const p = await abrir({ hoje: H, estado: e });
  assert.deepStrictEqual(p.erros, []);
  assert.strictEqual(p.q('#fixasLista [data-conta="sumiu"] .ponto').className, "ponto t-casa");
});
test("contas por tipo", async () => {
  const p = await abrir({ hoje: H, estado: ex() });
  assert.strictEqual(p.txt("#tiposTotal"), "R$ 1.910");
  assert.deepStrictEqual([...p.d.querySelectorAll("#tiposBarra i")].map(i => i.className), ["t-casa", "t-cartao"]);
  assert.deepStrictEqual([...p.d.querySelectorAll("#tiposLeg li")].map(l => l.textContent.replace(/ /g, " ").trim()), ["Casa R$ 1.270", "Cartão R$ 640"]);
});
test("gastos do ciclo por categoria e cartões vazios somem", async () => {
  const vazio = await abrir({ hoje: H, estado: ex({ contas: [] }) });
  assert.ok(!visivel(vazio, "#tipos")); assert.ok(!visivel(vazio, "#cats"));
  const e = ex();
  e.lanc.push({ id: "a", tipo: "gasto", valor: 180, cat: "mercado", data: "2026-12-07" });
  e.lanc.push({ id: "b", tipo: "gasto", valor: 45, cat: "transporte", data: "2026-12-08" });
  const p = await abrir({ hoje: H, estado: e });
  assert.strictEqual(p.txt("#catsTotal"), "R$ 225");
  const li = [...p.d.querySelectorAll("#catsLista li")];
  assert.deepStrictEqual(li.map(l => l.querySelector(".nome").textContent), ["Mercado", "Transporte"]);
  assert.strictEqual(li[0].querySelector("i").style.width, "100%");
  assert.strictEqual(li[1].querySelector("i").style.width, "25%");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `python build.py && node --test testes/painel-ui.test.js`
Expected: FAIL (`.ponto` é `null`).

- [ ] **Step 3: Implementar** a bolinha em `linhaConta`, as duas seções e o CSS.

As regras de CSS:

- `.ponto`: 8 px, redonda, `flex:none`.
- `.t-parcela`: com `box-shadow: inset 0 0 0 1px var(--t-parcela-borda)`.
- Os trechos `#tiposBarra i` seguem o mesmo esquema de cor.

- [ ] **Step 4: Rodar tudo**

Run: `npm test`
Expected: todos passam, inclusive `contas-ui.test.js`.

- [ ] **Step 5: Commit**

```bash
git add src/ testes/painel-ui.test.js index.html Painel_Casa.html sw.js
git commit -m "feat: cor por tipo nas contas, contas por tipo e gastos por categoria"
```

---

### Task 6: Conferência visual e acabamento

**Files:**
- Modify: só `src/estilo.css` ou `src/app.js`, se a conferência mostrar defeito.
- Capturas no scratchpad, fora do repositório.

- [ ] **Step 1: Gerar capturas** da tela inicial com o estado de exemplo mais a parcela Geladeira e três gastos.

Gerar quatro capturas, a 390 px de largura:

- claro;
- escuro;
- claro com `html{font-size:150%}`;
- página Contas no claro.

Use `sh ../.claude/skills/impeccable/scripts/impeccable shot` sobre um servidor local, como `python -m http.server`, abrindo uma página de semente no scratchpad que grave o estado no `localStorage`. Alternativa: o mesmo esquema de iframe de 390 px usado no projeto anterior.

Expected:

- nada se sobrepõe nem estoura a largura;
- as 6 barras cabem com texto a 150%;
- o rosa da conta de casa e o vermelho da atrasada se distinguem lado a lado. Para conferir isso, marque uma captura com uma conta atrasada usando hoje = `2026-12-18`.

- [ ] **Step 2: Rodar o detector** `sh ../.claude/skills/impeccable/scripts/impeccable detect --json index.html`

Expected: nenhum achado de contraste nem de texto pequeno nas partes novas. Corrija o que for real.

- [ ] **Step 3: Rodar tudo**

Run: `npm test`
Expected: todos passam.

- [ ] **Step 4: Commit** (só se houve correção)

```bash
git add src/ index.html Painel_Casa.html sw.js
git commit -m "style: acertos da conferência visual da tela inicial"
```

- [ ] **Step 5: Mostrar ao dono** as capturas claro, escuro e 150% e perguntar se pode publicar. Não publicar sem o "sim".
