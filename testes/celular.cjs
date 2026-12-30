// Celular em tempo real: abre o jogo, toca, segura e monta folhas de fotos.
const { chromium, devices } = require('playwright'); const fs = require('node:fs');
const URL = `http://127.0.0.1:${process.env.PORTA || 4173}/index.html`;
async function abre({ w = 390, h = 844, dpr = 2, estado = null, reduz = false, toque = true, pausa = 0, antes = null } = {}) {
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: toque, isMobile: toque, reducedMotion: reduz ? 'reduce' : 'no-preference', locale: 'pt-BR' });
  const p = await ctx.newPage(); p.erros = []; p.on('pageerror', e => { p.erros.push(e.message); console.log('[erro]', e.message, (e.stack || '').split('\n')[1] || ''); }); p.on('console', m => { if (m.type() === 'error') { p.erros.push(m.text()); console.log('[console]', m.text()); } });
  if (estado) await p.addInitScript(s => { try { if (!localStorage.getItem('duvido.v1')) localStorage.setItem('duvido.v1', s); } catch {} }, JSON.stringify(estado)); if (antes) await p.addInitScript(antes);
  await p.goto(URL); await p.waitForFunction(() => window.DV && DV.jogo && !document.getElementById('b-entrar').disabled); await p.evaluate(() => document.fonts.ready); if (pausa) await p.waitForTimeout(pausa); p.br = br; return p;
}
// dedo de verdade: pointerdown, espera, pointerup, via CDP
async function dedo(p, sel, ms = 60, i = 0) { const el = p.locator(sel).nth(i), b = await el.boundingBox(); if (!b) throw new Error('sem caixa: ' + sel); const x = b.x + b.width / 2, y = b.y + b.height / 2; if (!p.cdp) p.cdp = await p.context().newCDPSession(p); await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
async function folha(fotos, saida, col = fotos.length, larg = 0) { const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 400, height: 300 } }); await p.setContent(`<body style="margin:0;background:#777;display:inline-grid;grid-template-columns:repeat(${col},max-content);gap:8px;padding:8px;font:13px sans-serif">${fotos.map(([n, b]) => `<figure style="margin:0"><img style="display:block;${larg ? `width:${larg}px` : ''}" src="data:image/png;base64,${b.toString('base64')}"><figcaption style="background:#fff">${n}</figcaption></figure>`).join('')}`); await p.waitForTimeout(200); const b = await p.locator('body').boundingBox(); await p.setViewportSize({ width: Math.ceil(b.width), height: Math.ceil(b.height) }); await p.screenshot({ path: saida }); await br.close(); }
const jogando = p => p.waitForFunction(() => DV.jogo.aceita, null, { timeout: 30000 });
const certa = p => p.evaluate(() => DV.certa(DV.jogo.j)); // posição da certa na tela
module.exports = { abre, dedo, folha, jogando, certa, URL };
