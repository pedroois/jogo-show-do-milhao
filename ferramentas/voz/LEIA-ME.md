# A voz da Áurea

A voz foi inventada com o [VoxCPM2](https://github.com/OpenBMB/VoxCPM), um modelo aberto (licença Apache 2.0) que cria uma voz a partir de uma descrição escrita. A descrição foi esta:

> A Brazilian woman in her late fifties, native Brazilian Portuguese speaker, low mature contralto voice, elegant, dry and ironic, slow and suspenseful, close to the microphone

Ela não foi copiada nem clonada de ninguém: nasceu só dessa descrição, entre umas cem tentativas. A voz escolhida está em `mestre/aurea.flac`, e cada outro arquivo de `mestre/` é ela num clima: calma, provocação, ameaça, suspense, acerto, erro, festa, pergunta, nome. Cada fala do jogo foi gravada como continuação de um desses, e é por isso que o tom combina com o momento.

## Gravar o que mudou

Mudou uma fala em `js/falas.js`, uma pergunta em `perguntas.json` ou um nome em `nomes.txt`? Ela aparece só na legenda até ser gravada.

1. Se foi uma pergunta com número, sigla ou símbolo, escreva em `perguntas-faladas.json` como ela se lê em voz alta: `"o enunciado, igual ao da tela": {"fala": "o mesmo, por extenso"}`. As outras são lidas como estão escritas. Em `"dificeis"` ficam as palavras que o modelo costuma errar e o jeito de escrevê-las para que soem certo.
2. Prepare o computador, uma vez só: Python 3.10 ou mais novo, `node` e `ffmpeg` instalados, e `pip install voxcpm sherpa-onnx numpy scipy soundfile soxr`. Baixe também o reconhecedor de fala que confere as gravações ([sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2)) e deixe os arquivos dele em `ferramentas/voz/ouvido/`.
3. Rode `python grava.py --lista` para ver o que falta e `python grava.py` para gravar. Ele tenta até quatro vezes cada fala, fica com a que o reconhecedor entendeu melhor, faz o acabamento e atualiza `vozes/`. Pode parar no meio com Ctrl+C: da próxima vez, ele continua dali. Para refazer uma gravação de que você não gostou: `python grava.py --refaz "um trecho dela"`.
4. Confira com `node testes/vozes.mjs`, ouça as novas e publique.

Ao escrever uma fala nova, pense no ouvido: uma letra sozinha some no meio da frase. “Era a A” soa como uma frase cortada e “vai de C” soa “vai dizer”; por isso ela sempre diz “a letra A”, “de letra C”.

Sem placa de vídeo dá certo, mas precisa de uns 12 GB de memória livre. Num computador de quatro núcleos, abrir o modelo levou 15 segundos, e uma pergunta de 5 segundos levou outros 17.

## O que há aqui

| Arquivo | O que faz |
| --- | --- |
| `roteiro.mjs` | lista tudo o que ela precisa dizer, com o texto da tela, o texto falado e o clima |
| `perguntas-faladas.json` | as perguntas que não se leem como estão escritas, e as palavras difíceis de cada uma |
| `nomes.txt` | os nomes que ela sabe dizer; quem tem outro nome é chamado só na legenda |
| `mestre/` | a voz e os climas, com o texto de cada gravação em `direcao.json` |
| `grava.py` | grava, confere e junta |
| `acaba.py` | apara as pontas, acerta as pausas e o volume, e faz o MP3 |
| `empacota.py` | junta os MP3 em arquivos pequenos e escreve `vozes/indice.json` |

## O índice

`vozes/indice.json` diz onde está cada gravação: `falas[chave] = [arquivo, começo, bytes, milissegundos, clima, tempos…]`. A `chave` é calculada com o texto que aparece na tela, e os `tempos` são o centésimo de segundo em que começa cada palavra da legenda (as perguntas não têm tempos, porque já estão na tela). O jogo busca só o trecho de que precisa. O nome de cada arquivo leva um pedaço do conteúdo: quando as gravações mudam, os nomes mudam, e nenhum aparelho mistura um índice antigo com um som novo.
