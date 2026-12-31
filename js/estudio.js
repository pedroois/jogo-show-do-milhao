// O estúdio ao vivo: luz, anel de LED (que é o relógio), plateia, câmera e partículas.
// Coordenadas do mundo iguais às da Áurea: (0,0) é a linha da bancada; 390 de largura = um iPhone.
{
  const D = DV, { mistura, oval, linha, poli, caixa, BASE, CARAS } = D, TAU = Math.PI * 2;
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = (a, b, t) => a + (b - a) * t, prende = (x, a, b) => Math.max(a, Math.min(b, x));
  const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, sai = t => 1 - Math.pow(1 - t, 3);
  // A luz esquenta com o prêmio. A última pergunta fica em preto e branco, com um único foco.
  const LUZ = [
    { fundo: '#021A19', meio: '#0C5A55', luz: '#19D6C2', luz2: '#EAFBF8' },
    { fundo: '#1F0B02', meio: '#8A3A0C', luz: '#FF9A3D', luz2: '#FFF0DC' },
    { fundo: '#1E0208', meio: '#860C26', luz: '#FF3B4E', luz2: '#FFE5E0' },
    { fundo: '#000000', meio: '#242424', luz: '#FFFFFF', luz2: '#FFFFFF' },
  ];
  const PLANOS = { aberto: [.7, 0, -112], medio: [1, 0, -134], poster: [1.06, 0, -128], perto: [1.72, 0, -168], olhos: [2.5, 0, -172] };
  const CX = 0, CY = -160, RAIO = 126, SEG = 60;
  const sorte = seed => { let h = seed * 2654435761 >>> 0; return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }; };
  const GENTE = (() => { const R = sorte(11), L = []; for (let r = 4; r >= 0; r--) for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 33 + (r % 2) * 16 + (R() - .5) * 8; L.push({ x, y: -26 - r * 31 - Math.abs(x) * .06 + R() * 5, r: 12 + R() * 3.4, f: R() * TAU, cab: R() * 5 | 0, fil: r, cel: R() < .34, br: R() < .5 }); } return L; })();
  const POEIRA = (() => { const R = sorte(3); return Array.from({ length: 34 }, () => [R(), R(), .5 + R() * 1.4, R() * TAU, .2 + R() * .8]); })();

  class Estudio {
    constructor(cv) {
      this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.t = 0; this.pressa = 1; this.tweens = []; this.part = [];
      this.p = { ...BASE }; this.v = {}; this.alvo = { ...BASE }; this.olho = null; this.pisca = 2; this.falando = 0; this.ouve = null; /* função que diz o volume da voz agora, ou null sem gravação */ this.boca = 0; this.fichaVira = 0;
      this.cam = { z: .7, x: 0, y: -104, za: .7, xa: 0, ya: -104, vel: 2.4, treme: 0, ang: 0, angA: 0 };
      this.nivel = 0; this.tom = { ...LUZ[2] }; this.tomA = LUZ[2]; this.mestre = 1; this.mestreA = 1; this.anel = { modo: 'cheio', frac: 1, cor: null }; this.feixe = { modo: 'passeia', a: 1 }; this.agito = .25; this.flash = 0; this.flashCor = '#fff'; this.clarao = 0; this.barras = 0; this.barrasA = 0; this.foco = 0; this.focoA = 0; this.pulso = 0; this.chuva = 0; this.celulares = 0;
      this.quali = 1; this.fol = { fim: true }; this.ult = 0; this.quadro = this.quadro.bind(this); requestAnimationFrame(this.quadro);
    }
    mede(area, ja) { this.ajusta(); this.areaA = area; if (!this.area || ja || calmo()) this.area = { ...area }; }
    ajusta() { const W = this.cv.clientWidth || innerWidth, H = this.cv.clientHeight || innerHeight, d = Math.max(1, Math.min(devicePixelRatio || 1, W * H > 700000 ? 2 : 2.5) * this.quali); if (this.W !== W || this.H !== H || this.d !== d) { this.W = W; this.H = H; this.d = d; this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); } }
    // Se o aparelho não der conta, baixa a resolução um passo. Só mede depois do primeiro toque: antes dele, o iPhone limita a página a 30 quadros. Se baixar não ajudar (modo de pouca energia), volta e para de tentar.
    folego(dt) { const F = this.fol; if (F.fim || dt > .2) return; F.s += dt; F.n++; if (F.s < 1.6) return; const m = F.s / F.n; F.s = F.n = 0; if (F.antes) { if (m > F.antes * .86) { this.quali = F.qAntes; F.fim = true; this.ajusta(); return; } F.antes = 0; } if (m > 1 / 46 && this.quali > .55) { F.antes = m; F.qAntes = this.quali; this.quali = Math.max(.5, this.quali - .2); this.ajusta(); } }
    // ---- comandos ----
    luz(i, ja) { this.tomA = LUZ[i]; this.faixa = i; if (ja) this.tom = { ...LUZ[i] }; }
    cara(nome, extra) { this.nomeCara = nome; this.alvo = { ...BASE, ...CARAS[nome], ...extra }; if (nome !== 'espera' && nome !== 'duvida') this.olho = null; if (calmo()) Object.assign(this.p, this.alvo); }
    olhaPara(x, y) { const [dx, dy] = this.tela(0, -172); this.olho = [prende((x - dx) / 170, -1, 1), prende((y - dy) / 260, -1, 1)]; }
    plano(nome, corte, vel = 2.4) { const [z0, x, y] = PLANOS[nome], a = this.areaA, z = z0 * (a && z0 > 1.5 ? prende(a.h / a.w / 1.1, 1, 1.42) : 1); Object.assign(this.cam, { za: z, xa: x, ya: y, vel, nome }); if (corte || calmo()) Object.assign(this.cam, { z: corte ? z * .97 : z, x, y }); }
    fala(ms) { this.falando = ms / 1000; }
    pisque(cor = '#fff', a = .9) { this.flash = calmo() ? a * .25 : a; this.flashCor = cor; }
    bate(f = 1) { this.pulso = Math.max(this.pulso, f); }
    tween(ms, f, ease = t => t) { if (calmo()) { f(1); return Promise.resolve(); } return new Promise(ok => this.tweens.push({ ms, e: 0, f, ease, ok })); }
    espera(ms) { return new Promise(ok => this.tweens.push({ ms, e: 0, f: () => {}, ease: t => t, ok })); }

    aperto() { return prende(250 / this.area.h, 1, 1.6); } // cena baixa, câmera mais perto do rosto
    escala() { const a = this.area; return prende(Math.min(a.w / 390, a.h / 330), .36, 2.4) * this.cam.z * this.aperto(); }
    olhoY() { return this.cam.y + (-164 - this.cam.y) * (this.aperto() - 1) / .6 * .85; }
    tela(x, y) { const a = this.area, k = this.escala(); return [a.x + a.w / 2 + (x - this.cam.x) * k, a.y + a.h * .5 + (y - this.olhoY()) * k]; }

    quadro(ts) { requestAnimationFrame(this.quadro); if (!this.area) return; const real = (ts - (this.ult || ts)) / 1000, dt = Math.min(.05, real); this.ult = ts; this.real = Math.min(.4, real); this.folego(real); this.passo(dt); this.desenha(); }
    passo(dtR) {
      const q = calmo(), dt = dtR * this.pressa, mola = v => 1 - Math.exp(-dtR * v); this.t += dtR;
      for (const w of [...this.tweens]) { w.e += dt * 1000; const u = Math.min(1, w.e / w.ms); w.f(w.ease(u), u); if (u >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.ok(); } } if (!this.tweens.length) this.pressa = 1;
      for (const k of ['x', 'y', 'w', 'h']) this.area[k] = Math.abs(this.areaA[k] - this.area[k]) < .5 ? this.areaA[k] : lerp(this.area[k], this.areaA[k], mola(8));
      for (const k in BASE) { let a = this.alvo[k]; if (this.olho && k === 'olharX') a = this.olho[0]; if (this.olho && k === 'olharY') a = this.olho[1]; const K = k.startsWith('olhar') ? 320 : k.startsWith('palp') || k.startsWith('sobr') ? 190 : 90, A = 2 * Math.sqrt(K) * .82; this.v[k] = (this.v[k] || 0) + ((a - this.p[k]) * K - (this.v[k] || 0) * A) * dtR; this.p[k] += this.v[k] * dtR; }
      this.pisca -= dtR; if (this.pisca < -.12) this.pisca = 1.6 + Math.random() * 3.6; if (this.falando > 0) { this.falando -= dtR; const nv = this.ouve && this.ouve(); this.proxB = (this.proxB || 0) - dtR; if (nv != null) this.bocaA = prende((nv - .015) * 4.6, 0, .72); else if (this.proxB < 0) { this.proxB = .07 + Math.random() * .07; this.bocaA = Math.random() < .22 ? .04 : .2 + Math.random() * .42; } } else this.bocaA = 0; this.boca = lerp(this.boca, this.bocaA, mola(26));
      const c = this.cam, g = mola(c.vel); c.z = lerp(c.z, c.za, g); c.x = lerp(c.x, c.xa, g); c.y = lerp(c.y, c.ya, g); c.ang = lerp(c.ang, q ? 0 : c.angA, mola(2)); c.treme = Math.max(0, c.treme - dtR * 22);
      for (const k in this.tom) this.tom[k] = this.tom[k] === this.tomA[k] ? this.tom[k] : this.misturaTom(k, Math.max(dtR, this.real || 0)); this.mestre = lerp(this.mestre, this.mestreA, mola(7)); this.barras = lerp(this.barras, this.barrasA, mola(7)); this.foco = lerp(this.foco, this.focoA, mola(3.2)); this.feixe.a = lerp(this.feixe.a, this.feixe.modo === 'apagado' ? 0 : 1, mola(6)); this.flash = Math.max(0, this.flash - dtR * 2.6); this.pulso = Math.max(0, this.pulso - dtR * 3.2);
      if (this.chuva > 0) { this.chuva -= dtR; if (!q) for (let i = 0; i < 4; i++) this.papel((Math.random() - .5) * 620, -470 - Math.random() * 60, (Math.random() - .5) * 60, 60 + Math.random() * 90, 4.2); }
      for (const p of this.part) { p.e += dtR; p.vy += p.g * dtR; p.vx *= 1 - p.ar * dtR; p.vy *= 1 - p.ar * dtR; p.x += (p.vx + Math.sin(p.e * 3 + p.r) * 18) * dtR; p.y += p.vy * dtR; p.r += p.vr * dtR; } this.part = this.part.filter(p => p.e < p.vida);
    }
    misturaTom(k, dt) { this.tomU = this.tomU || {}; const s = this.tomU[k]; if (!s || s.para !== this.tomA[k]) this.tomU[k] = { de: this.tom[k], para: this.tomA[k], u: 0 }; const w = this.tomU[k]; w.u = Math.min(1, w.u + dt * 1.15); return w.u >= 1 ? w.para : mistura(w.de, w.para, w.u); }
    papel(x, y, vx, vy, vida) { if (this.part.length < 380) { const C = ['#FFFFFF', this.tom.luz, '#FFD75E', '#FFFFFF', this.tom.luz2]; this.part.push({ e: 0, x, y, vx, vy, g: 120, ar: .9, vida, r: Math.random() * 6, vr: (Math.random() - .5) * 13, tam: 4.5 + Math.random() * 5, cor: C[Math.random() * 5 | 0] }); } }
    confete(n = 60) { if (calmo()) return; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, a = -Math.PI / 2 - s * (.25 + Math.random() * .55), v = 420 + Math.random() * 420; this.papel(s * 205, 10, Math.cos(a) * v, Math.sin(a) * v, 1.9 + Math.random() * 1.4); } }

    // ---- sequências ----
    async abertura() { const v = this.toma(); // o estúdio acende por partes e a câmera entra
      this.mestre = this.mestreA = 0; this.anel = { modo: 'apagado', frac: 0 }; this.feixe.modo = 'apagado'; this.feixe.a = 0; this.cara('seria', { olharY: .9, sobe: 8 }); this.plano('aberto', true); this.cam.z = this.cam.za = .58; await this.espera(420); if (v !== this.vez) return;
      this.mestreA = .35; this.som('chave'); this.cam.treme = 2; await this.espera(420); if (v !== this.vez) return; this.anel = { modo: 'relogio', frac: 0 }; this.som('acende'); await this.tween(900, u => { if (v === this.vez) this.anel.frac = u; }, suave); if (v !== this.vez) return; this.mestreA = 1; this.feixe.modo = 'festa'; this.pisque(this.tom.luz2, .7); this.som('chave'); this.agito = 1; this.plano('medio', false, 1.5); await this.espera(500); if (v !== this.vez) return; this.cara('apresenta'); await this.espera(900); if (v !== this.vez) return; this.feixe.modo = 'passeia'; this.agito = .3; this.anel = { modo: 'cheio', frac: 1 };
    }
    suspense(on, forca = 1) { this.focoA = on ? 1 : 0; this.barrasA = on ? 1 : 0; this.feixe.modo = on ? 'converge' : 'passeia'; this.anel.modo = on ? 'cometa' : this.anel.modo; this.agito = on ? 0 : .25; if (on) { this.cara('encara'); this.plano('perto', true, .32); const z = this.cam.za; this.cam.z = z * .86; this.cam.za = z * (1.12 + forca * .26); this.cam.angA = forca > .6 ? .035 : 0; } else { this.cam.angA = 0; if (this.anel.modo === 'cometa') this.anel = { modo: 'cheio', frac: 1 }; } }
    async acerto(n) { const v = this.toma(); this.suspense(false); this.anel = { modo: 'pisca', frac: 1, cor: '#2BE58A' }; this.pisque('#C9FFE2', .8); this.feixe.modo = 'festa'; this.agito = 1; this.cara(n > 6 ? 'surpresa' : 'sorri'); this.plano('medio', true); this.cam.treme = 5; if (n > 3) this.confete(n > 6 ? 110 : 50); await this.espera(900); if (v !== this.vez) return; this.cara('sorri'); await this.espera(500); if (v !== this.vez) return; this.anel = { modo: 'cheio', frac: 1 }; this.feixe.modo = 'passeia'; this.agito = .3; }
    async erro() { const v = this.toma(); this.suspense(false); this.barrasA = 0; this.cara('lamenta'); this.anel = { modo: 'cheio', frac: 1, cor: '#FF2A2A' }; this.pisque('#FF2A2A', .55); this.feixe.modo = 'apagado'; this.agito = 0; this.plano('medio', true); this.cam.treme = 10; await this.espera(520); for (const m of [.62, .34, .16]) { if (v !== this.vez) return; this.mestreA = this.mestre = m; this.som('chave'); this.cam.treme = 3; await this.espera(360); } if (v !== this.vez) return; this.anel = { modo: 'apagado', frac: 0 }; await this.espera(300); if (v === this.vez) this.mestreA = .3; }
    async vitoria() { const v = this.toma(); this.suspense(false); this.luz(2); this.mestreA = 1; this.cara('surpresa'); this.plano('medio', true); this.pisque('#fff', 1); this.anel = { modo: 'arco', frac: 1 }; this.feixe.modo = 'festa'; this.agito = 1.4; this.cam.treme = 14; this.confete(160); this.chuva = 14; await this.espera(1500); if (v !== this.vez) return; this.cara('sorri'); this.confete(120); await this.espera(1200); }
    toma() { return this.vez = (this.vez || 0) + 1; }
    calma() { this.toma(); this.suspense(false); this.mestreA = 1; this.anel = { modo: 'cheio', frac: 1 }; this.feixe.modo = 'passeia'; this.agito = .25; this.plano('medio'); this.celulares = 0; }
    som(n, ...a) { D.som && D.som[n] && D.som[n](...a); }

    // ---- desenho ----
    desenha() {
      const { c, W, H, d, t, area: a, cam, tom: T } = this, q = calmo(), k = this.escala(), m = this.mestre, fundo = a.y + a.h, cx = a.x + a.w / 2, cy = a.y + a.h * .5;
      c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = T.fundo; c.fillRect(0, 0, W, H);
      c.save(); if (cam.treme > .1 && !q) c.translate((Math.random() - .5) * cam.treme, (Math.random() - .5) * cam.treme); c.translate(cx, cy); c.rotate(cam.ang); c.scale(k, k); const resp = q ? 0 : Math.sin(t * .5) * 2.2; c.translate(-cam.x + resp, -this.olhoY() + (q ? 0 : Math.cos(t * .37) * 1.4));
      const par = (cam.z - 1) * -14; // fundo anda um pouco menos que ela: profundidade
      c.save(); c.translate(0, par); this.parede(c, T, m, t, q); c.restore();
      c.save(); c.translate(0, par * .6); this.plateia(c, T, m, t, q); c.restore();
      this.feixes(c, T, m, t, q, false);
      const f = this.foco; if (f > .02) { c.globalAlpha = f * .62; c.fillStyle = mistura(T.fundo, '#000000', .6); c.fillRect(-900, -900, 1800, 1800); c.globalAlpha = 1; }
      this.bancada(c, T, m, true);
      const p = { ...this.p }; p.abre = Math.max(p.abre, this.boca); p.respira = q ? 0 : Math.sin(t * (this.nomeCara === 'encara' ? 1.2 : 1.9)); if (this.pisca < 0 && this.nomeCara !== 'encara') { p.palpE = p.palpD = .08; } if (this.falando > 0 && !q) { p.inclina += Math.sin(t * 3.1) * .018; p.vira += Math.sin(t * 2.3) * .05; p.sobrD += Math.sin(t * 4.1) * 1.6; } p.fichaVira = this.fichaVira;
      if (this.caraEscura === undefined) this.caraEscura = 0; D.aurea(c, p, { luz: mistura(T.fundo, T.luz, .35 + .65 * m), luz2: mistura(T.fundo, T.luz2, .25 + .75 * m), escuro: T.fundo }); if (m < .97) { c.globalAlpha = (1 - m) * .72; c.globalCompositeOperation = 'source-atop'; c.fillStyle = T.fundo; c.globalCompositeOperation = 'source-over'; c.fillRect(-900, -900, 1800, 1800); c.globalAlpha = 1; }
      this.bancada(c, T, m, false); this.feixes(c, T, m, t, q, true);
      for (const p of this.part) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.r * 1.8)); c.globalAlpha = Math.min(1, (p.vida - p.e) * 2); c.fillStyle = p.cor; c.fillRect(-p.tam / 2, -p.tam * .8, p.tam, p.tam * 1.6); c.restore(); }
      c.restore();
      // escurece as bordas, mais forte no suspense
      const v = c.createRadialGradient(cx, a.y + a.h * .46, Math.min(a.w, a.h) * .34, cx, a.y + a.h * .5, Math.max(a.w, a.h) * .82), es = mistura(T.fundo, '#000000', .55); v.addColorStop(0, es + '00'); v.addColorStop(1, es + (f > .3 ? 'F2' : 'C4')); c.fillStyle = v; c.fillRect(0, 0, W, H);
      if (this.pulso > .02) { c.globalAlpha = this.pulso * .3; const g = c.createRadialGradient(cx, cy, Math.min(a.w, a.h) * .3, cx, cy, Math.max(a.w, a.h) * .7); g.addColorStop(0, T.luz + '00'); g.addColorStop(1, T.luz); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      if (this.barras > .01) { const b = 26 * this.barras; c.fillStyle = '#000'; c.fillRect(a.x - 2, 0, a.w + 4, a.y + b); c.fillRect(a.x - 2, fundo - b, a.w + 4, b + 60); }
      if (this.flash > .01) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = this.flashCor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    }
    parede(c, T, m, t, q) {
      const g = c.createRadialGradient(CX, CY, 20, CX, CY, 420); g.addColorStop(0, mistura(T.fundo, T.meio, m)); g.addColorStop(.55, mistura(T.fundo, T.meio, .42 * m)); g.addColorStop(1, T.fundo); c.fillStyle = g; c.fillRect(-1300, -900, 2600, 1500);
      // painel de LED: colunas que sobem e descem com a energia do estúdio
      c.fillStyle = T.luz; const E = .3 + this.agito * .7; for (let i = -24; i <= 24; i++) { const x = i * 27, h = (60 + 150 * Math.abs(Math.sin(i * 1.7 + (q ? 0 : t * (.5 + E))) * Math.cos(i * .63 - (q ? 0 : t * .4)))) * (.5 + E * .7); c.globalAlpha = .13 * m; c.fillRect(x - 9, -64 - h, 18, h); c.globalAlpha = .34 * m; c.fillRect(x - 9, -66 - h, 18, 3); } c.globalAlpha = 1;
      // estrutura do teto
      c.fillStyle = mistura(T.fundo, '#000000', .45); c.fillRect(-900, -452, 1800, 16); c.fillRect(-900, -418, 1800, 6); linha(c, mistura(T.fundo, '#000000', .45), 5, z => { for (let i = -16; i < 16; i++) { z.moveTo(i * 54, -440); z.lineTo(i * 54 + 27, -414); z.lineTo(i * 54 + 54, -440); } });
      this.desenhaAnel(c, T, m, t, q);
      // medidores de pressão: um traço para cada prêmio
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const on = i < this.nivel, prox = i === this.nivel, w = 13 + i * 1.1, y = -182 - i * 9.2; c.globalAlpha = (on ? 1 : prox ? .35 + .5 * Math.abs(Math.sin(t * 3)) : .16) * (.25 + .75 * m); caixa(c, s > 0 ? 190 - w : -190, y, w, 6.6, on || prox ? (i > 8 ? '#FFFFFF' : T.luz) : T.luz2, 2); } c.globalAlpha = 1;
    }
    desenhaAnel(c, T, m, t, q) {
      const A = this.anel, cor = A.cor || T.luz, n = Math.ceil(SEG * prende(A.frac, 0, 1) - .001), fim = A.modo === 'relogio' && A.alerta, AL = this.faixa === 2 ? '#FFD75E' : '#FF5A3C', pis = fim ? (Math.sin(t * TAU * 1.0 * 2) > -.2 ? 1 : .35) : 1;
      c.save(); c.translate(CX, CY); c.lineCap = 'butt'; c.strokeStyle = '#000'; c.globalAlpha = .4; c.lineWidth = 30; c.beginPath(); c.arc(0, 0, RAIO, 0, TAU); c.stroke(); c.globalAlpha = 1;
      const aceso = i => { if (A.modo === 'apagado') return 0; if (A.modo === 'relogio') return i < n ? pis : 0; if (A.modo === 'cometa') { const pos = (t * 34) % SEG, dd = (pos - i + SEG) % SEG, e = (dd + SEG / 2) % SEG; return Math.max(0, 1 - Math.min(dd, e) / 13); } if (A.modo === 'pisca') return q || Math.sin(t * 24) > -.1 ? 1 : .25; if (A.modo === 'arco') return .35 + .65 * Math.abs(Math.sin(i * .32 - t * 6)); return 1; };
      const glow = A.modo === 'apagado' ? 0 : A.modo === 'relogio' ? n / SEG : 1; if (glow > 0 && m > .05) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = fim ? AL : cor; for (const [w, al] of [[64, .05], [44, .08], [28, .12]]) { c.globalAlpha = al * m * (A.modo === 'cometa' ? .7 : 1); c.lineWidth = w; c.beginPath(); c.arc(0, 0, RAIO, -Math.PI / 2, -Math.PI / 2 + TAU * glow); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
      c.lineWidth = 15; const led = i => { const a0 = -Math.PI / 2 + i / SEG * TAU + .012, a1 = a0 + TAU / SEG - .03; c.moveTo(Math.cos(a0) * RAIO, Math.sin(a0) * RAIO); c.arc(0, 0, RAIO, a0, a1); }, base = fim ? AL : mistura(cor, '#FFFFFF', .22), forca = .15 + .85 * m;
      c.globalAlpha = .1; c.strokeStyle = T.luz2; c.beginPath(); for (let i = 0; i < SEG; i++) led(i); c.stroke(); // apagados
      if (A.modo === 'cometa' || A.modo === 'arco') { for (let i = 0; i < SEG; i++) { const v = aceso(i) * forca; if (v < .03) continue; c.globalAlpha = v; c.strokeStyle = A.modo === 'arco' && i % 3 === 0 ? '#FFD75E' : base; c.beginPath(); led(i); c.stroke(); } }
      else if (A.modo !== 'apagado') { c.globalAlpha = aceso(0) * forca; c.strokeStyle = base; c.beginPath(); for (let i = 0; i < (A.modo === 'relogio' ? n : SEG); i++) led(i); c.stroke(); }
      c.globalAlpha = .5 * m; c.lineWidth = 1.6; c.strokeStyle = T.luz2; c.beginPath(); c.arc(0, 0, RAIO + 15, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, RAIO - 13, 0, TAU); c.stroke(); c.restore(); c.globalAlpha = 1;
    }
    // Cada pessoa é um carimbo: 5 cabelos por 5 fileiras, mais os braços erguidos. Só redesenha quando a luz muda.
    figurino(T, m) {
      const k = T.fundo + T.meio + T.luz + Math.round(m * 16), E = 2.4, L = 60, A = 104; if (this.figK === k) return this.fig; this.figK = k;
      const f = this.fig || (this.fig = document.createElement('canvas')), w = L * 6 * E, h = A * 5 * E; if (f.width !== w) { f.width = w; f.height = h; } const c = f.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
      const esc = mistura(T.fundo, '#000000', .35), rim = mistura(T.fundo, T.luz, .62 * m), r = 13.5;
      for (let fil = 0; fil < 5; fil++) for (let cab = 0; cab < 6; cab++) { const cor = mistura(esc, T.meio, .1 + fil * .07 * m), x = L / 2, y = 40; c.setTransform(E, 0, 0, E, cab * L * E, fil * A * E); c.save(); c.beginPath(); c.rect(1, 1, L - 2, A - 5); c.clip();
        if (cab === 5) { linha(c, cor, 6, z => { z.moveTo(x - r, y + r); z.lineTo(x - r * 1.5, y - r * 1.8); z.moveTo(x + r, y + r); z.lineTo(x + r * 1.5, y - r * 1.8); }); c.restore(); continue; }
        c.fillStyle = rim; c.beginPath(); c.arc(x, y - 1.8, r, Math.PI, 0); c.fill(); c.beginPath(); c.ellipse(x, y + r * 2 - 2, r * 1.75, r * 1.2, 0, Math.PI, 0); c.fill(); c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        if (cab === 1) { c.beginPath(); c.arc(x, y - r * .5, r * 1.12, 0, TAU); c.fill(); } else if (cab === 2) c.fillRect(x - r, y, r * 2, r * 1.4); else if (cab === 3) { c.beginPath(); c.arc(x, y - r * 1.05, r * .46, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(x, y + r * 2, r * 1.75, r * 1.25, 0, 0, TAU); c.fill(); c.fillRect(x - r * 1.75, y + r * 2, r * 3.5, 50); c.restore(); }
      this.figE = [E, L, A, r]; return f;
    }
    plateia(c, T, m, t, q) {
      const ag = this.agito, f = this.figurino(T, m), [E, L, A, r0] = this.figE, pe = mistura(mistura(T.fundo, '#000000', .35), T.meio, .1);
      for (const g of GENTE) { const b = q ? 0 : Math.abs(Math.sin(t * (2 + ag * 5) + g.f)) * (ag > .6 ? 7 : 1.6) * (ag > 0 ? 1 : 0), x = g.x + (q ? 0 : Math.sin(t * .7 + g.f) * 1.2 * ag), y = g.y - b, s = g.r / r0, dx = x - L / 2 * s, dy = y - 40 * s;
        if (ag > .8 && g.br) c.drawImage(f, 5 * L * E, g.fil * A * E, L * E, A * E, dx, dy, L * s, A * s);
        c.drawImage(f, g.cab * L * E, g.fil * A * E, L * E, A * E, dx, dy, L * s, A * s);
        if (this.celulares > 0 && g.cel) { const l = .55 + .45 * Math.sin(t * 2 + g.f * 3); c.globalAlpha = this.celulares * l; oval(c, x + g.r, y - g.r * .6, 2.1, 2.1, '#FFFFFF'); c.globalAlpha = this.celulares * l * .18; oval(c, x + g.r, y - g.r * .6, 9, 9, '#FFFFFF'); c.globalAlpha = 1; } }
      c.fillStyle = pe; c.fillRect(-900, 60, 1800, 400);
    }
    feixes(c, T, m, t, q, frente) {
      const F = this.feixe, unico = this.faixa === 3, n = unico ? 1 : 8; if (m * F.a < .03) return; c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { if (!unico && (i % 3 === 1) !== frente) continue; const x0 = unico ? 0 : -330 + i * 94, y0 = -430, f = q ? 0 : t; let ang; if (unico) ang = 0; else if (F.modo === 'converge') ang = Math.atan2(0 - x0, 330); else if (F.modo === 'festa') ang = Math.sin(f * 2.6 + i * 1.3) * .75; else ang = Math.sin(f * .42 + i * 1.9) * .42 - x0 * .0005; const L = 760, w = unico ? .27 : F.modo === 'converge' ? .055 : .1, al = (unico ? (frente ? .1 : .42) : frente ? .1 : .27) * m * F.a * (F.modo === 'converge' ? .8 : 1);
        const g = c.createLinearGradient(x0, y0, x0 + Math.sin(ang) * L, y0 + Math.cos(ang) * L), cor = i % 2 && !unico ? T.luz2 : T.luz; g.addColorStop(0, cor); g.addColorStop(.75, cor + '30'); g.addColorStop(1, cor + '00'); c.globalAlpha = al * (cor === T.luz2 && !unico ? .5 : 1); c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 5, y0); c.lineTo(x0 + Math.sin(ang - w) * L, y0 + Math.cos(ang - w) * L); c.lineTo(x0 + Math.sin(ang + w) * L, y0 + Math.cos(ang + w) * L); c.lineTo(x0 + 5, y0); c.fill(); c.globalAlpha = .9 * m * F.a; oval(c, x0, y0 + 2, 6, 6, T.luz2); }
      if (frente) for (const [x, y, r, f, v] of POEIRA) { const px = (x - .5) * 460 + Math.sin(t * .3 * v + f) * 26, py = -430 + ((y * 470 + (q ? 0 : t * 7 * v)) % 470); c.globalAlpha = .34 * m * (.4 + .6 * Math.abs(Math.sin(t * .8 + f))); oval(c, px, py, r, r, T.luz2); }
      c.restore();
    }
    bancada(c, T, m, tras) {
      if (tras) { c.globalAlpha = .5; oval(c, 0, 14, 210, 20, '#000'); c.globalAlpha = 1; return; }
      const y = 46, L = 560, r = 52, e = mistura(T.fundo, '#000000', .3); c.fillStyle = mistura(T.fundo, T.meio, .5 * m); c.beginPath(); c.ellipse(0, y + r, L, r, 0, Math.PI, 0); c.lineTo(L, y + 60); c.lineTo(-L, y + 60); c.fill();
      c.fillStyle = e; c.beginPath(); c.ellipse(0, y + 8 + r, L, r, 0, Math.PI, 0); c.lineTo(L, 1600); c.lineTo(-L, 1600); c.fill(); linha(c, mistura(T.fundo, T.luz, m), 3.4, z => { z.ellipse(0, y + 8 + r, L, r, 0, Math.PI, TAU); }); c.globalAlpha = .22 * m; linha(c, T.luz, 12, z => { z.ellipse(0, y + 10 + r, L, r, 0, Math.PI, TAU); });
      // a frente da bancada: ripas e um friso de luz, para não virar um vazio nas telas altas
      c.globalAlpha = .2 * m; c.fillStyle = T.meio; for (let i = -12; i <= 12; i++) c.fillRect(i * 44 - 1, y + 14 + 52 * (1 - Math.sqrt(1 - (i * 44 / L) ** 2)), 2, 700); c.globalAlpha = .5 * m; linha(c, mistura(T.fundo, T.luz, .6 * m), 2, z => { z.ellipse(0, y + 128 + r, L, r, 0, Math.PI, TAU); }); c.globalAlpha = 1;
    }
  }
  Object.assign(D, { Estudio, LUZ, PLANOS });
}
