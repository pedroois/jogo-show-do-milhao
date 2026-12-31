// Dois aparelhos, uma conta: joga ao acaso nas duas telas, com internet que cai, conta que demora, tela que some e memória apagada.
// No fim de cada história confere o que a pessoa esperaria: dinheiro não some calado, partida encerrada não volta, partida não anda para trás,
// as capas mostram o que a conta tem, e nenhuma tela fica gravando sem parar.
// node testes/aparelhos.cjs <semente> <histórias>. TELAS=3, PASSOS=90, SOZINHO=1 (uma pessoa que troca de aparelho), ADIANTA=3600000 (relógio da primeira tela, em ms)
const { chromium } = require('playwright'), RAIZ = `http://127.0.0.1:${process.env.PORTA || 4173}`, BASE = process.env.BASE || '/';
const semente = +process.argv[2] || 1, historias = +process.argv[3] || 30, OP = { base: BASE, telas: +(process.env.TELAS || 2), passos: +(process.env.PASSOS || 40), adianta: +(process.env.ADIANTA || 0), sozinho: process.env.SOZINHO === '1' };

// ---- a página de fora: um relógio só para todas as telas, e a conta que elas dividem ----
const FORA = op => {
  if (window !== top) return; const espera = window.setTimeout.bind(window), clona = x => JSON.parse(JSON.stringify(x)), congela = x => { if (x && typeof x === 'object') { Object.values(x).forEach(congela); Object.freeze(x); } return x; };
  window.op = op; window.T0 = new Date('2026-12-30T21:00:00').getTime(); window.real = ms => new Promise(ok => espera(ok, ms)); window.falhas = []; window.diario = []; window.telas = [];
  const sorteio = s => { const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f.poe = x => { s = x >>> 0 || 1; }; return f; };
  const R = window.R = sorteio(1), Rjogo = window.Rjogo = sorteio(7); // separados: o que o jogo sorteia não muda o que a pessoa faz
  window.falha = (o_que, dados) => falhas.push({ o_que, dados });

  const Tempo = window.Tempo = { t: 0, id: 0, fila: new Map() };
  Tempo.poe = (dono, f, ms, cada) => { const n = ++Tempo.id; Tempo.fila.set(n, { q: Tempo.t + Math.max(0, +ms || 0), n, f, dono, cada }); return n; }; Tempo.tira = n => { Tempo.fila.delete(n); };
  Tempo.anda = async ms => {
    const fim = Tempo.t + ms; for (;;) {
      let m = null; for (const x of Tempo.fila.values()) if (x.q <= fim && (!m || x.q < m.q || x.q === m.q && x.n < m.n)) m = x; if (!m) break;
      Tempo.t = Math.max(Tempo.t, m.q); if (m.cada) m.q = Tempo.t + m.cada; else Tempo.fila.delete(m.n);
      try { m.f(); } catch (e) { falha('exceção', String(e && e.stack || e).slice(0, 400)); } for (let k = 0; k < 12; k++) await null;
    } Tempo.t = fim;
  };

  const ate = window.ate = F => Math.max(...F.map(x => x.certas)); // até onde a partida foi, em algum dos aparelhos, quando acabou
  const Conta = window.Conta = {}; Conta.zera = () => Object.assign(Conta, { doc: null, versao: 0, gravadas: 0, partidas: {}, fins: {} });
  const foto = () => { const d = Conta.doc, vai = d && d.fins && d.jogo ? { ...d, jogo: JSON.stringify(d.jogo) } : d; return Object.freeze({ id: 'duvido', exists: d != null, data: () => d == null ? undefined : congela(clona(vai)), metadata: Object.freeze({ fromCache: false, hasPendingWrites: false }) }); };
  const muda = (d, quem) => { // anota o que a conta já soube: é disso que ela não pode esquecer
    d = clona(d); if (typeof d.jogo === 'string') d.jogo = JSON.parse(d.jogo); Conta.doc = d; Conta.versao++; Conta.gravadas++;
    for (const id in Conta.fins) { const F = Conta.fins[id]; if (d.jogo && d.jogo.id === id) F.voltou = F.gravado && d.jogo.ganho <= ate(F); else if (F.some(x => !x.valor || d.placar.some(l => l.nome === x.nome && l.valor === x.valor))) F.gravado = true; }
    if (d.jogo) { const g = Conta.partidas[d.jogo.id] = Conta.partidas[d.jogo.id] || { max: 0, nome: d.jogo.nome }; g.max = Math.max(g.max, d.jogo.ganho); } for (const t of telas) entrega(t);
  };
  const recebe = t => { t.vista = Conta.versao; for (const f of [...t.ouvem]) f(foto()); };
  const entrega = window.entrega = t => { if (t.acaminho) return; t.acaminho = true; Tempo.poe('conta', () => { t.acaminho = false; if (!t.fora && t.vista !== Conta.versao) { if (t.gravando) t.devendo = true; else recebe(t); } }, t.lenta ? 30000 * R() : 40 + R() * 400); };
  Conta.db = t => {
    const vida = t.vida, viva = () => t.vida === vida, erro = () => R() < .5 ? { code: 'unavailable', message: 'x' } : new Error('Load failed');
    const grava = (d, parte) => new Promise((ok, no) => {
      if (!viva()) return; d = clona(d); if (t.gravando) falha('duas gravações ao mesmo tempo', t.n); t.gravando = true;
      const fim = (f, ms) => Tempo.poe('conta', () => { t.gravando = false; if (t.devendo || t.vista !== Conta.versao) { t.devendo = false; entrega(t); } if (viva()) f(); }, ms);
      Tempo.poe('conta', () => {
        if (t.fora || !viva() && R() < .3) return fim(() => no(erro()), 200 + R() * 1500); if (parte && !Conta.doc) return fim(() => no({ code: 'invalid_argument', message: 'x' }), 0);
        muda(parte ? { ...Conta.doc, ...d } : d, t.n); if (R() < .03) return fim(() => no(new Error('Load failed')), 300); /* gravou, mas a resposta se perdeu */ fim(ok, 30 + R() * 200);
      }, 30 + R() * 500);
    });
    return Object.freeze({ doc: path => Object.freeze({ id: 'duvido', path, set: d => grava(d), update: d => grava(d, true),
      get: () => new Promise((ok, no) => Tempo.poe('conta', () => { if (viva()) t.fora ? no(erro()) : ok(foto()); }, 40 + R() * 300)),
      onSnapshot: f => { const chega = () => { if (!viva()) return; if (t.fora) return Tempo.poe('conta', chega, 900); t.ouvem.add(f); recebe(t); }; Tempo.poe('conta', chega, R() < .2 ? 2000 + R() * 25000 : 60 + R() * 900); return () => t.ouvem.delete(f); } }) });
  };
  window.acabou = (j, valor) => { (Conta.fins[j.id] = Conta.fins[j.id] || []).push({ nome: j.nome, valor, certas: j.ganho }); };
};

// ---- dentro de cada tela: o relógio, a memória e a conta são os de fora ----
const TELA = () => {
  if (window === top || window.__tela || !window.frameElement) return; window.__tela = true;
  const { Tempo, Conta, Rjogo } = top, t = top.telas[+window.frameElement.dataset.n], vida = t.vida, dono = `tela${t.n}/`, T0 = top.T0 + t.adianta, Data = Date;
  window.Date = class extends Data { constructor(...a) { a.length ? super(...a) : super(T0 + Tempo.t); } static now() { return Math.floor(T0 + Tempo.t); } }; performance.now = () => Tempo.t; Math.random = () => Rjogo();
  window.setTimeout = (f, ms = 0, ...a) => Tempo.poe(dono, () => f(...a), ms); window.setInterval = (f, ms, ...a) => Tempo.poe(dono, () => f(...a), ms, ms); window.clearTimeout = window.clearInterval = i => Tempo.tira(i);
  window.requestAnimationFrame = f => { const g = () => document.hidden ? Tempo.poe(dono, g, 400) : f(Tempo.t); return Tempo.poe(dono, g, 90); };
  window.AudioContext = window.webkitAudioContext = undefined; window.fetch = async () => ({ json: async () => JSON.parse(top.PERGUNTAS) });
  Object.defineProperty(window, 'localStorage', { value: { getItem: k => k in t.guardado ? t.guardado[k] : null, setItem: (k, x) => { if (t.vida === vida) t.guardado[k] = String(x); } } });
  let some = t.oculta; Object.defineProperty(Document.prototype, 'hidden', { get: () => some, configurable: true }); window.__some = x => { if (some === x) return; some = t.oculta = x; document.dispatchEvent(new Event('visibilitychange')); };
  window.addEventListener('error', e => top.falha('exceção', e.message)); window.addEventListener('unhandledrejection', e => top.falha('promessa', String(e.reason && e.reason.stack || e.reason).slice(0, 300)));
  const db = Conta.db(t); window.claude = Object.freeze({ use: q => new Promise(ok => Tempo.poe(dono, () => ok(q === 'db' ? db : q === 'user' ? Object.freeze({ id: async () => 'u1' }) : null), 20)) });
};

// ---- uma história: abre as telas, age ao acaso, sossega e confere ----
const HISTORIA = async s => {
  const { Tempo, Conta, R, Rjogo, op } = window, w = t => t.f.contentWindow, d = t => t.f.contentDocument, $ = (t, id) => d(t).getElementById(id), fase = t => d(t).body.dataset.fase, J = t => w(t).DV.jogo, joga = t => J(t).aceita && !d(t).body.classList.contains('curiosa');
  const abre = async t => {
    t.vida++; Object.assign(t, { ouvem: new Set(), vista: -1, gravando: false, devendo: false }); for (const [k, x] of Tempo.fila) if (x.dono === `tela${t.n}/`) Tempo.fila.delete(k); if (t.f) t.f.remove();
    t.f = document.createElement('iframe'); t.f.dataset.n = t.n; t.f.width = 390; t.f.height = 760; t.f.src = `${op.base}index.html?n=${t.n}`; document.body.append(t.f); for (let k = 0; k < 800 && !(w(t).DV && w(t).DV.jogo); k++) await real(4); w(t).DV.est.desenha = () => {};
  };
  const toca = async (t, id) => { const calma = J(t).calma; if (calma) await Tempo.anda(calma + 20); const e = $(t, id); if (!e || e.disabled || !e.getClientRects().length) return; e.click(); for (let k = 0; k < 10; k++) await null; };
  const espera = async (t, fases, max = 60000) => { for (let k = 0; k < max && !(fases.includes(fase(t)) || fases.includes('joga') && J(t).aceita); k += 500) await Tempo.anda(500); };
  const responde = async (t, certo) => { const c = w(t).DV.certa(J(t).j), b = [...d(t).querySelectorAll('.tecla:not(.metade)')].find((x, i) => !x.classList.contains('cortada') && (i === c) === certo); b.click(); await Tempo.anda(700); if (J(t).aceita) { b.click(); await espera(t, ['resultado', 'final', 'inicio']); } };
  const sai = async t => { await toca(t, 'b-pausa'); await Tempo.anda(400); await toca(t, 'b-sair'); }, rede = (t, fora) => { t.fora = fora; w(t).dispatchEvent(new (w(t).Event)(fora ? 'offline' : 'online')); if (!fora) entrega(t); };
  const age = async t => {
    const r = R(), q = R(), f = fase(t); let a; const faz = async (nome, f) => { a = nome; await f(); };
    if (r < .05) await faz(t.fora ? 'volta a internet' : 'cai a internet', () => rede(t, !t.fora));
    else if (r < .10) await faz(t.oculta ? 'aparece' : 'some', () => w(t).__some(!t.oculta));
    else if (r < .14) await faz(q < .6 ? 'fecha, perde a memória e reabre' : 'fecha e reabre', async () => { w(t).__some(true); await Tempo.anda(1200 + R() * 2500); if (q < .6) t.guardado = {}; t.oculta = false; await abre(t); await Tempo.anda(R() < .5 ? 3000 : 800); });
    else if (r < .17) await faz(t.lenta ? 'conta volta ao normal' : 'conta demora', () => { t.lenta = !t.lenta; });
    else if (r < .27) await faz('espera', () => Tempo.anda(q < .7 ? 4000 * q : 60000 * R()));
    else if (t.oculta) await faz('aparece', () => w(t).__some(false));
    else if (f === 'inicio' && q < .12) await faz('muda o som', async () => { await toca(t, 'b-opcoes'); $(t, 'o-som').click(); await Tempo.anda(400); await toca(t, 'b-volta'); });
    else if (f === 'inicio' && q < .24 && !$(t, 'b-novo').hidden) await faz('encerra na capa', async () => { await toca(t, 'b-novo'); await Tempo.anda(600); if (/Toque de novo/.test($(t, 'b-novo').textContent)) await toca(t, 'b-novo'); });
    else if (f === 'inicio') await faz($(t, 'b-entrar').textContent, async () => { await toca(t, 'b-entrar'); await espera(t, ['joga', 'resultado', 'inicio', 'final'], 40000); });
    else if (f === 'pergunta' && joga(t)) {
      const aberta = d(t).querySelector('dialog[open]'); if (aberta) aberta.close();
      if (q < .72) await faz('acerta', () => responde(t, true)); else if (q < .84) await faz('erra', () => responde(t, false)); else if (q < .9) await faz('sai para continuar depois', () => sai(t));
      else if (q < .96) await faz('para na pergunta', async () => { await toca(t, 'b-parar'); await Tempo.anda(400); await toca(t, 'b-levar'); await Tempo.anda(5000); }); else await faz('pensa', () => Tempo.anda(R() * 20000));
    } else if (f === 'pergunta' && J(t).aceita) await faz('não quer saber', () => toca(t, 'b-naosaber'));
    else if (f === 'resultado') {
      if (q < .62) await faz('segue', async () => { await toca(t, 'b-segue'); await espera(t, ['joga', 'inicio'], 40000); }); else if (q < .7) await faz('garante', () => toca(t, 'b-garante'));
      else if (q < .78) await faz('para na placa', async () => { await toca(t, 'b-para'); await Tempo.anda(400); await toca(t, 'b-levar'); }); else if (q < .9) await faz('sai para continuar depois', () => sai(t)); else await faz('fica na placa', () => Tempo.anda(R() * 9000));
    } else if (f === 'final' && q < .3) await faz('joga de novo', async () => { await toca(t, 'b-denovo'); await espera(t, ['joga', 'inicio'], 40000); }); else if (f === 'final' && q < .55) await faz('volta ao início', () => toca(t, 'b-inicio'));
    else await faz('assiste', () => Tempo.anda(3000));
    await Tempo.anda(R() < .3 ? 20 : R() * 1500); const j = J(t).j; diario.push(`${Math.round(Tempo.t / 1000)}s tela ${t.n}: ${a} → ${fase(t)}${j ? ` ${String(j.id).slice(-4)} com ${j.ganho}` : ''}`);
  };

  for (const t of telas) { t.vida = -1; t.f.remove(); } await real(5); Tempo.fila.clear(); Tempo.t = 1000; R.poe(s); Rjogo.poe(s * 31 + 17); diario.length = telas.length = 0; Conta.zera(); const antes = falhas.length;
  for (let n = 0; n < op.telas; n++) telas.push({ n, vida: 0, guardado: {}, fora: false, lenta: false, oculta: false, adianta: n ? 0 : op.adianta }); for (const t of telas) await abre(t); await Tempo.anda(3500);
  let t = telas[0]; for (let k = 0; k < op.passos; k++) {
    if (R() < (op.sozinho ? .12 : .35)) { const outra = telas[R() * telas.length | 0]; if (op.sozinho && outra !== t) { w(t).__some(true); w(outra).__some(false); await Tempo.anda(1500 + R() * 4000); } t = outra; } await age(t);
  }
  for (const t of telas) { t.lenta = false; if (t.fora) rede(t, false); } await Tempo.anda(20000); for (const t of telas) w(t).__some(true); await Tempo.anda(8000); const g0 = Conta.gravadas; for (const t of telas) w(t).__some(false); await Tempo.anda(60000);

  const doc = Conta.doc || { placar: [], jogo: null }, P = w(telas[0]).DV.PREMIOS, tem = (nome, v) => doc.placar.some(l => l.nome === nome && l.valor >= v) || doc.placar.length >= 5 && doc.placar.every(l => l.valor >= v); // o placar guarda os cinco maiores
  const naTela = (id, certas) => telas.some(t => { const g = J(t).j || J(t).M.jogo; return g && g.id === id && g.ganho >= certas; }); // aberta em algum aparelho, que grava no próximo toque
  if (Conta.gravadas - g0 > 6) falha('gravando sem parar', Conta.gravadas - g0);
  for (const id in Conta.partidas) {
    const g = Conta.partidas[id], F = Conta.fins[id], aqui = doc.jogo && doc.jogo.id === id, x = { partida: id.slice(-4), certas: g.max, fins: F, conta: doc.jogo && [doc.jogo.id.slice(-4), doc.jogo.ganho], placar: doc.placar.map(l => l.valor) }; if (!g.max) continue;
    if (F && ate(F) >= g.max) { if (aqui && F.voltou) falha('partida encerrada voltou', x); else if (F.gravado && !F.some(y => tem(y.nome, y.valor))) falha('prêmio sumiu do placar', x); }
    else if ((aqui ? doc.jogo.ganho < g.max : !tem(g.nome, P[g.max])) && !naTela(id, g.max)) falha(aqui ? 'partida andou para trás' : 'dinheiro sumiu calado', x);
  }
  for (const t of telas) if (fase(t) === 'inicio') { const resumo = g => g ? g.id + g.ganho : '', a = J(t).M.jogo; if (resumo(a) !== resumo(doc.jogo)) falha('capa diferente da conta', { tela: t.n, capa: resumo(a), conta: resumo(doc.jogo) }); }
  for (const f of falhas.slice(antes)) Object.assign(f, { semente: s, diario: [...diario] }); return falhas.length - antes;
};

(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 820, height: 780 }, reducedMotion: 'reduce', locale: 'pt-BR' }), p = await ctx.newPage(), t0 = Date.now(); let feitas = 0, ruins = 0;
  await p.route('**/dois-aparelhos', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><title>dois aparelhos</title>' }));
  await p.route('**/js/jogo.js*', async r => { const s = await (await r.fetch()).text(), marca = 'j.fim = true;'; if (s.split(marca).length !== 2) throw new Error('não achei onde a partida acaba'); r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: s.replace(marca, marca + ' top.acabou(j, valor);') }); });
  await p.addInitScript(FORA, OP); await p.addInitScript(TELA); await p.goto(RAIZ + '/dois-aparelhos'); await p.evaluate(async base => { window.PERGUNTAS = await (await fetch(base + 'perguntas.json')).text(); }, BASE); await p.evaluate(`window.historia = ${HISTORIA}`);
  for (let k = 0; k < historias && Date.now() - t0 < 50000; k++) { const s = process.env.SO ? +process.env.SO : semente * 7919 + k * 104729; feitas++; if (await p.evaluate(s => historia(s), s)) ruins++; }
  const falhas = await p.evaluate(() => falhas), soma = {}; for (const f of falhas) { if (!soma[f.o_que]) console.log(`FALHA ${f.o_que} (semente ${f.semente}; para repetir só esta: SO=${f.semente})\n   ${JSON.stringify(f.dados)}\n   ${(f.diario || ['ao fechar a história anterior']).join('\n   ')}`); soma[f.o_que] = (soma[f.o_que] || 0) + 1; }
  console.log(`${feitas} histórias com ${OP.telas} telas em ${Math.round((Date.now() - t0) / 1000)} s, ${ruins} com falha`, ruins ? JSON.stringify(soma) : ''); await br.close(); process.exit(ruins || !feitas ? 1 : 0);
})();
