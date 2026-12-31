// Gravações de mentira, para testar o motor de voz sem depender dos arquivos de vozes/: o índice cobre todas as falas do roteiro, e cada uma dura o que duraria.
const { execFileSync } = require('node:child_process'), { join } = require('node:path');
let pronto = null;
function indice() { // o mesmo formato que ferramentas/voz/ escreve em vozes/indice.json
  if (pronto) return pronto; const r = JSON.parse(execFileSync('node', [join(__dirname, '../ferramentas/voz/roteiro.mjs')], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] })), falas = {}, nomes = {}, climas = [...new Set(r.falas.map(f => f.clima))]; let ini = 0;
  for (const { chave, tela, clima } of r.falas) { let t = 0; falas[chave] = [0, ini, 64, tela.length * 62 + 200, climas.indexOf(clima), ...tela.split(' ').map(w => { const q = t; t += w.length * 6 + 5; return q; })]; ini += 64; }
  for (const n of ['ana', 'beto', 'mariana', 'ze', 'bia']) { nomes[n] = [0, ini, 64, 500]; ini += 64; }
  return pronto = { climas, arquivos: ['teste.mp3'], falas, nomes };
}
// Corre dentro da página, antes do jogo. modo: 'boa', 'devagar' (cada trecho leva 0,9 s), 'lenta' (nunca chega), 'erro' (o servidor recusa) ou 'inteira' (o servidor manda o arquivo todo).
const naPagina = ({ indice, modo }) => {
  const busca = window.fetch, todas = [...Object.values(indice.falas), ...Object.values(indice.nomes)], total = Math.max(...todas.map(g => g[1] + g[2])), tudo = new ArrayBuffer(total), vista = new DataView(tudo); for (const g of todas) vista.setUint32(g[1], g[3]); // cada trecho leva escrito quanto dura: se chegar o trecho errado, aparece
  window.__pedidos = []; window.__ditas = [];
  window.fetch = (u, o = {}) => { u = String(u); if (!u.startsWith('vozes/')) return busca.call(window, u, o); if (u.endsWith('indice.json')) return Promise.resolve({ ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(indice)) });
    const [a, b] = /bytes=(\d+)-(\d+)/.exec((o.headers || {}).Range || 'bytes=0-' + (total - 1)).slice(1).map(Number); __pedidos.push([a, b - a + 1]); if (modo === 'lenta') return new Promise(() => {}); if (modo === 'erro') return Promise.resolve({ ok: false, status: 503 });
    const r = () => (modo === 'inteira' ? { ok: true, status: 200, arrayBuffer: async () => tudo.slice(0) } : { ok: true, status: 206, arrayBuffer: async () => tudo.slice(a, b + 1) }); return modo === 'devagar' ? new Promise(ok => setTimeout(() => ok(r()), 900)) : Promise.resolve(r()); };
  let som; Object.defineProperty(window, 'DV', { configurable: true, get: () => som, set: v => { som = v; let S; Object.defineProperty(v, 'som', { configurable: true, enumerable: true, get: () => S, set: x => { S = x; x.decodifica = async b => ({ duration: new DataView(b).getUint32(0) / 1000 }); x.fala = partes => { const d = { partes: partes.length, em: partes[0].em * 1000, quando: performance.now(), calada: false, dura: Math.max(...partes.map(q => (q.em + q.b.duration) * 1000)), texto: document.getElementById('ouve').textContent, fase: document.body.dataset.fase }; __ditas.push(d); x.abaixa(.25); return { para() { d.calada = performance.now(); } }; }; } }); } });
};
module.exports = { indice, naPagina };
