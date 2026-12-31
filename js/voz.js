// A voz da Áurea: falas gravadas uma vez (pasta vozes/) e tocadas na hora certa. Nada é gerado no aparelho.
// A legenda continua sempre na tela. Se faltar uma gravação, ou se a internet falhar, o programa segue só com ela.
{
  const V = { ligada: true, tem: false, aoDescobrir: null, aoCalar: null }, PASTA = 'vozes/';
  const ESPERA = 700, ESPERA_CURTA = 200; // quanto a legenda aguarda uma gravação que ainda está chegando; se a anterior não veio, aguarda menos
  const ANTES_DO_NOME = 260, DEPOIS_DO_NOME = 380, ENTRE_FRASES = 430; // respiros entre os pedaços de uma fala
  // Como cada clima soa no estúdio: volume e eco da voz, quanto sobra da música embaixo dela, o silêncio antes de ela falar (ms) e o tempo que a música leva para voltar (s).
  // O silêncio de “provoca” é maior que o tempo de segurar uma letra: quem já encosta segurando não ouve só um pedaço de sílaba.
  const CLIMAS = {
    calma: { ganho: 1, eco: .3, musica: .15, antes: 0, volta: .3 }, provoca: { ganho: 1, eco: .35, musica: .26, antes: 290, volta: .3 }, pergunta: { ganho: 1, eco: .15, musica: .24, antes: 0, volta: .3 },
    ameaca: { ganho: 1, eco: .65, musica: .18, antes: 220, volta: .45 }, suspense: { ganho: .94, eco: .8, musica: .12, antes: 420, volta: .6 }, veredito: { ganho: .94, eco: .85, musica: .1, antes: 350, volta: .6 }, pressa: { ganho: 1.05, eco: .4, musica: .26, antes: 0, volta: .3 }, ordem: { ganho: 1, eco: .4, musica: .26, antes: 0, volta: .3 },
    revela_bem: { ganho: 1.12, eco: .5, musica: .32, antes: 0, volta: .2 }, revela_mal: { ganho: .96, eco: .7, musica: .14, antes: 260, volta: .5 }, festa: { ganho: 1.15, eco: .9, musica: .3, antes: 0, volta: .2 },
  };
  let indice = null, vez = 0, atual = null, solta = null, faltou = false;

  // O endereço de uma gravação é o próprio texto: as palavras, sem pontuação. Quem muda uma fala perde a gravação antiga, e assim ela nunca diz outra coisa.
  const palavras = t => t.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}$%ºª°]+/gu) || [];
  function chave(w) {
    let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of w.join(' ')) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const tem = (o, c) => Object.prototype.hasOwnProperty.call(o, c); // Object.hasOwn só existe do iOS 15.4 em diante
  // “Pedro Henrique” vale como Pedro, com ou sem acento. Quando o acento muda o nome (vô e vó), vale o que a pessoa escreveu.
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function apelido(nome) { if (!nome || !indice) return null; const w = palavras(nome), s = palavras(semAcento(nome)); for (const c of [w.join(' '), s.join(' '), w[0], s[0]]) if (c && tem(indice.nomes, c)) return indice.nomes[c]; return null; }

  // Acha as gravações que, juntas, dizem o texto: a fala inteira, ou pedaços dela com o nome da pessoa no meio. null: falta alguma.
  function cobre(texto, nome) {
    const w = palavras(texto), n = palavras(nome || ''), visto = new Map();
    const resto = i => {
      if (i === w.length) return []; if (visto.has(i)) return visto.get(i); let r = null;
      for (let k = w.length; k > i && !r; k--) { const c = chave(w.slice(i, k)); if (tem(indice.falas, c)) { const d = resto(k); if (d) r = [{ i, k, g: indice.falas[c] }, ...d]; } }
      if (!r && n.length && n.every((x, q) => w[i + q] === x)) { const d = resto(i + n.length); if (d) r = [{ i, k: i + n.length, g: apelido(nome), nome: true }, ...d]; }
      visto.set(i, r); return r;
    };
    return w.length ? resto(0) : null;
  }

  // ---- buscar as gravações ----
  // Várias gravações moram no mesmo arquivo, e o aparelho pede só o trecho. Se o servidor mandar o arquivo inteiro, serve também.
  // O nome do arquivo muda com o conteúdo. Por isso as duas memórias usam o nome: o que já chegou continua certo quando sai um índice novo.
  const guarda = new Map(), inteiros = new Map();
  let conferiu = -1e6; const sumiu = () => { if (Date.now() - conferiu > 6e4) { conferiu = Date.now(); V.busca(); } }; // saiu uma versão nova com o jogo aberto, e este arquivo não existe mais: pede o índice de novo
  async function pede(url, ini, n) {
    if (inteiros.has(url)) return (await inteiros.get(url)).slice(ini, ini + n);
    const r = await fetch(url, { headers: { Range: `bytes=${ini}-${ini + n - 1}` } }); if (r.status === 404) sumiu(); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer();
    if (r.status === 206 && b.byteLength === n) return b; if (r.status === 200 && b.byteLength >= ini + n) { inteiros.set(url, Promise.resolve(b)); return b.slice(ini, ini + n); }
    const t = fetch(url, { cache: 'reload' }).then(x => { if (!x.ok) throw new Error(x.status); return x.arrayBuffer(); }); inteiros.set(url, t); t.catch(() => inteiros.delete(url)); return (await t).slice(ini, ini + n); // um trecho trocado no caminho não pode virar chiado
  }
  function pega([arq, ini, n]) { const url = PASTA + indice.arquivos[arq], c = url + ':' + ini; if (!guarda.has(c)) { const p = pede(url, ini, n); guarda.set(c, p); p.catch(() => guarda.delete(c)); } return guarda.get(c); }
  // Vai buscar antes o que ela deve dizer daqui a pouco.
  const semErro = f => (...a) => { try { return f(...a); } catch { return null; } }; // um erro na voz vira só legenda: nunca para o programa
  V.prepara = semErro((textos, nome) => { if (!V.ligada || !indice || DV.som.mudo) return Promise.resolve(); const todas = new Set(); for (const t of textos) for (const p of (t && cobre(t, nome)) || []) if (p.g) todas.add(p.g); return Promise.all([...todas].map(g => pega(g).catch(() => {}))); });

  // ---- falar ----
  // Ensaia uma fala: quanto dura, e quando entra cada palavra da legenda. null: sem gravação, ou com a voz ou o som desligados.
  V.ensaia = semErro((texto, nome) => {
    if (!V.ligada || !indice || DV.som.mudo || !texto) return null; const partes = cobre(texto, nome); if (!partes || !partes.some(p => p.g && !p.nome)) return null;
    const jeito = CLIMAS[indice.climas[partes.find(p => p.g && !p.nome).g[4]]] || CLIMAS.calma; let t = jeito.antes, antes = null; const toques = [], quando = [], inicio = new Map(); // inicio: palavra → quando ela começa
    for (const p of partes) {
      if (!p.g) { for (let i = p.i; i < p.k; i++) inicio.set(i, -1); continue; } // um nome que não foi gravado: entra na legenda junto com o que vem depois
      if (antes) t += p.nome ? ANTES_DO_NOME : antes.nome ? DEPOIS_DO_NOME : ENTRE_FRASES;
      toques.push({ g: p.g, em: t }); p.em = t; t += p.g[3]; antes = p;
    }
    let w = 0; const lista = texto.split(' '); lista.forEach(x => { const n = palavras(x).length, p = n && partes.find(q => w >= q.i && w < q.k); /* um emoji no nome não gasta o tempo de ninguém */ if (p && p.g) { p.usadas = p.usadas || 0; quando.push(p.em + (p.nome ? 0 : (p.g[5 + p.usadas] || 0) * 10)); p.usadas++; } else quando.push(-1); w += n; });
    for (let i = quando.length - 1, prox = t; i >= 0; i--) quando[i] < 0 ? quando[i] = prox : prox = quando[i];
    return { dura: t, quando, toca: () => toca(toques, t, jeito).catch(() => false) };
  });
  // Resolve com true quando o som começa, com false se ele não veio a tempo, e com null se alguém calou a voz antes.
  async function toca(toques, dura, jeito) {
    V.para(); const n = vez, som = DV.som; let prazo; const desiste = new Promise(ok => { solta = () => ok(null); prazo = setTimeout(ok, faltou ? ESPERA_CURTA : ESPERA, null); });
    const sons = await Promise.race([Promise.all([som.acorda(), ...toques.map(x => pega(x.g).then(b => som.decodifica(b.slice(0))))]).then(r => r.slice(1)).catch(() => null), desiste]); clearTimeout(prazo); if (n !== vez) return null; solta = null; faltou = !sons; if (!sons) return false;
    const fala = som.fala(sons.map((b, i) => ({ b, em: toques[i].em / 1000 })), jeito); if (!fala) return false;
    atual = { fala, id: setTimeout(() => { if (n === vez) { fala.para(); atual = null; som.abaixa(false, jeito.volta); } }, dura + 60) }; return true; // para mesmo no fim: se o som do aparelho estava parado, a fala vencida não pode sair depois, por cima de outra
  }
  V.para = () => { vez++; if (solta) { solta(); solta = null; } if (atual) { clearTimeout(atual.id); atual.fala.para(); atual = null; DV.som.abaixa(false); } V.aoCalar && V.aoCalar(); }; // a boca para mesmo quando ela estava só na legenda
  V.falando = () => !!(atual || solta); // conta também a fala que ainda está chegando

  // ---- o índice: quais gravações existem e onde estão ----
  V.usa = i => { indice = i; V.tem = !!i; V.aoDescobrir && V.aoDescobrir(V.tem); };
  let buscando = null; V.busca = () => buscando || (buscando = fetch(PASTA + 'indice.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(V.usa).catch(() => indice || V.usa(null)).then(() => { buscando = null; })); V.busca(); // se a internet cair bem aqui, o jogo pede de novo mais tarde
  Object.assign(V, { palavras, chave, cobre, semAcento }); DV.voz = V;
}
