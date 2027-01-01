// Regras do Duvido. Funções puras: nada de tela, som ou relógio aqui.
window.DV = window.DV || {};
{
  const PREMIOS = [0, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 150000, 200000, 300000, 500000, 1000000];
  const EXTENSO = ['nada', 'mil reais', 'dois mil reais', 'cinco mil reais', 'dez mil reais', 'vinte mil reais', 'cinquenta mil reais', 'cem mil reais', 'cento e cinquenta mil reais', 'duzentos mil reais', 'trezentos mil reais', 'quinhentos mil reais', 'um milhão de reais'];
  const ULTIMA = 12;
  const TEMPO = [0, 40, 30, 30, 30, 30, 35, 35, 35, 40, 45, 45, 60]; // segundos por pergunta. A primeira é folgada: nela se aprende a segurar
  const SEGURAR = [0, 550, 600, 650, 750, 850, 950, 1050, 1150, 1300, 1450, 1700, 2300]; // quanto mais vale, mais tempo o dedo precisa ficar firme
  const luzDe = n => n <= 3 ? 0 : n <= 6 ? 1 : n < ULTIMA ? 2 : 3;
  const NB = '\u00a0'; // espaço que não quebra: o “R$” nunca fica sozinho no fim da linha
  const reais = v => v >= 1e6 ? `R$${NB}1${NB}milhão` : v >= 1000 ? `R$${NB}${v / 1000}${NB}mil` : `R$${NB}0`;
  const falado = v => v >= 1e6 ? 'um milhão' : EXTENSO[PREMIOS.indexOf(v)] || 'nada';
  const cheio = v => 'R$' + NB + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // “5 a 2”, “30 mil” e “17 anos” não se partem no fim da linha
  const cola = t => t.replace(/(\d) (a|por|x) (?=\d)/g, '$1\u00a0$2\u00a0').replace(/(\d) (?=mil|bilh|anos?|m[eê]s|dias?|horas?|minutos?|segundos?|quil|metros?|cent[ií]|cm|graus|reais|d[oó]lar|poleg|mega|por cento)/g, '$1\u00a0').replace(/R\$ (?=\d)/g, 'R$\u00a0');

  const AJUDAS = { cartas: 1, plateia: 1, ponto: 1, pula: 3 }; // quantas vezes cada uma vale por programa
  const novo = nome => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome, n: 1, ganho: 0, garantido: 0, garantiu: false, ajudas: { ...AJUDAS }, usadas: [], cats: [], tempos: [], perg: null, intervalo: false });
  const emDia = g => { const a = g.ajudas; if (a && 'troca' in a) g.ajudas = { cartas: a.corta, plateia: a.plateia, ponto: a.ponto, pula: AJUDAS.pula - (a.troca ? 0 : 1) }; return g; }; // partida guardada quando ainda havia Corta e uma Troca só
  const embaralha = (a, R = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Sorteia uma pergunta do degrau, de preferência inédita e de assunto diferente das últimas duas.
  // vistos guarda a ordem em que as perguntas saíram. Quando não há mais inéditas no degrau, o sorteio é só entre as que saíram há mais tempo.
  function sorteia(j, banco, vistos, R = Math.random) {
    const nivel = banco.filter(p => p.n === j.n && !j.usadas.includes(p.id)); let livres = nivel.filter(p => !vistos.has(p.id));
    if (!livres.length) { const ordem = new Map([...vistos].map((id, i) => [id, i])); livres = nivel.sort((a, b) => ordem.get(a.id) - ordem.get(b.id)).slice(0, Math.ceil(nivel.length / 3)); }
    const rec = j.cats.slice(-2), outras = livres.filter(p => !rec.includes(p.c)), fonte = outras.length ? outras : livres, p = fonte[Math.floor(R() * fonte.length)];
    j.perg = { id: p.id, ordem: embaralha([0, 1, 2, 3], R), cortadas: [], votos: null, dica: false }; j.usadas.push(p.id); j.cats.push(p.c); vistos.delete(p.id); vistos.add(p.id); return p;
  }
  const certa = j => j.perg.ordem.indexOf(0); // a primeira alternativa do banco é a certa; aqui, a posição dela na tela

  // As quatro cartas: o rei (0) não tira nenhuma errada, o ás tira uma, o dois tira duas e o três tira as três.
  // A ordem fica guardada na partida: quem recarrega a página encontra as mesmas cartas na mesa.
  function cartas(j, R = Math.random) { j.ajudas.cartas = 0; j.perg.cartas = embaralha([0, 1, 2, 3], R); }
  const naMesa = j => !!(j.perg && j.perg.cartas) && j.perg.virada == null; // já foram dadas, e falta escolher uma
  function vira(j, k, R = Math.random) { // quando sobra errada, a mais tentadora costuma ficar
    j.perg.virada = k; const n = j.perg.cartas[k], fila = R() < .6 ? [1, ...embaralha([2, 3], R)] : embaralha([1, 2, 3], R); j.perg.cortadas = fila.slice(3 - n); return n;
  }
  function plateia(j, R = Math.random) { // a plateia sabe as fáceis e se divide nas difíceis
    const sabe = [0, .93, .89, .84, .76, .69, .61, .53, .47, .42, .38, .35, .33][j.n], vivos = [0, 1, 2, 3].filter(k => !j.perg.cortadas.includes(k)), ruido = () => (R() + R() + R() - 1.5) * .16;
    const c = Math.max(.12, Math.min(.97, sabe + ruido())); const resto = 1 - c, w = k => k === 0 ? c : k === 1 ? resto * (.5 + ruido()) : resto * .25 + Math.abs(ruido()) * .1, bruto = [0, 1, 2, 3].map(k => vivos.includes(k) ? Math.max(.01, w(k)) : 0), s = bruto.reduce((a, b) => a + b, 0), pct = bruto.map(x => Math.floor(x / s * 100)); pct[pct.indexOf(Math.max(...pct))] += 100 - pct.reduce((a, b) => a + b, 0);
    j.ajudas.plateia = 0; return j.perg.votos = pct; // por alternativa do banco, não por posição
  }
  function acertou(j, seg) { j.tempos.push(seg); j.ganho = j.n; if (j.n < ULTIMA) { j.n++; j.perg = null; return false; } return true; }
  const garante = j => { j.garantido = j.ganho; j.garantiu = true; };
  const seErrar = j => PREMIOS[j.garantido], naMao = j => PREMIOS[j.ganho], valendo = j => PREMIOS[j.n];

  Object.assign(DV, { PREMIOS, EXTENSO, ULTIMA, TEMPO, SEGURAR, AJUDAS, luzDe, reais, falado, cheio, cola, novo, emDia, sorteia, certa, cartas, naMesa, vira, plateia, acertou, garante, seErrar, naMao, valendo, embaralha });
}
