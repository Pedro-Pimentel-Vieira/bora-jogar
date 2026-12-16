# Bora jogar

Sistema para organizar peladas e times de futebol amador: criar partidas, confirmar presença, completar o time com jogadores avulsos, fazer check-in, registrar resultados e estatísticas e dividir o rateio da quadra.

Repositório do trabalho da disciplina de Engenharia de Software.

**Membros do grupo:** Antonio Magalhães, Gabriel Pereira, Pedro Pimentel e Pedro Tuttman.

## Links

- **Página do projeto:** https://pedro-pimentel-vieira.github.io/bora-jogar/
- **Repositório:** https://github.com/Pedro-Pimentel-Vieira/bora-jogar

Seções da página:

- [Membros do grupo](https://pedro-pimentel-vieira.github.io/bora-jogar/#membros)
- [Proposta inicial informal](https://pedro-pimentel-vieira.github.io/bora-jogar/#proposta)
- [Valor entregue: pirâmide B2C](https://pedro-pimentel-vieira.github.io/bora-jogar/#b2c)
- [Valor entregue: pirâmide B2B](https://pedro-pimentel-vieira.github.io/bora-jogar/#b2b)
- [Fluxograma de funcionalidades](https://pedro-pimentel-vieira.github.io/bora-jogar/#fluxograma)
- [Diagrama de casos de uso](https://pedro-pimentel-vieira.github.io/bora-jogar/#casos-de-uso)
- [Histórias de usuário](https://pedro-pimentel-vieira.github.io/bora-jogar/#historias)

## O que tem neste repositório

| Caminho | Conteúdo |
| --- | --- |
| [`docs/index.html`](docs/index.html) | Página do projeto, publicada pelo GitHub Pages: membros, proposta inicial informal, análise de valor, fluxograma, casos de uso e histórias de usuário |
| [`docs/bora-jogar.pdf`](docs/bora-jogar.pdf) | Fluxograma de funcionalidades, diagrama de casos de uso e quadro de histórias de usuário |
| [`docs/img/`](docs/img/) | Imagens dos diagramas usadas na página |
| [`bora-jogar-app/`](bora-jogar-app/) | Código do aplicativo (React Native com Expo e expo-router) |

## Proposta inicial informal (resumo)

Todo fim de semana, grupos de amigos organizam "peladas" pelo WhatsApp: alguém pergunta quem vai, conta as confirmações na mão, e às vezes o jogo não sai por falta de gente ou porque dois grupos reservaram a mesma quadra. O sistema resolve o dia a dia de quem organiza e de quem joga:

- o organizador cria a partida com data, horário, local, número de vagas e, se quiser, o valor do rateio da quadra;
- os jogadores do grupo confirmam presença, cancelam ou entram na lista de espera;
- vagas públicas e sugestão de jogadores avulsos por localização e horário ajudam a completar o time;
- check-in no dia da partida para saber quem realmente apareceu;
- registro do placar, dos gols e de estatísticas simples, com histórico de participação de cada jogador e de cada time;
- rateio da quadra entre os confirmados, com controle de quem já pagou e lembrete para quem ainda deve.

O texto completo está na [página do projeto](https://pedro-pimentel-vieira.github.io/bora-jogar/#proposta).

## Análise de valor

A análise usa as pirâmides de valor da Bain & Company:

- **B2C** ([The Elements of Value](https://hbr.org/2016/09/the-elements-of-value), Harvard Business Review, 2016): o consumidor é o organizador da pelada e os jogadores, do grupo fixo ou avulsos. Os elementos escolhidos são, no nível funcional, *economiza tempo*, *reduz esforço*, *organiza*, *simplifica*, *reduz risco*, *conecta*, *evita aborrecimentos*, *reduz custo* e *informa*. No emocional, *reduz ansiedade*, *diversão e entretenimento* e *valor de emblema*. Em mudança de vida, *afiliação e pertencimento* e *motivação*.
- **B2B** ([The B2B Elements of Value](https://hbr.org/2018/03/the-b2b-elements-of-value), Harvard Business Review, 2018): o cliente é o grupo ou time fixo visto como organização (com despesa de quadra e rateio a cobrar) e, num segundo momento, donos de quadras. Os elementos escolhidos se concentram em *requisitos básicos* (atende às especificações, preço aceitável), *funcional* (reduz custo, inovação), *facilidade de fazer negócios* (economiza tempo, transparência, conectividade, redução de risco, alcance, entre outros) e *individual* (garantia de reputação, redução de ansiedade).

A justificativa de cada elemento, e de cada elemento deixado de fora, está nas seções [B2C](https://pedro-pimentel-vieira.github.io/bora-jogar/#b2c) e [B2B](https://pedro-pimentel-vieira.github.io/bora-jogar/#b2b) da página.

## Modelagem

- **Fluxograma de funcionalidades:** como as telas se ligam, da tela de login à Home e aos nove módulos do app.
- **Diagrama de casos de uso:** atores *Visitante* e *Gestor do Time*, com as relações de inclusão e extensão.
- **Histórias de usuário:** 43 histórias do ponto de vista do gestor, agrupadas em Conta e Acesso, Partidas, Desempenho e Gestão do Time.

Tudo está na [página do projeto](https://pedro-pimentel-vieira.github.io/bora-jogar/#fluxograma) e no [PDF](docs/bora-jogar.pdf).

## Como rodar o app

```bash
cd bora-jogar-app
npm install
npx expo start
```
