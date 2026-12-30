// Áurea Valente, a apresentadora do Duvido. Desenho em canvas, com rosto articulado.
// Origem: centro do peito, na linha da bancada. y cresce para baixo.
window.DV = window.DV || {};
{
  const TAU = Math.PI * 2, cache = new Map();
  const P = d => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const memo = new Map();
  const mistura = (a, b, t) => { const q = Math.round(t * 48), id = a + b + q; let r = memo.get(id); if (r) return r; const A = hex(a), B = hex(b), u = q / 48; r = '#' + A.map((v, i) => Math.round(Math.sqrt(v * v * (1 - u) + B[i] * B[i] * u)).toString(16).padStart(2, '0')).join(''); if (memo.size > 4000) memo.clear(); memo.set(id, r); return r; };
  const oval = (c, x, y, rx, ry, cor, rot = 0) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); };
  const linha = (c, cor, w, f, ponta = 'round') => { c.strokeStyle = cor; c.lineWidth = w; c.lineCap = ponta; c.lineJoin = 'round'; c.beginPath(); f(c); c.stroke(); };
  const poli = (c, cor, ...p) => { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); };
  const caixa = (c, x, y, w, h, cor, r = 0) => { c.fillStyle = cor; if (r && c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h); };

  const PELE = '#8B5135', PELE_S = '#5E3122', PELE_L = '#B87450', CABELO = '#ECE8F1', BATOM = '#A3213F', BATOM_L = '#C93A57';
  const ROSTO = P('M-41-30C-45-10-45 6-40 21-35 37-20 52-7 56-3 57 3 57 7 56 20 52 35 37 40 21 45 6 45-10 41-30 38-52 20-62 0-62-20-62-38-52-41-30Z');
  const CABELO_TRAS = P('M-45 4C-58-22-60-62-38-82-14-102 30-104 50-82 66-64 62-24 47 4L38 10-38 10Z');
  const CABELO_FRENTE = P('M-46 0C-61-27-60-64-37-83-13-103 33-105 52-81 66-62 61-25 47 1 46-10 45-19 41-27 41-22 40-19 38-16 37-27 33-35 27-41 28-36 27-32 25-29 15-34 2-37-7-44-6-39-7-35-9-32-18-36-25-42-29-50-34-42-37-33-37-24-40-28-41-31-41-34-44-23-45-12-46 0Z');
  const TERNO = P('M-126 70C-128 10-122-44-104-64-96-72-70-72-54-77L-24-92 0-40 24-92 54-77C70-72 96-72 104-64 122-44 128 10 126 70Z');
  const COLO = P('M-14-134L14-134C14-116 14-104 24-91L0-45-24-91C-14-104-14-116-14-134Z');
  const LAPELA_E = P('M-25-94C-34-84-42-72-46-58L-68-60-52-34C-40-6-20 30-2 70L6 70C-4 20-14-30-19-84Z');
  const LAPELA_D = P('M25-94C34-84 42-72 46-58L68-60 52-34C40-6 20 30 2 70L-6 70C4 20 14-30 19-84Z');

  // sorriso, abre, torto: boca. sobrE/D: altura da sobrancelha; franze: juntas e baixas.
  const BASE = { olharX: 0, olharY: 0, vira: 0, inclina: 0, sobe: 0, palpE: .84, palpD: .84, sobrE: 0, sobrD: 2, franze: 0, sorriso: .15, abre: 0, torto: .25, ficha: 1, fichaY: 0, respira: 0, perto: 0 };
  const CARAS = {
    neutra: {},
    apresenta: { sorriso: .75, abre: .28, sobrE: 4, sobrD: 5, palpE: .9, palpD: .9, vira: .1 },
    le: { olharY: .95, olharX: .5, palpE: .7, palpD: .7, sobrE: 2, sobrD: 2, inclina: .05, sobe: 3, torto: .1 },
    espera: { sorriso: .05, torto: .4, sobrD: 5, vira: -.12, inclina: -.03 },
    duvida: { sobrD: 9, sobrE: -5, palpE: .56, palpD: .98, torto: .85, sorriso: .05, inclina: .09, vira: .18, franze: .25 },
    encara: { palpE: .58, palpD: .58, franze: .85, sobrE: -4, sobrD: -4, sorriso: -.12, torto: 0, sobe: 3, perto: 1 },
    seria: { palpE: .74, palpD: .74, franze: .4, sorriso: -.35, torto: 0 },
    sorri: { sorriso: 1, abre: .34, palpE: .62, palpD: .62, sobrE: 6, sobrD: 7, inclina: -.04 },
    surpresa: { palpE: 1.26, palpD: 1.26, sobrE: 12, sobrD: 12, abre: .6, sorriso: .1, sobe: -4 },
    lamenta: { palpE: .62, palpD: .62, sobrE: 5, sobrD: 5, franze: -.8, sorriso: -.5, torto: 0, olharY: .5, inclina: -.08, sobe: 4 },
    aponta: { sorriso: .3, torto: .6, sobrD: 8, sobrE: 2, palpE: .8, palpD: .9, vira: -.2 },
  };

  function olho(c, s, p, luz) {
    const tx = p.vira * 5, x = s * 19 + tx, y = -6, a = s < 0 ? p.palpE : p.palpD, k = 1 - Math.max(0, s * p.vira) * .16;
    const xi = x - s * 11.5 * k, xo = x + s * 13 * k, yi = y + 2.4, yo = y - 2.6, up = y - 14.5 * a, dn = y + 9.5 * Math.min(1, a * 1.05);
    c.globalAlpha = .42; c.fillStyle = luz; c.beginPath(); c.moveTo(xi - s * 1, yi - 2); c.quadraticCurveTo(x, up - 8, xo + s * 4, yo - 5); c.quadraticCurveTo(x, up + 1, xi, yi); c.fill(); c.globalAlpha = 1;
    if (a > .14) {
      c.save(); c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo(x - s * 1.5, up, xo, yo); c.quadraticCurveTo(x + s * 1, dn, xi, yi); c.closePath(); c.fillStyle = '#FBF1E8'; c.fill(); c.clip();
      const ix = x + p.olharX * 4.6, iy = y - 1.6 + p.olharY * 3.6; oval(c, ix, iy, 6.9, 6.9, '#4A2415'); oval(c, ix, iy, 5.4, 5.4, '#2E140B'); oval(c, ix, iy, 3.1, 3.1, '#0D0504'); oval(c, ix - 2.3, iy - 2.6, 1.9, 1.9, '#fff'); oval(c, ix + 2.6, iy + 2.4, .9, .9, '#ffffffaa');
      linha(c, 'rgba(40,14,10,.34)', 5, q => { q.moveTo(xi, yi - 1); q.quadraticCurveTo(x - s * 1.5, up + 1, xo, yo); }); c.restore();
      linha(c, 'rgba(50,20,14,.5)', 1.2, q => { q.moveTo(xo, yo + .5); q.quadraticCurveTo(x + s, dn, xi, yi); });
    }
    const cy = a > .14 ? up : y + 7; linha(c, '#160A08', 3.1, q => { q.moveTo(xi, yi); q.quadraticCurveTo(x - s * 1.5, cy, xo, yo); q.lineTo(xo + s * 4.5, yo - 4.6); });
  }
  function sobrancelha(c, s, p) {
    const h = s < 0 ? p.sobrE : p.sobrD, f = p.franze, x = s * 20 + p.vira * 5; c.save(); c.translate(x - s * f * 1.8, -25 - h + Math.max(0, f) * 3.4); c.rotate(s * (f * .24 + h * .008));
    c.fillStyle = '#2A1510'; c.beginPath(); c.moveTo(-s * 13, 3.6); c.quadraticCurveTo(-s * 12, -1.8, -s * 9, -2.4); c.quadraticCurveTo(s * 4, -7.4, s * 16, 1.4); c.quadraticCurveTo(s * 4, -2.4, -s * 7, 3); c.quadraticCurveTo(-s * 11, 4.6, -s * 13, 3.6); c.fill(); c.restore();
  }
  function boca(c, p) {
    const x = p.vira * 5.5, y = 32.5, s = p.sorriso, a = Math.max(0, p.abre), L = [x - 15.5 - s * 2.6, y - s * 3.6 + .5], R = [x + 15.5 + s * 2.6, y - s * 3.6 - p.torto * 3.4 + .5], my = y + 1.4 + s * 2.6, up = y - 4.6 - a * 1.4;
    if (a > .05) { c.save(); c.beginPath(); c.moveTo(...L); c.quadraticCurveTo(x, my - .6, ...R); c.quadraticCurveTo(x, my + a * 24, ...L); c.fillStyle = '#35090F'; c.fill(); c.clip(); c.fillStyle = '#FFF8F0'; c.beginPath(); c.ellipse(x, my - 3 + a * 1.5, 14, 6.4, 0, 0, TAU); c.fill(); if (a > .4) oval(c, x, my + a * 15, 8, 5, '#B0485A'); c.restore(); }
    c.fillStyle = BATOM; c.beginPath(); c.moveTo(...L); c.bezierCurveTo(x - 9, up + .6, x - 4.5, up - 1.8, x, up + .8); c.bezierCurveTo(x + 4.5, up - 1.8, x + 9, up + .6, ...R); c.quadraticCurveTo(x, my, ...L); c.fill();
    c.fillStyle = BATOM_L; c.beginPath(); c.moveTo(...L); c.quadraticCurveTo(x, my + a * 24, ...R); c.quadraticCurveTo(x, my + a * 23 + 12.5 - Math.abs(s) * 1.5, ...L); c.fill();
    c.fillStyle = 'rgba(255,225,220,.4)'; c.beginPath(); c.ellipse(x - 3, my + a * 22.5 + 4.6 - Math.abs(s), 5, 1.4, -.05, 0, TAU); c.fill(); linha(c, '#4A0D18', 1.5, q => { q.moveTo(L[0] - .5, L[1]); q.quadraticCurveTo(x, my + (a > .05 ? -.5 : .3), R[0] + .5, R[1]); });
    if (s > .5) linha(c, 'rgba(60,24,16,.45)', 1.8, q => { for (const [k, X] of [[-1, L], [1, R]]) { q.moveTo(X[0] + k * 4, X[1] - 7); q.quadraticCurveTo(X[0] + k * 8, X[1] - 1, X[0] + k * 5, X[1] + 5); } });
  }
  // cartão de perguntas na mão direita dela
  function ficha(c, p, luz, escuro) {
    if (p.ficha < .02) return; c.save(); c.translate(70, 24 + (1 - p.ficha) * 130 + p.fichaY - p.respira * 1.2); c.rotate(.15); const lado = p.fichaVira || 0, kx = Math.cos(lado * Math.PI);
    c.save(); c.scale(kx, 1); caixa(c, -31, -48, 66, 92, 'rgba(10,0,4,.35)', 7); caixa(c, -34, -50, 66, 92, '#FFFDF8', 7); caixa(c, -29, -45, 56, 82, luz, 4); c.fillStyle = escuro; c.font = '900 50px Archivo, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.scale(kx < 0 ? -1 : 1, 1); c.fillText('?', -1, -2); c.restore(); c.restore();
    for (let i = 0; i < 4; i++) { const y = -4 + i * 11.5; linha(c, PELE_S, 12, q => { q.moveTo(39, y + 1.5); q.lineTo(24 + i * 1.6, y + .5); }); linha(c, PELE, 10.5, q => { q.moveTo(39, y); q.lineTo(23 + i * 1.6, y - .8); }); oval(c, 20 + i * 1.6, y - 1, 3.6, 3.2, BATOM); }
    linha(c, '#E9E2D8', 34, q => { q.moveTo(54, 54); q.lineTo(74, 108); }); linha(c, '#CFC5BC', 8, q => { q.moveTo(38, 52); q.lineTo(68, 42); }); oval(c, 45, 22, 13, 24, PELE); c.restore();
  }

  function aurea(c, cara, o = {}) {
    const p = { ...BASE, ...cara }, luz = o.luz || '#FF3B4E', luz2 = o.luz2 || '#FFE9D6', esc = o.escuro || '#2A040C', br = -p.respira * 1.6, branca = parseInt(luz.slice(5, 7), 16) > 235 && parseInt(luz.slice(1, 3), 16) > 235; // na luz branca, broche e ficha ficam escuros
    const ternoS = mistura('#F6F1EA', esc, .34), ternoM = mistura('#F6F1EA', luz, .16);
    const cab = f => { c.save(); c.translate(p.vira * 4, -100 + br); c.rotate(p.inclina); c.translate(0, -72 + p.sobe); f(); c.restore(); };
    const silhueta = cor => { c.fillStyle = cor; c.save(); c.translate(0, br); c.fill(TERNO); c.restore(); cab(() => { c.fill(CABELO_TRAS); c.fill(ROSTO); oval(c, -45, 3, 7, 12, cor); oval(c, 45, 3, 7, 12, cor); }); };
    c.save(); c.translate(-3.4, -.6); silhueta(luz); c.restore(); c.save(); c.translate(3.2, -1.2); silhueta(luz2); c.restore(); // contraluz
    c.save(); c.translate(0, br);
    c.fillStyle = '#F6F1EA'; c.fill(TERNO); c.save(); c.clip(TERNO); poli(c, ternoS, 40, -90, 60, -60, 74, 0, 60, 80, 140, 80, 140, -90); poli(c, ternoM, -140, -90, -96, -74, -88, -30, -104, 80, -140, 80); poli(c, ternoS, -88, -20, -78, 20, -84, 80, -92, 80, -94, 10); c.restore();
    poli(c, '#1B1013', -25, -94, -10, -98, 10, -98, 25, -94, 8, 70, -8, 70); c.fillStyle = PELE; c.fill(COLO); c.save(); c.clip(COLO); c.fillStyle = PELE_S; c.beginPath(); c.moveTo(-40, -140); c.lineTo(40, -140); c.lineTo(40, -40); c.lineTo(4, -40); c.bezierCurveTo(12, -74, 8, -90, 4, -98); c.quadraticCurveTo(-8, -92, -20, -108); c.closePath(); c.fill(); linha(c, PELE_L, 2, q => { q.moveTo(-15, -87); q.quadraticCurveTo(-9, -83, -4, -84); }); c.restore(); // pescoço e colo
    c.fillStyle = '#FFFFFF'; c.fill(LAPELA_E); c.fillStyle = mistura('#FFFFFF', esc, .2); c.fill(LAPELA_D); linha(c, ternoS, 1.6, q => { q.moveTo(-46, -58); q.lineTo(-68, -60); q.moveTo(46, -58); q.lineTo(68, -60); q.moveTo(-52, -34); q.quadraticCurveTo(-30, 14, -4, 70); });
    oval(c, -47, -36, 8, 8, branca ? '#1B1013' : luz); oval(c, -47, -36, 5.6, 5.6, '#FFFDF8'); c.fillStyle = esc; c.font = '900 9.5px Archivo, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', -47, -35.4); c.restore();
    cab(() => {
      c.fillStyle = '#B4AEC0'; c.fill(CABELO_TRAS); const vx = p.vira;
      for (const s of [-1, 1]) { const x = s * 44 - vx * 3; oval(c, x, 3, 7, 12, s > 0 ? PELE_S : PELE); oval(c, x + s * .6, 3, 3.2, 7, PELE_S); }
      c.fillStyle = PELE; c.fill(ROSTO);
      c.save(); c.clip(ROSTO); c.fillStyle = PELE_S; c.beginPath(); c.moveTo(20 + vx * 6, -66); c.bezierCurveTo(33 + vx * 6, -34, 32 + vx * 6, -10, 25 + vx * 6, 8); c.bezierCurveTo(20 + vx * 6, 24, 27 + vx * 5, 38, 12, 60); c.lineTo(60, 60); c.lineTo(60, -66); c.fill();
      c.globalAlpha = .5; c.fillStyle = luz; c.beginPath(); c.moveTo(-60, -50); c.lineTo(-37, -44); c.bezierCurveTo(-39, -10, -38, 10, -32, 26); c.lineTo(-60, 40); c.fill(); c.globalAlpha = 1; // reflexo do cenário na bochecha
      oval(c, -25 + vx * 5, 10 - Math.max(0, p.sorriso) * 2, 10, 3.6, PELE_L, -.42); c.globalAlpha = .55; oval(c, -4 + vx * 3, -46, 20, 7, PELE_L, -.06); c.globalAlpha = 1; c.restore();
      const nx = vx * 8; c.fillStyle = PELE_S; c.beginPath(); c.moveTo(3 + nx * .6, -10); c.quadraticCurveTo(7 + nx, 6, 9.5 + nx, 14); c.quadraticCurveTo(9 + nx, 20, 1 + nx, 19.5); c.quadraticCurveTo(5 + nx, 10, 3 + nx * .6, -10); c.fill(); oval(c, -.6 + nx, 11, 2.6, 4.4, PELE_L); oval(c, -4.6 + nx, 17.6, 2.3, 1.4, '#3A170F', .25); oval(c, 5 + nx, 17.6, 2.3, 1.4, '#3A170F', -.25); linha(c, 'rgba(60,24,16,.55)', 1.5, q => { q.arc(-7 + nx, 15.6, 3.4, 1.4, 3.6); });
      olho(c, -1, p, luz); olho(c, 1, p, luz); boca(c, p);
      if (p.franze > .3) linha(c, 'rgba(50,18,12,.5)', 1.6, q => { q.moveTo(-3.6 + vx * 5, -25); q.lineTo(-2.8 + vx * 5, -18); q.moveTo(3.8 + vx * 5, -25); q.lineTo(3 + vx * 5, -18); });
      c.save(); c.translate(-vx * 1.6, 0); c.fillStyle = CABELO; c.fill(CABELO_FRENTE); c.save(); c.clip(CABELO_FRENTE); c.fillStyle = '#BDB7CB'; c.beginPath(); c.moveTo(26, -110); c.bezierCurveTo(52, -74, 44, -44, 38, -36); c.lineTo(80, -10); c.lineTo(80, -110); c.fill(); c.globalAlpha = .6; c.fillStyle = luz; c.beginPath(); c.moveTo(-70, -90); c.lineTo(-42, -80); c.bezierCurveTo(-52, -50, -48, -24, -42, -2); c.lineTo(-70, 0); c.fill(); c.globalAlpha = 1;
      linha(c, '#FFFFFF', 4, q => { q.moveTo(-36, -58); q.bezierCurveTo(-24, -82, 4, -90, 26, -84); }); linha(c, '#CFCADA', 1.6, q => { q.moveTo(-28, -50); q.bezierCurveTo(-14, -68, 10, -80, 38, -78); q.moveTo(-8, -43); q.bezierCurveTo(2, -58, 20, -66, 46, -62); q.moveTo(26, -40); q.bezierCurveTo(30, -48, 40, -52, 50, -48); q.moveTo(-40, -34); q.bezierCurveTo(-42, -54, -30, -70, -12, -80); q.moveTo(-18, -46); q.bezierCurveTo(-8, -60, 10, -70, 40, -70); q.moveTo(10, -40); q.bezierCurveTo(18, -50, 32, -56, 49, -54); }); c.restore(); c.restore();
      sobrancelha(c, -1, p); sobrancelha(c, 1, p); // por cima da franja: a sobrancelha é a cara do programa
      for (const s of [-1, 1]) { const x = s * 46 - vx * 3, y = 29; linha(c, s < 0 ? '#FFE9A8' : '#C99B3C', 4.6, q => { q.moveTo(x + 11.5, y); q.arc(x, y, 11.5, 0, TAU); }); linha(c, '#FFF9E3', 1.6, q => { q.arc(x, y, 11.5, 3.4, 4.7); }); }
    });
    ficha(c, p, branca ? '#1B1013' : luz, branca ? '#FFFFFF' : esc);
  }
  Object.assign(DV, { aurea, CARAS, BASE, P, mistura, oval, linha, poli, caixa });
}
