# Painel Casa: design

Data: 09/12/2026 · Status: aprovado pelo dono (rascunhos das telas aprovados no navegador)

## Para que serve
É um painel financeiro para **outra pessoa**, que usa para a casa no dia a dia. O perfil dela: **recebe salário**, **faz poucos extras** e **tem poucos cartões**. Ela usa um **iPhone**.

O painel responde, logo de cara:
**"Quanto ainda posso gastar até o próximo salário, sem atrasar nenhuma conta?"**

Ele nasce como cópia do Painel Financeiro do dono (`app/index.html`), mas o motor é outro. O painel do dono gira em torno de vendas diárias. O Painel Casa gira em torno do **ciclo de salário a salário** e da **margem livre para gastar**.

## Objetivos
- Montar tudo em cerca de 5 minutos, por uma apresentação de uma pergunta por tela.
- O uso diário se resume a: abrir, ver a margem, lançar um gasto em 2 toques, marcar uma conta como paga.
- Não deixar sair do controle: mostrar o ritmo de gastos e avisar cedo, com frases que dizem o que fazer.
- **Interface limpa e direta:** só o essencial, sem taxas, simuladores ou campos técnicos.
- Funciona offline no iPhone, como app da Tela de Início. No PC, abre como arquivo.

## Fora do escopo
- Sincronizar celular e PC. Vários usuários, login, nuvem.
- Notificações push. Sem servidor, o app no iPhone não consegue avisar com ele fechado.
- Importar extrato, orçamento por categoria, gráficos de longo prazo.
- Multa e juros por atraso. Empréstimos como aba própria.

## O que não pode acontecer
- Mexer no painel do dono (`app/`, `Painel_Financeiro*.html`, `servidor.py`, `dados/`).
- Levar dados reais do dono para o Painel Casa ou para o GitHub.
- Um resumo enganoso, como "sobram R$ 590" contando com extras que podem não vir.
- Virar um formulário longo ou uma tela cheia de números.

## Caminhos considerados
1. **Projeto novo, copiado do atual (escolhido).** Pasta e repositório próprios. O painel do dono fica intocado. Melhorias não passam sozinhas de um para o outro.
2. **Um só painel com a chave "Vendas / Salário".** Descartado: misturaria dois motores diferentes no arquivo que o dono usa todo dia.

Dentro do caminho 1, o motor de vendas (`flows`, `computeMeta`, `simulate`, `withdrawable`, a meta por dia) **é substituído, não adaptado**. Aproveita-se a casca: visual, temas, formulário de conta, cópia de segurança, utilidades de data e moeda.

## Conceitos
- **Ciclo:** do dia em que o salário cai até a véspera do próximo. Com duas datas de salário (adiantamento), o ciclo vai de uma data à outra, e cada data tem o seu valor.
- **Contas do ciclo:** as contas fixas, parcelas e faturas de cartão que vencem dentro do ciclo.
- **Guardar por mês (opcional):** um valor separado no começo do ciclo, como se fosse uma conta. Pode ser marcado como "guardado".
- **Dinheiro do dia a dia:** saldo no começo do ciclo + salário − contas do ciclo − guardar. É o tamanho da barra (os R$ 680 do rascunho).
- **Livre para gastar** = dinheiro do dia a dia − gastos lançados no ciclo + extras recebidos no ciclo. É o número grande do Início.
- **Por dia** = livre ÷ dias que faltam até o próximo salário, contando hoje.
- **Ritmo:** compara a fração gasta do dinheiro do dia a dia com a fração do ciclo que já passou.
  - *No ritmo* (verde): a fração gasta está até 10 pontos acima da fração do tempo.
  - *Acima do ritmo* (laranja): está mais de 10 pontos acima.
  - *Estourou* (vermelho): o livre ficou negativo.
- **Extras não entram em previsão nenhuma.** Só contam quando lançados, e aí aumentam o livre.

Quando a conta não fecha (contas do ciclo maiores que o dinheiro), o Início mostra **"Faltam R$ X até o salário do dia N"** em vermelho, em vez de "livre para gastar", e diz quais contas vencem antes do salário.

## A apresentação (8 telas, aprovada)
Abre sozinha quando não há dados. É de tela cheia, com uma barra de avanço, e sempre dá para voltar. O que já foi respondido fica salvo a cada tela, para retomar se fechar no meio.

1. **Boas-vindas.** "Vamos organizar as contas da casa", leva uns 5 minutos, o que deixar à mão. Botões *Começar* e *Já tenho uma cópia · restaurar*. **No Safari, sem estar instalado:** antes disso, mostra o passo a passo "Compartilhar → Adicionar à Tela de Início", com a opção "continuar mesmo assim".
2. **Contas da casa.** Lista para marcar: Aluguel, Luz, Água, Internet, Gás, Celular, Condomínio, mais "+ Outra conta". Cada marcada pede **valor médio** e **dia**.
3. **Cartões.** Um por vez: **nome**, **fatura deste mês**, **dia do vencimento**, **limite** (opcional). "+ Outro cartão" e "Não uso cartão".
4. **Parcelas.** Carnês e compras parceladas: **o que é**, **valor da parcela**, **dia**, **parcela atual** e **total**. "+ Outra" e "Não tenho". (A palavra "empréstimo" não aparece.)
5. **Salário.** *Uma vez no mês* ou *Duas vezes*. **Valor líquido** e **dia**, que pode ser um *dia fixo* ou o *5º dia útil*.
6. **Guardar por mês.** "Quer separar um valor todo mês?" Valor opcional, com "Agora não".
7. **Saldo de hoje.** Quanto tem no banco agora (pode ser zero ou negativo). Embaixo, uma pergunta simples: *"Faz extras às vezes? Você lança quando receber."* É só informativo e não pede valor.
8. **Resumo "Seu mês".** Mostra o *livre para gastar* do ciclo atual ou o *faltam R$ X*. Tem chips para marcar **o que já foi pago** neste ciclo (o resumo se refaz na hora) e o botão *Abrir meu painel*.

Como o ciclo atual começou antes de a pessoa instalar, o saldo informado já tem o salário dentro. Por isso, no primeiro ciclo: dinheiro do dia a dia = saldo de hoje − contas do ciclo ainda não pagas − guardar. A barra começa do zero hoje.

Em Ajustes há "Refazer apresentação", que pergunta antes se a pessoa quer apagar os dados.

## Telas do dia a dia (aprovadas no rascunho)
**Navegação:** três itens embaixo: **Início**, **+** (no centro, maior) e **Contas**. Ajustes fica num ícone no topo.

**Início**
1. *Se houver conta atrasada:* faixa vermelha no topo: "Luz atrasada há 6 dias · R$ 180 · toque para marcar paga". Se houver várias, mostra "3 contas atrasadas", e tocar leva a Contas.
2. **Cartão principal:** "Livre para gastar até dia N", o **valor grande**, "cerca de R$ X por dia · faltam N dias", a **barra** (gasto do dia a dia sobre o total, com um traço marcando onde deveria estar hoje), "gastou R$ A de R$ B" e o selo de ritmo. Quando está *acima do ritmo*, aparece uma frase com o que fazer: "Para chegar ao dia 5, segure em R$ 7 por dia. Um extra de R$ 80 já ajuda".
3. **Contas fixas:** total, "% do salário" e as contas do ciclo com a situação de cada uma. Primeiro as não pagas, por data, depois as pagas.
4. **Parcela terminando** (quando houver uma acabando nos próximos 3 meses): "Geladeira termina em março: sobra +R$ 210 por mês".

**+ (lançar):** folha que sobe de baixo. Tem *Gastei* / *Recebi extra*, um valor grande e 4 categorias de gasto (🛒 Mercado, 🚌 Transporte, 🏠 Casa, • Outros), com Mercado já selecionado. O botão *Lançar* mostra antes "Livre passa para R$ Y". Um extra não tem categoria, só uma descrição opcional. Logo depois de lançar aparece *Desfazer*.

**Histórico de lançamentos:** dentro do Início, um link "Ver gastos do ciclo" abre a lista do ciclo, com opção de apagar ou editar cada item.

**Contas:** duas listas, *A pagar* (total) e *Pagas* (total), do ciclo atual. Tocar numa conta abre: *Marcar como paga* / *Desmarcar*, *Editar*, *Apagar*. Também tem "+ Nova conta".
- **Formulário de conta:** nome, valor, dia, repetição (*todo mês*, *parcelada*, *só uma vez*), parcela atual e total (se parcelada) e, para cartão, limite. Um seletor no topo escolhe o tipo: *Conta da casa* / *Cartão* / *Parcela*. Nada de multa, juros, cor de banco, "começa em" ou observação.

**Situação de cada conta, em palavras:** *Paga* · *Vence hoje* · *Vence amanhã* · *Vence dia N* · *Atrasada há N dias*. Nenhum cálculo de juros.

**Quando o salário cai (virada de ciclo):** na primeira abertura a partir do dia do salário, aparece uma tela única com:
- o resumo do ciclo que acabou: quanto sobrou ou faltou, o dia a dia gasto, os extras e o gasto por categoria;
- para cada cartão: "O Nubank fechou. Qual o valor da fatura?", que vem preenchido com o valor anterior;
- o lembrete "Faça a cópia do mês";
- o botão *Começar novo ciclo*.

Ao começar o novo ciclo, as contas voltam a "a pagar", as parcelas avançam uma (e somem quando terminam) e os lançamentos do ciclo anterior vão para o histórico. O saldo do novo ciclo é o livre que sobrou (ou faltou) mais o salário novo. Se a pessoa ficar mais de um ciclo sem abrir, a virada mostra o resumo de cada ciclo perdido em sequência, ou um resumo único se forem mais de 2.

**Ajuste de saldo:** em Ajustes, *"O saldo do banco não bate?"* pede o saldo real e corrige o livre, criando um lançamento de ajuste visível no histórico.

## Dinheiro que entra
- **Salário:** uma ou duas datas por mês. Num *dia fixo* que cai em fim de semana, o salário entra na sexta anterior. O *5º dia útil* conta de segunda a sexta, sem feriados.
- **Extras:** só por lançamento (*Recebi extra*), que aumenta o livre na hora.

## Celular: app instalável e offline (iPhone)
1. O programa (vazio, sem dados) fica publicado no **GitHub Pages** da conta do dono (`alvxsbaga`), no repositório público `painel-casa`: `https://alvxsbaga.github.io/painel-casa/`.
2. A pessoa abre no Safari e escolhe *Compartilhar → Adicionar à Tela de Início*. A tela 1 ensina esse passo.
3. O ícone "Painel Casa" abre em tela cheia e funciona **sem internet**, porque um *service worker* guarda o programa no aparelho.
4. Os dados ficam só no iPhone dela (localStorage). Nada vai para o GitHub.
5. Uma nova versão publicada é baixada na próxima abertura com internet e aparece o aviso "Painel atualizado". Os dados continuam.

**Cópia de segurança:** "Fazer cópia" gera um arquivo `.json` com a marca `painel-casa`, e no iPhone abre a folha de Compartilhar (Arquivos, WhatsApp, Drive). "Restaurar" aceita esse arquivo e recusa uma cópia do painel de vendas com uma mensagem clara. O lembrete aparece na virada de ciclo e, se a última cópia tiver mais de 35 dias, como um aviso discreto no Início.

**Publicação:** o dono confirma antes de cada publicação. O repositório contém só a pasta `painel-casa/`.

## Onde fica
- `panilha/painel-casa/`, um repositório git próprio.
  - `index.html`: o app em arquivo único (CSS, JS e fontes embutidos), como o painel atual.
  - `manifest.webmanifest`, `sw.js`, `icone-180.png`, `icone-512.png`: o necessário para o app instalável.
  - `Painel_Casa.html`: cópia do `index.html` para abrir no PC como arquivo.
  - `testes/`: os testes automáticos.
  - `docs/`: este documento e o plano.

## Cuidados técnicos
- A chave de armazenamento é própria (`painelCasa`), separada da do painel do dono.
- O estado é versionado (`v: 1`), para permitir migrações em versões futuras.
- Tudo em português do Brasil, com valores em R$ e datas reais (não só "dia N"), porque o ciclo atravessa a virada do mês.
- Os testes automáticos cobrem: o cálculo do ciclo (uma e duas datas, 5º dia útil, fim de semana, virada de ano), o livre e o ritmo, a virada de ciclo com parcelas avançando e terminando, a apresentação completa com pulos, lançar e desfazer, restaurar uma cópia (aceita e recusada) e a ausência de qualquer dado do dono no arquivo.
- Visual: segue o DESIGN.md do painel atual (tokens, tipografia, modo claro e escuro) e os rascunhos aprovados. Texto em tamanho normal de leitura (≥ 15px no corpo).

## O que fica a critério de quem constrói
- A estrutura interna do código e como remover o código de vendas.
- Os textos de apoio, mantendo o tom dos rascunhos: curto, direto, sem sermão.
- Os detalhes visuais finos dentro do DESIGN.md.

## Decisões tomadas pelo Claude (para o dono conferir)
- Ritmo: tolerância de 10 pontos antes de ficar laranja.
- Salário em dia fixo que cai em fim de semana entra na sexta anterior. Feriados ficam de fora.
- Primeiro ciclo: parte do saldo de hoje, sem somar o salário, que já está nele.
- Mercado vem selecionado no lançamento, por ser o gasto mais comum.
- Lembrete de cópia na virada do ciclo e depois de 35 dias sem cópia.
- O ajuste de saldo vira um lançamento visível, sem mudar o passado em silêncio.
