# Painel Casa: tela inicial com gráficos e paleta Rosé e ameixa

Data: 09/12/2026 · Status: aguardando aprovação do dono

## Para que serve

O dono quer que a tela inicial do Painel Casa funcione como o painel da versão dele, com gráficos. A pessoa deve abrir o app e ver de uma vez:

- quanto ainda pode gastar;
- o que já está comprometido nos próximos meses;
- para onde vai o dinheiro das contas e dos gastos.

O dono também pediu que as contas fixas tenham cor e que a paleta seja mais feminina. Ele escolheu a paleta **A · Rosé e ameixa** entre três rascunhos.

## Metas

- A tela inicial mostra, nesta ordem:
  1. Herói: livre para gastar, com a barra de gasto.
  2. Três números: Em aberto, Em 7 dias e Já pago.
  3. Gráfico de barras "A pagar por mês", com 6 meses.
  4. Lista de contas do ciclo. Já existe; agora cada conta ganha uma bolinha com a cor do tipo.
  5. Barra "Contas por tipo": Casa, Cartão e Parcelas.
  6. Barras de gastos do ciclo por categoria: Mercado, Transporte, Casa e Outros.
- O app inteiro troca para a paleta Rosé e ameixa, no modo claro e no escuro.
- A conta tem cor pelo tipo: casa, cartão ou parcela. A cor aparece na tela inicial e na página Contas.

## Fora do escopo

- A tela "próximos meses" mês a mês, que na versão do dono abre ao tocar no gráfico. Fica para depois. Nesta etapa, tocar no gráfico não faz nada.
- Ganho por dia, empréstimos, limite de cartões e o emoji de humor. São coisas da versão de vendas.
- Uma aba nova "Resumo". Foi considerada e descartada (ver Caminhos).

## O que não pode acontecer

- Uma cor de tipo de conta parecer aviso. Vermelho, amarelo e verde continuam só para atrasada, apertado e paga.
- A tela ficar poluída. O primeiro bloco precisa continuar respondendo sozinho "quanto posso gastar".
- Mexer no painel do dono (`app/`, `Painel_Financeiro*.html`, `servidor.py`, `dados/`) ou no `DESIGN.md` da pasta acima. O Painel Casa passa a ter paleta própria.
- Dado real no app ou no repositório.

## Caminhos considerados

1. **Tudo na tela inicial, em ordem de importância (escolhido pelo dono).** É o que ele pediu e é como a versão dele funciona. O uso diário fica no topo e os gráficos aparecem ao rolar.
2. **Aba nova "Resumo" só com os gráficos.** Descartado: esconde o que o dono quer à vista e acrescenta uma aba num app que deve ser simples.

## Como funciona

### Paleta Rosé e ameixa (escolhida pelo dono)

Valores do modo claro, tirados do rascunho aprovado:

| Papel | Token | Claro |
|---|---|---|
| Fundo da tela | `--bg` | `#FBF5F7` |
| Cor principal (botões, valor do herói, barra de gasto, link) | `--acc` | `#C2417A` |
| Cor principal suave (trilho da barra, seleção) | `--acc-soft` | `#F8DCE8` |
| Tipo Casa | `--t-casa` | `#C2417A` |
| Tipo Cartão | `--t-cartao` | `#7A4FA0` |
| Tipo Parcela | `--t-parcela` | `#E9B3CB` |
| Barras de meses futuros | `--barra-mes` | `#E9B3CB` |

- **Texto sobre a cor principal:** branco. O botão primário passa de preto para rosa.
- **Modo escuro:** fica a cargo do construtor (ver abaixo). Tons equivalentes, mais claros, sobre o fundo preto, com o mesmo contraste mínimo.
- **Vermelho de atraso (decisão do Claude):** `--neg` vai um pouco para o laranja, por exemplo `#D4380F` no claro, para não se confundir com o rosa. A linha atrasada continua com fundo `--neg-soft` e etiqueta vermelha cheia. O construtor confere o contraste do texto branco sobre `--neg`.
- **Amarelo e verde:** ficam como estão.
- **Contraste:** todo texto precisa de 4,5:1, e as barras e bolinhas de 3:1 contra o cartão. O rosa claro da parcela não passa de 3:1 no branco. Por isso a bolinha e o trecho de parcela ganham um contorno fino de `--t-cartao` com 40% de opacidade, ou um tom mais escuro escolhido pelo construtor. O rótulo em texto ao lado é o que garante a leitura.

### Os números do herói

São calculados sobre o ciclo atual com o `resumo()` que já existe:

- **Em aberto:** soma das ocorrências do ciclo ainda não pagas (sem as de `jaPagas`) mais as pendentes abertas.
- **Em 7 dias:** a parte de "Em aberto" que vence de hoje até hoje + 6. As atrasadas entram nesse número.
- **Já pago:** ocorrências do ciclo pagas mais as pendentes pagas. Não conta as `jaPagas` de antes do app.

Com tudo zerado, os três aparecem como "R$ 0", sem esconder.

### A pagar por mês (decisão do Claude)

O app funciona de salário a salário, então o "mês" do gráfico é o **mês do salário**. O mês M reúne os ciclos que começam em M. Com um salário só, é um ciclo por mês. Com dois, são dois ciclos.

São 6 barras: o mês atual e os 5 seguintes. O "mês atual" é o mês em que começou o ciclo atual. Se o salário caiu em 5/nov e hoje é 3/dez, a primeira barra é "nov", porque o dinheiro de novembro é o que paga essas contas. Uma função nova e pura no motor, `projecao(estado, hoje, meses)`, devolve para cada mês `{ mes, rotulo, aPagar, salario, aperta }`.

- **Como percorrer os ciclos:** a partir do ciclo atual, com `cicloEm`, usando o `proximo` de cada ciclo como o "hoje" do seguinte.
- **O que entra em cada ciclo:**
  - Contas mensais: todas as ocorrências, como em `contasDoCiclo`.
  - Parcelas: só as que ainda restam. Partindo de `pTotal − pAtual + 1`, a contagem vai sendo gasta ciclo a ciclo e acaba quando chega a zero.
  - Únicas: só a primeira ocorrência, uma vez.
  - Cartão: é uma conta mensal cujo valor é a última fatura digitada, e isso já serve como estimativa.
- **Mês atual:** `aPagar` conta só o que **ainda falta pagar**: ocorrências não pagas do ciclo, mais as pendentes abertas, mais o resto do mês. Os meses futuros mostram o total.
- **`salario`:** soma dos pagamentos que caem nesse mês.
- **`aperta`:**
  - Meses futuros: `aPagar > salario`.
  - Mês atual: `resumo().livre < 0`.
- **Na tela:**
  - O valor fica acima de cada barra, abreviado: "1,9k", ou "850" abaixo de mil.
  - O rótulo do mês fica embaixo: "dez", "jan"…
  - A barra do mês atual usa `--acc`, as futuras usam `--barra-mes` e as que apertam usam amarelo, com o valor em `--warn`.
  - No título do cartão, à direita: "todos os meses fecham", ou "fev aperta", ou "2 meses apertam".
  - Cada barra tem um `aria-label` com o mês por extenso, o valor e "cabe no salário" ou "passa do salário em R$ X".
  - Altura proporcional ao maior valor, com 2 px de mínimo.
  - Sem contas e sem salário, o cartão some.

### Lista de contas com cor do tipo

- Em `linhaConta`, entra uma bolinha de 8 px antes do nome, com a cor do tipo da conta.
- O tipo vem de `conta.tipo` (`casa`, `cartao` ou `parcela`). Sem tipo, vale casa.
- Pendente do ciclo anterior: a bolinha usa o tipo da conta original, se ainda existir; senão, casa.
- A mesma linha é usada na página Contas, então a cor aparece lá também.
- O resto da linha não muda: paga fica riscada em cinza e atrasada fica com fundo vermelho.

### Contas por tipo

- Barra empilhada com o total das ocorrências do ciclo por tipo, pagas e não pagas, sem pendentes.
- Total no título.
- Legenda com bolinha, nome e valor de cada tipo que tiver valor.
- Tipos zerados somem. Sem contas no ciclo, o cartão some.

### Gastos do ciclo por categoria

- Uma linha por categoria com valor maior que zero, do maior para o menor.
- Cada linha tem nome, valor e uma barra horizontal fina proporcional ao maior. A barra usa `--acc`.
- Total no título.
- Usa o mesmo agrupamento da virada: categoria desconhecida conta como Outros.
- Sem gastos no ciclo, o cartão some.

### Ordem e o que fica de antes

- Ficam como estão: a faixa de atraso, o lembrete de cópia e o aviso "parcela terminando" (no fim da página).
- "Contas fixas · X% do salário" continua como título da lista.

## Testes que precisam existir

**Motor** (`node --test`, sem DOM), para `projecao`:

- um salário e dois salários;
- parcela terminando no meio da janela;
- conta única;
- conta com dia 31 em mês curto;
- mês atual contando só o que falta;
- `aperta` verdadeiro e falso;
- virada de ano.

**Interface** (jsdom com `PAINEL_HOJE`):

- os três números;
- 6 barras com `aria-label`;
- barra amarela quando aperta;
- bolinha com o tipo certo, inclusive na página Contas e nas pendentes;
- cartões somem quando vazios;
- categorias em ordem.

Os testes atuais (116) e o teste "sem dados do dono" continuam passando.

## Fica a cargo do construtor

- Os tons do modo escuro e o tom exato de `--neg` e do contorno da parcela, desde que respeitem os contrastes acima.
- Tamanhos e espaçamentos dentro do estilo atual. O PRODUCT.md pede **letra maior**, então nos gráficos:
  - valores e rótulos de mês com pelo menos 13 px;
  - legendas com pelo menos 14 px;
  - nada abaixo de 12 px;
  - o layout não pode quebrar com o aumento de texto do iPhone.
- Nomes de classes e ids novos.
- Animação das barras, só se for curta e respeitar `prefers-reduced-motion`.
