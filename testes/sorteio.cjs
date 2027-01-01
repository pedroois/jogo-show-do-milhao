// O sorteio repete pergunta? Joga muitos programas seguidos com as regras de verdade. node testes/sorteio.cjs
// Enquanto houver pergunta inédita de um valor, nenhuma volta. Quando acabam, voltam primeiro as que saíram há mais tempo.
global.window = global; require('../js/regras.js'); const D = global.DV, banco = require('../perguntas.json'), cabem = {}; let ruins = 0; const falha = m => { if (ruins++ < 10) console.log(m); };
for (const p of banco) cabem[p.n] = (cabem[p.n] || 0) + 1;
for (let pessoa = 0; pessoa < 40; pessoa++) {
  const vistos = new Set(), saiu = new Map(), vez = {}; let primeira = 0;
  for (let g = 1; g <= 400; g++) {
    const j = D.novo('x'), nesta = new Set(); for (let n = 1; n <= 12; n++) {
      j.n = n; for (let pulos = Math.random() < .12 ? 2 : 1; pulos--;) { // às vezes a pessoa pula, e sai outra do mesmo valor
        j.perg = null; const p = D.sorteia(j, banco, vistos), t = vez[n] = (vez[n] || 0) + 1, antes = saiu.get(p.id); if (p.n !== n) falha(`${p.id} saiu no degrau ${n}`); if (nesta.has(p.id)) falha(`${p.id} saiu duas vezes no mesmo programa`); nesta.add(p.id);
        if (antes == null ? t > cabem[n] : t <= cabem[n]) falha(`degrau ${n}, sorteio ${t} de ${cabem[n]}: ${p.id} ${antes == null ? 'ainda era inédita' : 'já tinha saído'}`); if (antes && !primeira) primeira = g; if (antes && t - antes < cabem[n] * .6) falha(`degrau ${n}: ${p.id} voltou depois de ${t - antes} sorteios, com ${cabem[n]} perguntas`); saiu.set(p.id, t);
      }
      if (Math.random() > .9) break; // errou ou parou
    }
  }
  if (!pessoa) console.log(`a primeira repetida veio no programa ${primeira}`);
}
console.log(ruins ? `${ruins} problema(s)` : `${banco.length} perguntas, nenhuma volta antes da hora`); process.exitCode = ruins ? 1 : 0;
