// Confere as gravações da Áurea, sem navegador: node testes/vozes.mjs
// Toda fala, pergunta e nome precisa de um trecho no índice, e cada trecho precisa ser um MP3 inteiro, com a legenda na ordem e dentro da duração.
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { lista, nomes, DV } from '../ferramentas/voz/roteiro.mjs';
const PASTA = new URL('../vozes/', import.meta.url); if (!existsSync(new URL('indice.json', PASTA))) { console.log('sem gravações: o jogo usa só a legenda'); process.exit(1); }
const I = JSON.parse(readFileSync(new URL('indice.json', PASTA))), A = I.arquivos.map(f => readFileSync(new URL(f, PASTA))), ruins = [], faltam = [], ruim = (o, q) => { ruins.push(`${o}: ${q}`); }, usados = new Map();
const TAXA = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000], TAXA2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
function dura(b) { // soma os quadros do MP3; qualquer byte fora de um quadro é erro
  let p = 0, s = 0; while (p < b.length) { if (b[p] !== 0xff || (b[p + 1] & 0xe6) !== 0xe2) return -1; const v1 = (b[p + 1] & 0x18) === 0x18, hz = HZ[b[p + 2] >> 2 & 3] / (v1 ? 1 : (b[p + 1] & 0x18) === 0x10 ? 2 : 4), kbps = (v1 ? TAXA : TAXA2)[b[p + 2] >> 4], amostras = v1 ? 1152 : 576; if (!kbps || !hz) return -1; p += Math.floor(amostras / 8 * kbps * 1000 / hz) + (b[p + 2] >> 1 & 1); s += amostras / hz; }
  return p === b.length ? s * 1000 : -1;
}
function trecho(o, g) {
  if (!g) { faltam.push(o); return; } const [arq, ini, n, ms] = g; if (!A[arq] || ini < 0 || n < 400 || ini + n > A[arq].length) return ruim(o, 'trecho fora do arquivo'); const d = dura(A[arq].subarray(ini, ini + n));
  if (d < 0) return ruim(o, 'não é um MP3 inteiro'); if (Math.abs(d - ms) > 120) ruim(o, `dura ${Math.round(d)} ms, e o índice diz ${ms}`); if (ms < 250 || ms > 22000) ruim(o, `duração estranha: ${ms} ms`); usados.set(arq + ':' + ini, n); return ms;
}
for (const x of lista) {
  const g = I.falas[x.chave], ms = trecho(x.tela, g); if (!ms) continue; const q = g.slice(5), n = x.tipo === 'pergunta' ? 0 : x.tela.split(' ').length; // a pergunta já está na tela, sem legenda
  if (I.climas[g[4]] !== x.clima) ruim(x.tela, `clima ${I.climas[g[4]]}, e o roteiro pede ${x.clima}`); if (q.length !== n) ruim(x.tela, `${q.length} tempos para ${n} palavras`); if (q.some((t, i) => t < 0 || t < (q[i - 1] || 0) || t * 10 > ms)) ruim(x.tela, 'legenda fora de ordem: ' + q);
  const letras = (x.fala || '').replace(/[^\p{L}]/gu, '').length, ritmo = ms / letras; if (letras > 12 && (ritmo < 38 || ritmo > 230)) ruim(x.tela, `ritmo estranho: ${Math.round(ritmo)} ms por letra`);
}
// Cada gravação de nome é de uma linha só de nomes.txt. Senão, “Mariá”, sem gravação, passaria por gravada com a voz de “Maria”.
const { palavras, semAcento } = DV.voz, exata = n => I.nomes[palavras(n).join(' ')], lisa = n => I.nomes[palavras(semAcento(n)).join(' ')], dono = new Map(); let grafias = 0;
for (const acha of [exata, lisa]) nomes.forEach((g, i) => { for (const n of g.grafias) { const e = acha(n); if (e && !dono.has(e + '')) dono.set(e + '', i); } });
nomes.forEach((g, i) => { for (const n of g.grafias) { grafias++; const e = exata(n) || lisa(n); trecho('nome ' + n, e && dono.get(e + '') === i ? e : null); } });
const sobra = Object.keys(I.falas).length - lista.length; if (sobra > 0) ruim('índice', `${sobra} falas a mais que o roteiro`);
for (const f of readdirSync(PASTA)) if (f !== 'indice.json' && !I.arquivos.includes(f)) ruim(f, 'arquivo que ninguém usa');
const peso = A.reduce((s, b) => s + b.length, 0), usado = [...usados.values()].reduce((s, n) => s + n, 0); if (usado !== peso) ruim('arquivos', `${peso - usado} bytes sem dono`);
if (faltam.length) console.log(`${faltam.length} sem gravação (aparecem só na legenda): ${faltam.slice(0, 12).join(' | ')}${faltam.length > 12 ? ' | …' : ''}`); for (const r of ruins.slice(0, 40)) console.log(' -', r);
console.log(`${lista.length} falas, ${grafias} grafias de nomes, ${A.length} arquivos, ${(peso / 1e6).toFixed(1)} MB, ${ruins.length + faltam.length} problemas`); process.exit(ruins.length || faltam.length ? 1 : 0);
