// Quantas vezes a plateia acerta em cada degrau, sozinha e depois das cartas. node testes/plateia.cjs
global.window = global; require('../js/regras.js'); const D = global.DV, N = 20000; let ruins = 0;
for (let n = 1; n <= 12; n++) { const acertos = [0, 0]; for (let i = 0; i < N; i++) for (const com of [0, 1]) { const j = D.novo('x'); j.n = n; j.perg = { id: 'a', ordem: D.embaralha([0, 1, 2, 3]), cortadas: [], votos: null }; if (com) { D.cartas(j); D.vira(j, i % 4); } const v = D.plateia(j); if (v.reduce((a, b) => a + b) !== 100 || j.perg.cortadas.some(k => v[k]) || j.perg.cortadas.includes(0)) ruins++; if (v[0] === Math.max(...v)) acertos[com]++; }
  console.log(`degrau ${String(n).padStart(2)}: só plateia ${(acertos[0] / N * 100).toFixed(0)}%, cartas e plateia ${(acertos[1] / N * 100).toFixed(0)}%`); }
if (ruins) { console.log(`${ruins} votações erradas: não somam 100, votam em letra cortada ou cortam a certa`); process.exit(1); }
