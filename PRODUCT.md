# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Instalado como app na tela de início do iPhone pelo Safari, como PWA. Funciona offline. No PC, abre como um arquivo HTML.)

## Users

Uma pessoa assalariada que cuida das contas da casa:

- recebe um salário mensal e alguns ganhos extras durante a semana;
- tem poucos cartões;
- usa iPhone.

**Prática com tecnologia:** média. Usa apps de banco sem problema, mas nunca controlou as próprias contas num app ou numa planilha.

**Quando usa:** no dia a dia, no celular, em momentos curtos:

- depois de uma compra;
- quando uma conta vence;
- quando o salário cai.

**Quem montou o app:** foi feito por outra pessoa para ela usar. Ela não participou da construção.

## Product Purpose

Mostrar, de salário a salário, quanto ainda dá para gastar sem faltar para as contas.

**Sucesso para ela:**

- **Saber quanto pode gastar** e chegar ao próximo salário sem ficar no vermelho.
- **Conseguir guardar:** sobrar um pouco todo ciclo.
- **Ver para onde vai o dinheiro:** mercado, transporte, casa e o resto.

## Positioning

Não é um app de banco nem uma planilha. O número principal é o **livre para gastar até o próximo salário**, já descontadas as contas fixas, as parcelas e o valor reservado para guardar.

Ele é calculado por ciclo de salário, e não por mês do calendário. O app pergunta tudo uma coisa de cada vez na primeira abertura, e depois disso o uso diário é só lançar gastos e extras e marcar contas pagas.

## Operating Context

- **Primeira abertura:** uma apresentação, uma pergunta por tela:
  - contas da casa (água, luz, aluguel, internet e outras);
  - cartões;
  - parcelas;
  - salário (dia útil ou dia fixo, um ou dois pagamentos);
  - quanto guardar;
  - saldo atual;
  - um resumo no fim.
- **Uso diário:** lançar um gasto (com categoria), um extra ou um ajuste de saldo, e marcar uma conta como paga.
- **Virada do ciclo:** quando o salário cai, o app mostra como foi o ciclo anterior, pede o valor das faturas dos cartões e começa um ciclo novo. O que não foi pago passa como pendente.
- **Cópia de segurança:** os dados ficam só no aparelho. A pessoa faz uma cópia em arquivo pelos Ajustes, e o app lembra quando faz tempo que ela não faz uma.

## Capabilities and Constraints

- HTML, CSS e JavaScript puros, num arquivo só, gerado de `src/` por `build.py`. O motor de cálculo é puro (`src/motor.js`) e coberto por testes com `node --test` e jsdom.
- Publicado em GitHub Pages, num repositório público. **Nenhum dado real vai para o repositório.** Os dados vivem só no `localStorage` do aparelho.
- **Interface limpa e direta:**
  - sem juros nem multa de atraso; mostra só "atrasada há X dias";
  - sem empréstimos;
  - sem simuladores.
- **Termos usados no app:** livre para gastar, ciclo, contas fixas, parcelas, extras, ajuste de saldo, guardar, virada.
- **Em aberto:** registrar quanto foi de fato guardado ao longo dos ciclos. O app hoje reserva um valor para guardar, mas não acompanha o que já foi juntado.
- É um projeto separado do painel de vendas de quem o criou e não compartilha dados nem código em tempo real com ele.

## Brand Commitments

- Nome: **Painel Casa**.
- **Voz:**
  - fala simples e próxima, tratando por "você";
  - frases curtas;
  - nada de jargão de banco ou de finanças.

## Evidence on Hand

- Não há depoimentos, clientes nem números de uso. Não inventar.
- Os dados de exemplo dos testes (`testes/exemplo.js`) são fictícios.

## Product Principles

1. **Um número manda:** o livre para gastar até o próximo salário responde à pergunta do dia. Tudo o mais é apoio.
2. **Uma coisa de cada vez:** perguntas e ações aparecem uma por vez, em linguagem do dia a dia.
3. **Mostrar, não cobrar:** atraso e aperto aparecem com clareza, sem juros, multa ou tom de bronca.
4. **Os dados são dela:** tudo fica no aparelho. O app ajuda a fazer a cópia, mas nunca manda nada para fora.
5. **Poucas coisas, bem feitas:** cada recurso novo precisa servir a gastar com segurança, guardar ou entender para onde vai o dinheiro.

## Accessibility & Inclusion

- **Letra maior:**
  - textos e números grandes e fáceis de ler;
  - nada de informação importante em texto miúdo;
  - respeitar o aumento de texto do iPhone.
- Contraste mínimo WCAG AA.
- Cor nunca é o único sinal: atraso e aperto também vêm escritos.
