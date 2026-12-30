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

  const novo = nome => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome, n: 1, ganho: 0, garantido: 0, garantiu: false, ajudas: { corta: 1, plateia: 1, ponto: 1, troca: 1 }, usadas: [], cats: [], tempos: [], perg: null, intervalo: false });
  const embaralha = (a, R = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Sorteia uma pergunta do degrau, de preferência inédita e de assunto diferente das últimas duas.
  function sorteia(j, banco, vistos, R = Math.random) {
    const nivel = banco.filter(p => p.n === j.n && !j.usadas.includes(p.id)); let livres = nivel.filter(p => !vistos.has(p.id));
    if (!livres.length) { nivel.forEach(p => vistos.delete(p.id)); livres = nivel; }
    const rec = j.cats.slice(-2), outras = livres.filter(p => !rec.includes(p.c)), fonte = outras.length ? outras : livres, p = fonte[Math.floor(R() * fonte.length)];
    j.perg = { id: p.id, ordem: embaralha([0, 1, 2, 3], R), cortadas: [], votos: null, dica: false }; j.usadas.push(p.id); j.cats.push(p.c); vistos.add(p.id); return p;
  }
  const certa = j => j.perg.ordem.indexOf(0); // a primeira alternativa do banco é a certa; aqui, a posição dela na tela

  function corta(j, R = Math.random) { // tira duas erradas; a mais tentadora costuma ficar
    const erradas = [1, 2, 3].filter(k => !j.perg.cortadas.includes(k)), fica = R() < .6 && erradas.includes(1) ? 1 : erradas[Math.floor(R() * erradas.length)]; j.perg.cortadas = erradas.filter(k => k !== fica); j.ajudas.corta = 0; return j.perg.cortadas.map(k => j.perg.ordem.indexOf(k));
  }
  function plateia(j, R = Math.random) { // a plateia sabe as fáceis e se divide nas difíceis
    const sabe = [0, .93, .89, .84, .76, .69, .61, .53, .47, .42, .38, .35, .33][j.n], vivos = [0, 1, 2, 3].filter(k => !j.perg.cortadas.includes(k)), ruido = () => (R() + R() + R() - 1.5) * .16;
    const c = Math.max(.12, Math.min(.97, sabe + ruido())); const resto = 1 - c, w = k => k === 0 ? c : k === 1 ? resto * (.5 + ruido()) : resto * .25 + Math.abs(ruido()) * .1, bruto = [0, 1, 2, 3].map(k => vivos.includes(k) ? Math.max(.01, w(k)) : 0), s = bruto.reduce((a, b) => a + b, 0), pct = bruto.map(x => Math.floor(x / s * 100)); pct[pct.indexOf(Math.max(...pct))] += 100 - pct.reduce((a, b) => a + b, 0);
    j.ajudas.plateia = 0; return j.perg.votos = pct; // por alternativa do banco, não por posição
  }
  function acertou(j, seg) { j.tempos.push(seg); j.ganho = j.n; if (j.n < ULTIMA) { j.n++; j.perg = null; return false; } return true; }
  const garante = j => { j.garantido = j.ganho; j.garantiu = true; };
  const seErrar = j => PREMIOS[j.garantido], naMao = j => PREMIOS[j.ganho], valendo = j => PREMIOS[j.n];

  Object.assign(DV, { PREMIOS, EXTENSO, ULTIMA, TEMPO, SEGURAR, luzDe, reais, falado, cheio, cola, novo, sorteia, certa, corta, plateia, acertou, garante, seErrar, naMao, valendo, embaralha });
}
