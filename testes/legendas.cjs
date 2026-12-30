// Corre dentro da página, com uma pergunta aberta: mostra cada fala da apresentadora e mede as linhas da legenda.
// Ruim é a que deixa uma palavra sozinha embaixo ou passa de três linhas. Usado por telas.cjs (Chromium) e safari.cjs (WebKit).
module.exports = () => {
  const d = { nome: 'Mariana', letra: 'B', certa: 'C', premio: 'R$\u00a0300\u00a0mil', ganho: 'R$\u00a0200\u00a0mil', garantido: 'R$\u00a010\u00a0mil', perde: 'R$\u00a0190\u00a0mil' }, fala = DV.fala, ruins = []; let n = 0, tres = 0;
  for (const t of Object.values(DV.FALAS).flat()) {
    const texto = t.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? ''); DV.fala = () => texto; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'AB'[n++ % 2], bubbles: true }));
    const L = []; for (const i of document.querySelectorAll('#fala i')) { const r = i.getBoundingClientRect(), u = L.at(-1); if (u && Math.abs(u.y - r.top) < 6) u.d = r.right; else L.push({ y: r.top, e: r.left, d: r.right }); }
    const w = L.map(l => Math.round(l.d - l.e)); if (L.length === 3) tres++; if (document.getElementById('fala').textContent !== texto) ruins.push(['não apareceu', texto]); else if (L.length > 3 || (L.length > 1 && w.at(-1) < Math.max(...w) * .45)) ruins.push([texto, w]);
  }
  DV.fala = fala; return { falas: n, tres, ruins };
};
