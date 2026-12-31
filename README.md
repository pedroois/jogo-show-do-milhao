# jogo-show-do-milhao

### [▶ Jogar agora](https://pedroois.github.io/jogo-show-do-milhao/)

**Duvido** é um jogo de perguntas com clima de programa de auditório ao vivo, feito para o iPhone. São doze perguntas, de R$ 1 mil a R$ 1 milhão, e uma apresentadora, Áurea Valente, que duvida de você do começo ao fim.

O programa é original: nome, apresentadora, cenário, música e perguntas foram criados para este jogo, no espírito dos programas de perguntas da TV. Não tem ligação com nenhum programa real.

No iPhone, abra o link no Safari, toque em Compartilhar e depois em **Adicionar à Tela de Início**: o jogo ganha um ícone e abre em tela cheia.

## Regras

- **Tocar** numa letra marca. **Segurar** até ela encher trava. Travou, não tem volta.
- **Errou**, perde o que não garantiu. **Parou**, leva o que ganhou. **Relógio** zerou, é como parar.
- **Garantir** guarda o que está na mão. Uma vez só, a partir de R$ 5 mil.
- Quatro ajudas: **Cartas** (vire uma de quatro: o rei não tira nada, o ás tira uma errada, o dois tira duas e o três tira as três), **Plateia** (a plateia vota), **Ponto** (sopram uma dica) e **Pular** (outra pergunta, do mesmo valor). Os pulos são três por programa; as outras, uma vez cada.

## Abrir no computador

É uma página estática: não há nada para instalar nem compilar. Ela só precisa vir de um servidor, porque lê o arquivo de perguntas. Qualquer um serve, por exemplo:

```
python3 -m http.server 4173
```

Depois, abra <http://127.0.0.1:4173>.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `index.html`, `estilo.css` | telas, janelas e visual |
| `manifest.json`, `icones/` | o ícone na Tela de Início e a imagem que aparece quando o link é mandado para alguém |
| `perguntas.json` | 456 perguntas, 38 para cada valor |
| `js/regras.js` | prêmios, tempo, sorteio e ajudas, sem nada de tela |
| `js/jogo.js` | o andamento do programa |
| `js/falas.js` | tudo o que a apresentadora diz |
| `js/estudio.js`, `js/aurea.js` | o estúdio e a apresentadora, desenhados em canvas |
| `js/som.js` | música e efeitos, sintetizados na hora |
| `js/voz.js`, `vozes/` | a voz da apresentadora: o motor que toca as gravações, os arquivos MP3 e o índice |
| `ferramentas/voz/` | o que foi usado para gravar a voz |
| `js/memoria.js` | o progresso, guardado no aparelho e, dentro do Claude, na conta de quem joga |

Ao publicar uma mudança nos arquivos de `js/` ou no `estilo.css`, aumente o número de `?v=` em `index.html`. Sem isso, um aparelho pode juntar por alguns minutos arquivos novos com antigos que ele guardou.

## A voz da Áurea

A voz é artificial e foi inventada para o jogo: nasceu de uma descrição escrita, sem imitar nem copiar a voz de ninguém. As falas foram gravadas uma vez, com o modelo aberto [VoxCPM2](https://github.com/OpenBMB/VoxCPM) (licença Apache 2.0), e ficam em `vozes/`. O jogo só toca as gravações: não gera voz no aparelho, não usa serviço pago e não manda nada para lugar nenhum. A legenda continua sempre na tela, e quem preferir desliga a voz nas opções.

O endereço de cada gravação é o próprio texto da fala. Por isso, quem muda uma fala ou uma pergunta fica com ela só na legenda até gravar de novo; a voz nunca diz uma coisa diferente do que está escrito. O passo a passo para gravar está em `ferramentas/voz/LEIA-ME.md`, e `node testes/vozes.mjs` mostra o que falta.

*Em andamento: as perguntas e os nomes de quem joga ainda estão sendo gravados. Por enquanto, eles aparecem só escritos.*

## Mudar as perguntas

Em `perguntas.json`, cada linha é uma pergunta:

```json
{"id":"a-01-2","n":1,"c":"Geografia","q":"Pergunta?","a":["Certa","Errada","Errada","Errada"],"d":"Dica do Ponto.","f":"Curiosidade mostrada depois."}
```

`n` é o degrau, de 1 (R$ 1 mil) a 12 (R$ 1 milhão). A primeira alternativa é sempre a certa; o jogo embaralha na hora. O `id` não pode se repetir.

## Testes

Precisam do Node e do Playwright com o Chromium. Um celular simulado joga partidas inteiras e confere dinheiro, ajudas, relógio, toques apressados, progresso guardado e tamanhos de tela:

```
npm install --no-save playwright && npx playwright install chromium
node testes/tudo.mjs
```

O resultado sai em uns três minutos. Cada teste também roda sozinho, com `node testes/servidor.mjs` aberto em outra janela, e explica no topo para que serve; `nucleo.cjs`, `celular.cjs`, `estado.cjs`, `legendas.cjs` e `gravacoes.cjs` são peças que os outros usam. `testes/aparelhos.cjs` joga ao acaso em dois aparelhos com a mesma conta, com internet que cai e memória apagada, e confere que nenhum dinheiro some. `testes/safari.cjs` repete o jogo no motor do Safari (só no Linux). Nenhum deles substitui um iPhone de verdade na mão.
