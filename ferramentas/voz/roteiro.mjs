// Lista tudo o que a Áurea precisa gravar, uma tomada por linha: node ferramentas/voz/roteiro.mjs > roteiro.json
// Cada tomada tem o texto que aparece na tela (é ele que dá o endereço da gravação) e o texto como se fala, com os números por extenso.
import { readFileSync } from 'node:fs'; import { basename } from 'node:path'; import vm from 'node:vm';
const RAIZ = new URL('../../', import.meta.url), le = f => readFileSync(new URL(f, RAIZ), 'utf8'), AQUI = new URL('.', import.meta.url);
const mundo = { localStorage: { getItem: () => null, setItem() {} }, fetch: () => Promise.reject(new Error('sem rede')), setTimeout, clearTimeout, console }; mundo.window = mundo; vm.createContext(mundo);
for (const f of ['js/regras.js', 'js/falas.js', 'js/voz.js']) vm.runInContext(le(f), mundo);
export const DV = mundo.DV, { PREMIOS, FALAS, reais, cola } = DV, { palavras, chave, semAcento } = DV.voz;

// ---- números e letras por extenso ----
const UM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'], DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], CEM = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const ate999 = n => n === 100 ? 'cem' : [n >= 100 && CEM[n / 100 | 0], n % 100 && (n % 100 < 20 ? UM[n % 100] : [DEZ[n % 100 / 10 | 0], n % 10 && UM[n % 10]].filter(Boolean).join(' e '))].filter(Boolean).join(' e ');
export const dinheiro = v => v >= 1e6 ? 'um milhão de reais' : (v === 1000 ? 'mil' : ate999(v / 1000) + ' mil') + ' reais';
const LETRA = { A: 'á', B: 'bê', C: 'cê', D: 'dê' };

// ---- quanto cada lacuna pode valer ----
const vale = n => reais(PREMIOS[n]), entre = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), perdas = new Set();
for (const g of entre(1, 11)) { perdas.add(PREMIOS[g]); for (const h of entre(3, g)) if (PREMIOS[g] > PREMIOS[h]) perdas.add(PREMIOS[g] - PREMIOS[h]); }
const FAIXA = { premio: { padrao: entre(1, 12), acertouAlto: entre(7, 11), estaCerta: entre(4, 11), encara: entre(4, 12), veredito: entre(4, 12), voltamos: [9, 10, 12] }, ganho: { padrao: entre(1, 11), oferta: entre(4, 11), garantiu: entre(3, 11) } };
const LACUNA = {
  letra: () => [...'ABCD'].map(l => [l, LETRA[l]]), certa: () => [...'ABCD'].map(l => [l, LETRA[l]]),
  premio: t => (FAIXA.premio[t] || FAIXA.premio.padrao).map(n => [vale(n), dinheiro(PREMIOS[n])]), ganho: t => (FAIXA.ganho[t] || FAIXA.ganho.padrao).map(n => [vale(n), dinheiro(PREMIOS[n])]),
  garantido: t => [...(t === 'oferta' ? [['nada', 'nada']] : []), ...entre(3, 11).map(n => [vale(n), dinheiro(PREMIOS[n])])], perde: t => [...perdas].filter(v => t !== 'errouAlto' || v >= 30000).sort((a, b) => a - b).map(v => [reais(v), dinheiro(v)]),
};

// ---- o clima de cada momento: é o que o estúdio usa para dirigir a voz ----
export const CLIMA = {
  abertura: 'calma', abertura2: 'calma', volta: 'provoca', valendo1: 'provoca', valendo2: 'provoca', valendo3: 'provoca', valendo4: 'ameaca', valendo5: 'ameaca', valendo6: 'ameaca', valendo7: 'ameaca', valendo8: 'ameaca', valendo9: 'ameaca', valendo10: 'ameaca', valendo11: 'ameaca', valendo12: 'suspense',
  escolheu: 'provoca', rapido: 'provoca', mudou: 'provoca', soltou: 'provoca', metade: 'ameaca', pressa: 'pressa', duvido: 'suspense', travou: 'suspense', encara: 'suspense', veredito: 'veredito', estaCerta: 'revela_bem', estaErrada: 'revela_mal', certaFinal: 'festa', acertou: 'revela_bem', acertouAlto: 'revela_bem',
  oferta: 'ameaca', ofertaLeve: 'provoca', podeGarantir: 'provoca', garantiu: 'calma', quase: 'ameaca', ficou: 'provoca', parou: 'calma', curiosa: 'provoca', seria: 'revela_mal', naoSeria: 'calma', errou: 'revela_mal', errouAlto: 'revela_mal', tempo: 'revela_mal', cartas: 'ordem', rei: 'revela_mal', as: 'provoca', dois: 'provoca', tres: 'revela_bem', plateia: 'ordem', plateiaDepois: 'provoca', ponto: 'provoca', constar: 'provoca', pula: 'provoca', ultimoPulo: 'ameaca',
  intervalo: 'suspense', voltamos: 'calma', ligou: 'provoca', fugiu: 'ameaca', venceu: 'festa', fimVenceu: 'calma', fimParou: 'calma', fimZerou: 'calma', fimSalvou: 'calma', fimPerdeu: 'ameaca', fimCedo: 'provoca',
};

const tomadas = new Map(), fala = t => t && t.replace(/\u00a0/g, ' ');
function grava(tela, falada, o) { const c = chave(palavras(tela)); if (tomadas.has(c)) { const x = tomadas.get(c); if (palavras(x.tela).join(' ') !== palavras(tela).join(' ')) throw new Error(`duas frases com o mesmo endereço: ${x.tela} | ${tela}`); return; } tomadas.set(c, { chave: c, tela, fala: fala(falada), ...o }); }
const enche = (t, k, v) => t.replaceAll(`{${k}}`, v), quais = t => [...new Set([...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]))];
function pedaco(tipo, t, i) { // um trecho sem {nome}: grava uma vez para cada combinação das lacunas. Se forem mais de cinco, grava cada frase à parte, e a que não tem lacuna uma vez só
  const L = quais(t), listas = L.map(k => LACUNA[k](tipo)), total = listas.reduce((a, l) => a * l.length, 1);
  if (total > 5) { const f = t.split(/(?<=[.!?…])\s+|(?<=,)\s+(?=valendo )/), g = []; for (const x of f) { const u = g.at(-1); if (u && !quais(u).length && !quais(x).length) g[g.length - 1] += ' ' + x; else g.push(x); } if (g.length > 1) { for (const x of g) pedaco(tipo, x, i); return; } if (L.length > 1) throw new Error('não sei dividir: ' + t); }
  let casos = [[t, t]]; L.forEach((k, q) => { casos = casos.flatMap(([a, b]) => listas[q].map(([x, y]) => [enche(a, k, x), enche(b, k, y)])); });
  for (const [a, b] of casos) grava(a, b.replace(/^\p{Ll}|(?<=[.!?]\s)\p{Ll}/gu, c => c.toUpperCase()).replace(/,$/, '…'), { tipo, linha: i, clima: CLIMA[tipo], grupo: L.includes('perde') ? 'valores' : tipo });
}
for (const [tipo, L] of Object.entries(FALAS)) { if (!CLIMA[tipo]) throw new Error('sem clima: ' + tipo); L.forEach((t, i) => { for (const p of t.split(/\s*\{nome\}[,.!?…]*\s*/)) if (palavras(p).length) pedaco(tipo, p.replace(/,$/, '.'), i); }); }

// ---- perguntas: lidas como estão escritas. As que têm número, sigla ou símbolo têm o texto falado em perguntas-faladas.json, no endereço do próprio enunciado: se a pergunta muda, ele deixa de valer ----
// Sem texto falado, a fala vai como null: não dá para gravar, e uma gravação já feita continua valendo.
const falado = JSON.parse(le('ferramentas/voz/perguntas-faladas.json')), enganosa = /[\d$%ºª°&+/=@#]|\p{Lu}{2}|(?<!\p{L})[B-DF-NP-Z](?!\p{L})/u;
for (const p of JSON.parse(le('perguntas.json'))) { const x = falado[p.q] || {}; grava(cola(p.q), x.fala || (enganosa.test(p.q) ? null : p.q.replace(/[“”"]/g, '')), { tipo: 'pergunta', linha: p.id, clima: 'pergunta', grupo: 'pergunta', nivel: p.n, dificeis: x.dificeis || [] }); }

// ---- nomes: um por linha, com as grafias de mesmo som; antes de dois-pontos, a pronúncia quando a grafia engana. A pronúncia também vale como grafia: há quem se chame Iuri ----
export const nomes = le('ferramentas/voz/nomes.txt').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => { const m = l.trim().match(/^(?:([^:]+):\s*)?(.+)$/), grafias = m[2].split(/\s*,\s*/); return { fala: m[1] || grafias[0], grafias: [...new Set(m[1] ? [...grafias, m[1]] : grafias)] }; });
export const lista = [...tomadas.values()];
if (basename(process.argv[1] || '') === 'roteiro.mjs') process.stdout.write(JSON.stringify({ falas: lista, nomes }, null, 1));
