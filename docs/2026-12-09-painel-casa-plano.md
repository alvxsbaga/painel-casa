# Painel Casa: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir o Painel Casa, um app de uma página, offline e instalável no iPhone, que mostra a uma pessoa assalariada quanto ela ainda pode gastar até o próximo salário sem atrasar contas.

**Architecture:** O código-fonte fica em arquivos pequenos dentro de `src/`. O `build.py` junta tudo num `index.html` de arquivo único (CSS, fontes e JS embutidos) e numa cópia `Painel_Casa.html`. O app tem duas partes:
- `src/motor.js`: as regras de dinheiro, datas e ciclos, sem DOM, testáveis em Node.
- `src/app.js`: as telas, que só leem e chamam o motor.

O estado é um objeto JSON guardado no localStorage, na chave `painelCasa`.

**Tech Stack:** HTML, CSS e JavaScript puro (ES2017, sem framework). Python 3 para o build. Node 26 (`node --test`) e jsdom para os testes. Service worker e manifest para o app instalável. GitHub Pages para hospedar.

**Spec:** `painel-casa/docs/2026-12-09-painel-casa-design.md`. Leia junto com este plano: as telas e os textos vêm de lá.

## Global Constraints
- Não alterar nada fora de `panilha/painel-casa/`. Em especial: `app/`, `Painel_Financeiro*.html`, `servidor.py`, `dados/`.
- Nenhum dado real do dono no app nem no repositório. A lista de nomes proibidos vem de `../app/index.html` (ver Task 1).
- Textos em português do Brasil. Valores em R$: inteiros na tela (`R$ 1.720`) e com centavos só no campo digitado.
- Chave de armazenamento: `painelCasa`. Marca da cópia: `{"app": "painel-casa", "v": 1, ...}`.
- Sem multa, juros, empréstimos, simuladores, cor de banco, "começa em" ou observação em lugar nenhum.
- Navegação: **Início**, **+** e **Contas**, com Ajustes num ícone no topo.
- Categorias de gasto, nesta ordem: `mercado` 🛒 Mercado, `transporte` 🚌 Transporte, `casa` 🏠 Casa, `outros` • Outros. Mercado vem selecionado.
- Ritmo: tolerância de 10 pontos percentuais. Lembrete de cópia depois de 35 dias.
- Salário em dia fixo que cai em sábado ou domingo entra na sexta anterior. O 5º dia útil conta de segunda a sexta, sem feriados.
- Corpo de texto com no mínimo 15px. Tokens de cor e tipografia copiados do DESIGN.md e do `:root` de `../app/index.html` (claro e escuro, que segue o sistema).
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Ciclo que atravessa a virada do ano ou fevereiro** (salário em 5/12 → 7/1; dia 31 em fevereiro): as datas e os dias restantes têm que bater. O teste fica na Task 2.
2. **App fechado por 2 ou mais ciclos** e aberto depois: as viradas acontecem todas, em ordem, sem somar o salário duas vezes e sem perder conta atrasada. O teste fica na Task 5.
3. **Valores digitados no jeito brasileiro**: `1.200` (mil e duzentos), `57,90`, `R$ 2.400,00`, vazio, saldo negativo `-150`. Nunca podem virar `1,2` ou `NaN`. O teste fica na Task 3.
4. **Conta não paga quando o ciclo vira**: continua aparecendo como "Atrasada há N dias" no ciclo novo e não desconta o livre de novo. O teste fica na Task 5.
5. **Apresentação interrompida e retomada; cópia corrompida ou de outro app; localStorage cheio ou bloqueado**: a apresentação retoma na tela certa, a restauração recusa com mensagem clara e o app avisa "Não consegui salvar". Os testes ficam nas Tasks 10 e 12.

---

## Estrutura de arquivos

```
painel-casa/
  build.py                  junta src/ → index.html e Painel_Casa.html
  package.json              devDependency jsdom; script "test"
  .gitignore                node_modules/
  index.html                GERADO (é o que o GitHub Pages serve)
  Painel_Casa.html          GERADO (cópia para abrir no PC)
  manifest.webmanifest  sw.js  icone-180.png  icone-512.png
  src/
    index.src.html          esqueleto com os marcadores /*FONTES*/ /*CSS*/ /*MOTOR*/ /*APP*/
    fontes.css              @font-face embutida (copiada uma vez do painel atual)
    estilo.css              tokens + componentes
    motor.js                regras (datas, ciclo, dinheiro, virada, estado)
    app.js                  telas e eventos
  testes/
    abrir.js                utilitário: carrega index.html no jsdom com data fixa
    proibidos.js            lista de nomes reais do dono (lida de ../app/index.html)
    *.test.js
  docs/
```

**Interface entre o motor e o app:** `motor.js` termina com
`(function(root, M){ if (typeof module === "object") module.exports = M; else root.Motor = M; })(this, {...})`.
O app usa `Motor.x`. Os testes de motor usam `require("../src/motor.js")`.

**Datas:** sempre strings ISO `"AAAA-MM-DD"` no estado e no motor, nunca objetos `Date`. Contas de data usam UTC ao meio-dia por dentro, para não sofrer com fuso. O app obtém "hoje" por `hojeISO()`, que devolve `window.PAINEL_HOJE` se existir ou, se não, a data local.

**Forma do estado (v1):**
```js
{
  app: "painel-casa", v: 1,
  apresentacao: { feita: false, tela: 1, rascunho: {} },
  pagamentos: [ { valor: 2400, modo: "util" | "fixo", dia: 5 } ],  // 1 ou 2 itens; o primeiro é o principal
  guardar: 0,
  contas: [ { id, nome, tipo: "casa" | "cartao" | "parcela", valor, dia, rec: "mensal" | "parcelada" | "unica",
              pAtual, pTotal, limite, paga: "AAAA-MM-DD" | null } ],      // paga = início do ciclo em que foi paga
  pendentes: [ { contaId, nome, valor, venc } ],                           // não pagas de ciclos anteriores
  ciclo: { inicio, saldoInicial, incluiSalario: bool, jaPagas: [ids], medirDe },
  lanc: [ { id, tipo: "gasto" | "extra" | "ajuste", valor, cat, desc, data } ],
  ultimaCopia: "AAAA-MM-DD" | null
}
```

---

### Task 1: Esqueleto, build e teste de fumaça

**Files:**
- Create: `painel-casa/build.py`, `package.json`, `.gitignore`, `src/index.src.html`, `src/fontes.css`, `src/estilo.css` (só os tokens), `src/motor.js` (só o invólucro), `src/app.js` (só `hojeISO` e uma tela "Carregando"), `testes/abrir.js`, `testes/proibidos.js`, `testes/fumaca.test.js`

**Interfaces:**
- Produces: `python build.py` gera `index.html` e `Painel_Casa.html` (mesmo conteúdo). `abrir({hoje, estado}) -> Promise<{w, d, erros, salvo()}>`: monta o jsdom com `runScripts: "dangerously"`, `url: "https://teste.local/"`, define `window.PAINEL_HOJE = hoje`, coloca `estado` em `localStorage.painelCasa` antes de rodar, e `salvo()` devolve o JSON atual do localStorage. `proibidos() -> string[]`: os `nome` e as `nota` das contas do `<script id="state">` de `../app/index.html`, tirando os nomes genéricos `["Nubank", "Água", "Luz", "Internet", "Aluguel"]`.

- [ ] **Step 1:** Rodar `git init` em `painel-casa/`. Configurar só neste repositório: `git config user.name "alvxsbaga"` e `git config user.email "alvxsbaga@users.noreply.github.com"`. Criar o `.gitignore` com `node_modules/`.
- [ ] **Step 2:** Copiar o bloco `<style id="fonts">…</style>` da linha 3 de `../app/index.html` para `src/fontes.css`, sem as tags. Copiar os tokens `:root` claro e escuro (linhas 5–30 de `../app/index.html`) para `src/estilo.css`.
- [ ] **Step 3:** Escrever `testes/fumaca.test.js`:
  - `abre sem erros`: `erros.length === 0` e `d.title === "Painel Casa"`.
  - `sem dados do dono`: para cada `p` de `proibidos()`, `!html.includes(p)`, sobre o texto dos dois arquivos gerados.
  - `arquivos gerados iguais`: `index.html === Painel_Casa.html`.
- [ ] **Step 4:** Rodar `npm install` e depois `npm test`. Esperado: FALHA (`index.html` não existe).
- [ ] **Step 5:** Implementar `build.py`. Ele lê `src/index.src.html` e troca cada marcador pelo conteúdo do arquivo correspondente, sem minificar. Escreve os dois arquivos em UTF-8 e imprime `ok: N bytes`. No `index.src.html` vão `<html lang="pt-BR">`, `<title>Painel Casa</title>`, o viewport com `viewport-fit=cover`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `theme-color` e o link do manifest.
- [ ] **Step 6:** Rodar `npm test` (script: `python build.py && node --test testes/`). Esperado: PASS.
- [ ] **Step 7:** Commit `chore: esqueleto do Painel Casa com build e teste de fumaça`.

### Task 2: Datas, salário e ciclo

**Files:** Modify `src/motor.js`. Test `testes/ciclo.test.js`.

**Interfaces:**
- Produces: `somaDias(iso, n) -> iso`, `diasEntre(a, b) -> int` (b − a), `diaSemana(iso) -> 0..6`, `dataPagamento(pag, ano, mes1a12) -> iso`, `cicloEm(pagamentos, hojeISO) -> {inicio, fim, proximo, indice}`. O `inicio` é a data do último pagamento ≤ hoje, `proximo` é a data do pagamento seguinte, `fim = somaDias(proximo, -1)` e `indice` é qual pagamento abriu o ciclo (0 = principal).

- [ ] **Step 1: Testes** (as datas foram conferidas no calendário):
  - `dataPagamento({modo:"util",dia:5},2026,12) === "2026-12-07"`
  - `dataPagamento({modo:"util",dia:5},2027,1) === "2027-01-07"`
  - `dataPagamento({modo:"fixo",dia:20},2026,12) === "2026-12-18"` (dia 20 é domingo, entra na sexta)
  - `dataPagamento({modo:"fixo",dia:31},2027,2) === "2027-02-26"` (fica no dia 28, que é domingo, e entra na sexta)
  - `cicloEm([{valor:2400,modo:"util",dia:5}],"2026-12-09")` → `{inicio:"2026-12-07", proximo:"2027-01-07", fim:"2027-01-06", indice:0}` (vira o ano)
  - `cicloEm([...],"2026-12-03")` → `inicio:"2026-11-06"` (5º dia útil de novembro de 2026)
  - Dois pagamentos `[{util,5},{fixo,20}]` em `"2026-12-09"` → `{inicio:"2026-12-07", proximo:"2026-12-18", indice:0}`. Em `"2026-12-20"` → `{inicio:"2026-12-18", proximo:"2027-01-07", indice:1}`.
  - `diasEntre("2026-12-30","2027-01-02") === 3`
- [ ] **Step 2:** Rodar `node --test testes/ciclo.test.js`. Esperado: FALHA.
- [ ] **Step 3:** Implementar. Para o 5º dia útil, contar de segunda a sexta a partir do dia 1. Para dia fixo, limitar ao último dia do mês e, se cair no sábado, voltar 1 dia; se no domingo, voltar 2. `cicloEm` gera as datas dos pagamentos do mês anterior, do atual e do seguinte, ordena e escolhe.
- [ ] **Step 4:** Rodar de novo. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(motor): datas de salário e ciclo`.

### Task 3: Valores, contas do ciclo e situação

**Files:** Modify `src/motor.js`. Test `testes/contas.test.js`.

**Interfaces:**
- Consumes: Task 2.
- Produces: `lerValor(texto) -> number`, `brl(n) -> "R$ 1.720" | "−R$ 40"`, `vencimentoNoCiclo(conta, ciclo) -> iso | null` (a data com o `dia` da conta, limitada ao tamanho do mês, que cai entre `ciclo.inicio` e `ciclo.fim`; sem ajuste de fim de semana), `contasDoCiclo(estado, ciclo) -> [{conta, venc, valor}]` (só contas ativas: uma parcelada com `pAtual > pTotal` fica fora), `situacao(conta, venc, ciclo, hojeISO) -> {k, dias, texto}`.

- [ ] **Step 1: Testes**
  - `lerValor`: `"1.200"→1200`, `"1.200,50"→1200.5`, `"57,90"→57.9`, `"R$ 2.400,00"→2400`, `"-150"→-150`, `""→0`, `"abc"→0`, `"12.5"→12.5`. Regra: um ponto seguido de exatamente 3 dígitos e sem vírgula é separador de milhar.
  - `brl(1720)==="R$ 1.720"`, `brl(-40)==="−R$ 40"`.
  - Ciclo `2026-12-07…2027-01-06`: uma conta com dia 3 vence `"2027-01-03"` e uma com dia 10 vence `"2026-12-10"`. No ciclo `2026-12-07…2026-12-17`, uma conta com dia 20 devolve `null`.
  - `situacao`, com hoje `"2026-12-18"`: paga (`conta.paga === ciclo.inicio`) → `{k:"paga", texto:"Paga"}`. Vencendo em 18/12 → `"Vence hoje"`. Em 19/12 → `"Vence amanhã"`. Em 20/12 → `"Vence dia 20"`. Em 12/12 → `{k:"atrasada", dias:6, texto:"Atrasada há 6 dias"}`. Em 17/12 → `"Atrasada há 1 dia"`.
- [ ] **Step 2:** Rodar. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(motor): valores, contas do ciclo e situação`.

### Task 4: Livre para gastar e ritmo

**Files:** Modify `src/motor.js`. Test `testes/livre.test.js`.

**Interfaces:**
- Consumes: Tasks 2 e 3.
- Produces: `resumo(estado, hojeISO) -> {ciclo, base, gasto, extras, ajustes, livre, diasRestantes, porDia, fracGasto, fracTempo, ritmo: "ok" | "acima" | "falta", extraParaRitmo, contas: [{conta, venc, valor, sit}], atrasadas: [...], totalFixas, pctSalario, terminando: [{nome, mesNome, valor}], saldoEstimado}`.

Regras (copiadas do spec):
- `base = saldoInicial + (incluiSalario ? pagamentos[ciclo.indice].valor : 0) − Σ contasDoCiclo (sem as de jaPagas) − (ciclo.indice === 0 ? guardar : 0)`
- `livre = base − gasto + extras + ajustes`, somando os `lanc` com `data ≥ ciclo.inicio`
- `diasRestantes = diasEntre(hoje, ciclo.fim) + 1`
- `porDia = max(0, livre) / diasRestantes`
- `fracTempo = (diasEntre(medirDe, hoje) + 1) / (diasEntre(medirDe, ciclo.fim) + 1)`
- `fracGasto = gasto / max(base, 1)`
- `ritmo`: `livre < 0` dá `"falta"`. Senão, `fracGasto − fracTempo > 0.10` dá `"acima"`. Senão, `"ok"`.
- `extraParaRitmo = ceil((gasto − fracTempo × base) / 10) × 10`
- `pctSalario = round(Σ valor das contas ativas / Σ valor dos pagamentos × 100)`
- `terminando`: parcelas com `pTotal − pAtual ≤ 3`. `mesNome` é o nome do mês da última parcela.
- `atrasadas` = pendentes + contas do ciclo com `sit.k === "atrasada"`.
- `saldoEstimado = saldoInicial + salário (se incluído) − Σ contas pagas neste ciclo que não estão em jaPagas − gasto + extras + ajustes`

- [ ] **Step 1: Testes** com o exemplo do rascunho: salário de 2400 (`util`, 5), contas Aluguel 900/5, Nubank 640/10, Luz 180/12, Água 90/19, Internet 100/20 (total 1910). Ciclo começando em `"2026-12-07"`, com `saldoInicial` 190, `incluiSalario` true, `guardar` 0.
  - `base === 2400 + 190 − 1910 === 680`
  - Com gastos de 268 até 18/12: `livre === 412`, `diasRestantes === 20`, `porDia ≈ 20.6`, `ritmo === "ok"`
  - Com gastos de 546: `livre === 134`, `ritmo === "acima"`, `extraParaRitmo > 0`
  - Com gastos de 700: `ritmo === "falta"` e `livre === -20`
  - Marcar o Aluguel como pago não muda o `livre`, e o `saldoEstimado` cai 900
  - `guardar: 200` faz a `base` cair 200 no ciclo de índice 0, e não cai no ciclo de índice 1
  - Uma parcela com `pAtual 8, pTotal 10` aparece em `terminando`, e uma com `4 de 10` não
- [ ] **Step 2:** Rodar. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(motor): livre para gastar e ritmo`.

### Task 5: Virada de ciclo

**Files:** Modify `src/motor.js`. Test `testes/virada.test.js`.

**Interfaces:**
- Consumes: Tasks 2 a 4.
- Produces:
  - `precisaVirar(estado, hojeISO) -> bool`: verdadeiro se `hojeISO > resumo(...).ciclo.fim` do ciclo guardado.
  - `virar(estado, hojeISO, faturas = {}) -> {estado, resumos: [{inicio, fim, sobra, gasto, extras, porCategoria: {mercado, transporte, casa, outros}}]}`: devolve um estado novo e não altera o de entrada.
  - `cartoesParaFatura(estado, hojeISO) -> [conta]`: os cartões que vencem no próximo ciclo.

Regras:
- Repete enquanto houver ciclo vencido.
- `sobra` é o `livre` no último dia do ciclo.
- Contas do ciclo que não foram pagas (e não estão em `jaPagas`) vão para `pendentes`, com o `venc`.
- Parcelas cuja ocorrência caiu no ciclo avançam `pAtual += 1` e saem se `pAtual > pTotal`. Contas `unica` com ocorrência no ciclo saem.
- O novo `ciclo` fica `{inicio: data do pagamento, saldoInicial: sobra, incluiSalario: true, jaPagas: [], medirDe: inicio}`.
- `faturas[id]` troca o `valor` do cartão antes de calcular o novo ciclo.
- Os lançamentos ficam. Os de mais de 400 dias são apagados.

- [ ] **Step 1: Testes**
  - Ciclo de dezembro com sobra de 38: em `"2027-01-07"`, `precisaVirar` é verdadeiro. Depois de `virar`, o `ciclo.inicio` é `"2027-01-07"`, o `saldoInicial` é 38, a `base` nova é `38 + 2400 − contas` e `resumos[0].porCategoria.mercado` soma os gastos de mercado.
  - Parcela 9/10 que vence no ciclo vira 10/10. Uma 10/10 sai da lista.
  - A Água não paga em dezembro aparece em `pendentes` e em `resumo().atrasadas` como "Atrasada há N dias", e o `livre` novo não muda por causa dela. Marcar como paga (Task 6) tira ela de `pendentes`.
  - Abrir em `"2027-02-10"`, depois de dois ciclos sem abrir, gera `resumos.length === 2`, e o salário entra uma vez por ciclo: a `base` de fevereiro usa a sobra de janeiro.
  - `faturas: {nubank: 720}` faz o Nubank valer 720 no ciclo novo.
- [ ] **Step 2:** Rodar. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(motor): virada de ciclo`.

### Task 6: Ações sobre o estado e a cópia

**Files:** Modify `src/motor.js`. Test `testes/acoes.test.js`.

**Interfaces:**
- Produces (todas alteram `estado` no lugar e devolvem o que está indicado):
  - `novoEstado() -> estado`
  - `lancar(estado, {tipo, valor, cat, desc}, hojeISO) -> id`
  - `apagarLanc(estado, id)`
  - `editarLanc(estado, id, campos)`
  - `marcarPaga(estado, contaId, hojeISO)` (também tira de `pendentes`)
  - `desmarcar(estado, contaId)`
  - `salvarConta(estado, dados) -> id` (cria ou edita)
  - `apagarConta(estado, id)`
  - `ajustarSaldo(estado, saldoReal, hojeISO) -> diferenca` (cria um `lanc` do tipo `"ajuste"` com valor `saldoReal − saldoEstimado`, e nenhum se a diferença for menor que 0,005)
  - `concluirApresentacao(estado, rascunho, hojeISO)` (monta `pagamentos`, `guardar` e `contas` a partir do rascunho, abre o ciclo com `cicloEm`, usa `saldoInicial` = saldo informado, `incluiSalario: false`, `jaPagas` = ids marcados na tela 8 e `medirDe = hoje`)
  - `validarCopia(obj) -> {ok: true, estado} | {ok: false, erro: string}`

- [ ] **Step 1: Testes**
  - `lancar` de um gasto de 57,90 em mercado diminui o `livre` em 57,9. `apagarLanc` devolve o valor.
  - `ajustarSaldo` com um saldo real 50 abaixo do estimado cria um ajuste de −50, e o `livre` cai 50.
  - `concluirApresentacao` com o rascunho do exemplo (casa, 1 cartão, 1 parcela 4/10, salário útil/5, saldo 310, Aluguel já pago) gera 6 contas, `ciclo.incluiSalario === false`, e o Aluguel em `jaPagas`.
  - `validarCopia`:
    - `{app: "painel-casa", v: 1, ...}` é aceita.
    - Uma cópia do painel de vendas (tem `entradas` e `mov`, e não tem `app`) é recusada com `"Esta cópia é do Painel Financeiro de vendas, não do Painel Casa."`.
    - `null` ou um texto qualquer é recusado com `"Arquivo não reconhecido."`.
    - `v: 99` é recusado com `"Cópia feita numa versão mais nova do app."`.
- [ ] **Step 2:** Rodar. Esperado: FALHA.
- [ ] **Step 3:** Implementar. Ids: `"c" + Date.now().toString(36) + contador`.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(motor): ações, apresentação e validação de cópia`.

### Task 7: Casca do app, Início e navegação

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/inicio.test.js`.

**Interfaces:**
- Consumes: `Motor.resumo`, `Motor.brl`, `Motor.situacao`.
- Produces:
  - `carregar() -> estado` (localStorage `painelCasa` ou `Motor.novoEstado()`).
  - `salvar()`: grava. Se falhar, mostra a faixa fixa `#avisoSalvar` com "Não consegui salvar neste aparelho. Faça uma cópia agora." e devolve `false`.
  - `render()`
  - `ir(pagina)` com `"inicio" | "contas" | "ajustes" | "historico"`
  - `toast(texto, acao?)`
  - Ids usados pelos testes: `#livreValor`, `#livreRotulo`, `#porDia`, `#barra`, `#barraMarca`, `#gastouDe`, `#ritmo`, `#dica`, `#faixaAtraso`, `#fixasTotal`, `#fixasPct`, `#fixasLista`, `#terminando`, `#lembreteCopia`, e a nav `[data-ir="inicio"|"contas"]`, `#btnMais`, `#btnAjustes`.

Layout conforme o rascunho aprovado (tela 1 e tela 2 de `tela-inicio.html`) e o spec, seção "Início".
- Quando `ritmo === "falta"`, o rótulo vira "Faltam até o salário do dia N", o valor fica vermelho e mostra `brl(-livre)`.
- `#lembreteCopia` aparece se `ultimaCopia` é nula e o app tem mais de 7 dias de uso, ou se passaram mais de 35 dias desde a última cópia.

- [ ] **Step 1: Testes** (com `abrir()` e o estado do exemplo da Task 4, hoje `"2026-12-18"`):
  - `#livreValor` mostra "R$ 412", `#porDia` contém "R$ 21 por dia" e "20 dias", e `#ritmo` mostra "No ritmo".
  - Com gasto de 546, `#ritmo` mostra "Acima do ritmo" e `#dica` contém "segure em R$ 7 por dia".
  - Uma conta atrasada faz `#faixaAtraso` aparecer, com "Luz atrasada há 6 dias". Com 3 atrasadas, mostra "3 contas atrasadas".
  - `#fixasPct` contém "% do salário".
  - Clicar em `[data-ir="contas"]` mostra só a página de contas.
  - Nenhum `NaN` ou `undefined` no texto do `body`.
  - Um `localStorage.setItem` que lança exceção faz `#avisoSalvar` aparecer.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar. Seguir os tokens do `estilo.css`, com a largura máxima do conteúdo em 560px e centralizado no PC.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): Início, navegação e salvamento`.

### Task 8: Botão + (lançar), desfazer e histórico

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/lancar.test.js`.

**Interfaces:**
- Consumes: `Motor.lancar`, `apagarLanc`, `editarLanc`, `resumo`.
- Produces: a folha `#folhaLancar` com `[data-tipo="gasto"|"extra"]`, `#lValor` (`inputmode="decimal"`), `[data-cat]`, `#lDesc` (só para extra), `#lPrevia`, `#lOk`; o link `#verGastos` e a página `historico` com `[data-apagar=id]` e `[data-editar=id]`.

- [ ] **Step 1: Testes**
  - Ao abrir o +, Mercado está com `aria-pressed="true"`.
  - Digitar "57,90" faz `#lPrevia` mostrar "Livre passa para R$ 354".
  - Depois de `#lOk`, o `#livreValor` mostra "R$ 354" e aparece o toast "Lançado" com o botão "Desfazer". Clicar em Desfazer volta para "R$ 412".
  - Com o extra de 80, o `#livreValor` sobe 80.
  - Um valor vazio ou 0 deixa `#lOk` desabilitado.
  - O histórico lista os lançamentos do ciclo, do mais novo para o mais velho, e apagar recalcula o livre.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): lançar gasto e extra, desfazer, histórico`.

### Task 9: Página Contas e formulário de conta

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/contas-ui.test.js`.

**Interfaces:**
- Consumes: `Motor.contasDoCiclo`, `situacao`, `marcarPaga`, `desmarcar`, `salvarConta`, `apagarConta`.
- Produces:
  - `#aPagarTotal`, `#aPagarLista`, `#pagasTotal`, `#pagasLista`, as linhas `[data-conta=id]` e `#novaConta`.
  - A folha `#folhaConta` com `[data-ctipo="casa"|"cartao"|"parcela"]`, `#cNome`, `#cValor`, `#cDia`, `[data-crec="mensal"|"parcelada"|"unica"]`, `#cPAtual`, `#cPTotal`, `#cLimite` (só para cartão), `#cSalvar` e `#cApagar`.
  - O menu de ação da conta, com `#mPagar`, `#mEditar` e `#mApagar`.

- [ ] **Step 1: Testes**
  - O exemplo mostra "A pagar · R$ …" e "Pagas · R$ …", com os totais certos.
  - Tocar numa conta e depois em `#mPagar` move ela para Pagas e não muda o `#livreValor`.
  - Uma conta pendente de ciclo anterior aparece em A pagar com "Atrasada há N dias".
  - Uma nova conta "Gás", 120, dia 8, aparece em A pagar.
  - Escolher o tipo `parcela` mostra `#cPAtual` e `#cPTotal`. Escolher `cartao` mostra `#cLimite`. O formulário não tem nenhum campo de multa ou juros (`!d.body.textContent.match(/multa|juros/i)`).
  - Apagar pede confirmação e remove a conta.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): página Contas e formulário`.

### Task 10: Apresentação (8 telas)

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/apresentacao.test.js`.

**Interfaces:**
- Consumes: `Motor.concluirApresentacao`, `resumo`, `lerValor`.
- Produces:
  - O contêiner `#apres`, com `data-tela="1".."8"`.
  - A barra `#aProg`, `#aVoltar`, `#aSeguir` e o link de pular de cada tela, `#aPular`.
  - Tela 1: `#aComecar`, `#aRestaurar` e `#aInstalar` (o passo a passo, visível quando `/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone`), com `#aInstalarSeguir`.
  - Tela 2: `[data-casa="aluguel"|"luz"|"agua"|"internet"|"gas"|"celular"|"condominio"]`, com os campos valor e dia dentro, e `#aOutraConta`.
  - Telas 3 e 4: as listas repetíveis, com `#aMaisCartao` e `#aMaisParcela`.
  - Tela 5: `[data-vezes="1"|"2"]` e, por pagamento, o valor e `[data-modo="fixo"|"util"]` mais o dia.
  - Tela 6: `#aGuardar`.
  - Tela 7: `#aSaldo`.
  - Tela 8: `#aResumo` e os chips `[data-japaga=índice]`, e `#aAbrir`.

Regras:
- O rascunho fica salvo em `estado.apresentacao` a cada troca de tela, e reabrir volta para `apresentacao.tela`.
- "Continuar" fica desabilitado enquanto um item marcado não tiver valor e dia.
- A tela 5 exige o valor.
- Os textos de cada tela vêm do spec e do rascunho `apresentacao-fluxo.html`, ajustado pelo spec (a tela 4 é "Parcelas", a 6 é "Guardar por mês" e a 7 traz o aviso sobre extras).

- [ ] **Step 1: Testes**
  - Sem estado, abre `#apres` na tela 1. Com estado e `apresentacao.feita`, abre o Início.
  - O caminho completo do exemplo, com hoje `"2026-12-09"`:
    - tela 2: marca Aluguel 900/5, Luz 180/12, Água 90/19 e Internet 100/20
    - tela 3: cartão Nubank, fatura 640, dia 10
    - tela 4: pula
    - tela 5: 1 vez, 2.400, 5º dia útil
    - tela 6: "Agora não"
    - tela 7: saldo 310
    - tela 8: marca o Aluguel como já pago, e `#aResumo` muda
    - Abrir. O Início aparece com `#livreValor` = `brl(310 − (180+90+100+640))` → "Faltam" em vermelho, e esse cálculo é conferido no teste com `Motor.resumo`.
  - Interromper na tela 4 e reabrir volta para a tela 4, com as contas da tela 2 preservadas.
  - Pular cartões gera zero contas de cartão.
  - Com `userAgent` de iPhone e sem `standalone`, `#aInstalar` aparece. Com `userAgent` de desktop, não aparece.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): apresentação passo a passo`.

### Task 11: Tela da virada de ciclo

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/virada-ui.test.js`.

**Interfaces:**
- Consumes: `Motor.precisaVirar`, `virar`, `cartoesParaFatura`.
- Produces: `#virada` (tela cheia), `#vResumo` (um bloco por ciclo encerrado, ou um bloco único somado quando são mais de 2), as categorias `[data-vcat]`, os campos `[data-fatura=id]` (preenchidos com o valor atual), `#vCopia` e `#vComecar`.

- [ ] **Step 1: Testes**
  - Com o estado de dezembro e hoje `"2027-01-07"`, o `#virada` aparece no lugar do Início, mostrando "Sobrou R$ …" e as 4 categorias.
  - Mudar a fatura do Nubank para 720 e clicar em `#vComecar` mostra o Início com o ciclo novo, e a conta Nubank passa a valer 720.
  - Com 3 ciclos perdidos, mostra o bloco único "Últimos 3 ciclos".
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar. Fazer a checagem `precisaVirar` em `render()` antes de desenhar o Início, e também no evento `visibilitychange`.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): virada de ciclo`.

### Task 12: Ajustes, cópia e restauração

**Files:** Modify `src/index.src.html`, `src/estilo.css`, `src/app.js`. Test `testes/ajustes.test.js`.

**Interfaces:**
- Consumes: `Motor.ajustarSaldo`, `validarCopia`, `novoEstado`.
- Produces:
  - Página `ajustes`:
    - `#salarioEditar`: reabre só a tela 5, no modo edição.
    - `#guardarEditar`
    - `#saldoReal` e `#saldoAjustar`
    - `#fazerCopia`
    - `#restaurarArq` (`input type=file accept=".json,application/json"`)
    - `#refazer` (com `confirm`)
    - `#sobre`: versão e "Seus dados ficam só neste aparelho."
  - `fazerCopia()`:
    1. Monta um `File` chamado `painel-casa-AAAA-MM-DD.json`.
    2. Se `navigator.canShare && navigator.canShare({files})`, chama `navigator.share`. Senão, faz download com `<a download>`.
    3. Guarda a `ultimaCopia`.

- [ ] **Step 1: Testes**
  - `#saldoAjustar` com um saldo 50 abaixo do estimado faz o livre cair 50 e mostra o toast "Saldo ajustado: −R$ 50".
  - `fazerCopia` sem `navigator.share` cria um link com `download` que começa com "painel-casa-", e a `ultimaCopia` fica igual a hoje.
  - Restaurar a cópia válida troca o estado e mostra o Início.
  - Uma cópia do painel de vendas mostra o erro "Esta cópia é do Painel Financeiro de vendas…" e não muda nada.
  - Um JSON quebrado mostra "Arquivo não reconhecido.".
  - `#refazer` confirmado abre a apresentação na tela 1, com o estado vazio.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(app): ajustes, cópia e restauração`.

### Task 13: App instalável e offline

**Files:**
- Create: `manifest.webmanifest`, `sw.js`, `icone-180.png`, `icone-512.png`, `gerar_icones.py`
- Modify: `src/index.src.html`, `src/app.js`, `build.py`
- Test: `testes/pwa.test.js`

**Interfaces:**
- Produces:
  - Manifest: `{"name":"Painel Casa","short_name":"Casa","start_url":"./","scope":"./","display":"standalone","background_color":<--bg claro>,"theme_color":<--bg claro>,"icons":[180, 512]}`.
  - `sw.js`: o cache `painel-casa-<VERSAO>`. O `build.py` escreve a versão (hash curto do `index.html`) dentro do `sw.js` e do `index.html` (`window.PAINEL_VERSAO`).
  - O registro do SW só acontece quando `location.protocol === "https:"` ou `location.hostname === "localhost"`. Quando um SW novo assume, aparece o toast "Painel atualizado".

- [ ] **Step 1: Testes**
  - O manifest é um JSON válido, com `start_url "./"` e os 2 ícones, e os arquivos dos ícones existem com 180×180 e 512×512 (lidos do cabeçalho PNG).
  - O `sw.js` contém a mesma versão do `index.html`.
  - Abrir `Painel_Casa.html` no jsdom com `url: "file:///…"` não tenta registrar o SW e não gera erro.
- [ ] **Step 2:** `npm test`. Esperado: FALHA.
- [ ] **Step 3:** Implementar.
  - O `gerar_icones.py` desenha o ícone com Pillow ou, se não houver Pillow, com PNG puro via `zlib`: uma casa simples, em traço, sobre a cor de destaque.
  - O `sw.js` usa rede primeiro para `index.html` e `./` (para atualizações chegarem) e cache primeiro para o resto. Na instalação, faz `skipWaiting`. Na ativação, faz `clients.claim` e apaga os caches antigos.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: app instalável e offline`.

### Task 14: Revisão visual e publicação

**Files:** nenhum arquivo novo no app. As capturas vão para o scratchpad.

- [ ] **Step 1:** Rodar `python -m http.server 8090` em `painel-casa/`. Tirar capturas de 390×844 com o Edge em modo headless (`msedge --headless --screenshot --window-size=390,844`) de 4 estados:
  - a apresentação, tela 2
  - o Início no ritmo
  - o Início acima do ritmo
  - a virada

  Para cada estado, usar uma página de teste que define `PAINEL_HOJE` e o estado via `?demo=` (`app.js` lê `?demo=` só em `localhost`). Também tirar no modo escuro.
- [ ] **Step 2:** Comparar as capturas com os rascunhos aprovados e corrigir o que destoar. O texto do corpo tem que ter ≥ 15px e o contraste tem que ser AA. Rodar `npm test` depois de cada correção e fazer commit.
- [ ] **Step 3:** Mostrar as capturas ao dono e **pedir a confirmação para publicar** no repositório público `alvxsbaga/painel-casa`.
- [ ] **Step 4 (só com o sim do dono):**
  1. Pegar o token pelo `git credential fill` (host github.com), sem imprimir.
  2. `POST /user/repos` com `{"name":"painel-casa","private":false,"description":"Painel Casa: contas da casa, salário e quanto ainda dá para gastar."}`.
  3. Fazer o push da `main`.
  4. `POST /repos/alvxsbaga/painel-casa/pages` com `{"source":{"branch":"main","path":"/"}}`.
  5. Aguardar `GET /repos/alvxsbaga/painel-casa/pages` com `status: "built"`.
  6. Conferir que `https://alvxsbaga.github.io/painel-casa/` responde 200 e que `sw.js` e `manifest.webmanifest` também respondem.
- [ ] **Step 5:** Entregar ao dono:
  - o link
  - o texto pronto para mandar à pessoa, com o passo de instalar no iPhone
  - o caminho do `Painel_Casa.html` para o PC
