// Trilha e efeitos do Duvido, compostos para o jogo e sintetizados com WebAudio. O único som gravado é a voz da apresentadora, que passa por aqui para ganhar o eco do estúdio.
{
  const S = { mudo: false, pronto: false };
  let A, saida, efeitos, musica, fundo, eco, ruidoB, palmasB, vozes, ecoDaVoz, medidor, amostra, seq = null, batida = null, tensao = null;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12); // nota MIDI para frequência

  // Pode receber um contexto offline, para medir os sons em teste.
  S.monta = ctx => {
    A = ctx; const lim = A.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18;
    saida = A.createGain(); saida.gain.value = S.mudo ? 0 : .85; lim.connect(saida); saida.connect(A.destination);
    efeitos = A.createGain(); efeitos.gain.value = .9; efeitos.connect(lim); musica = A.createGain(); musica.gain.value = .62; fundo = A.createGain(); musica.connect(fundo); fundo.connect(lim);
    const sr = A.sampleRate, ir = A.createBuffer(2, sr * 1.9, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.7); }
    const rev = A.createConvolver(); rev.buffer = ir; const ganhoRev = A.createGain(); ganhoRev.gain.value = .5; eco = A.createGain(); eco.connect(rev); rev.connect(ganhoRev); ganhoRev.connect(lim);
    vozes = A.createGain(); vozes.gain.value = 1; vozes.connect(lim); ecoDaVoz = A.createGain(); ecoDaVoz.gain.value = .1; vozes.connect(ecoDaVoz); ecoDaVoz.connect(eco); medidor = A.createAnalyser(); medidor.fftSize = 512; amostra = new Float32Array(512); vozes.connect(medidor);
    ruidoB = A.createBuffer(1, sr * 2, sr); { const d = ruidoB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    palmasB = A.createBuffer(2, sr * 3.4, sr); for (let k = 0; k < 2; k++) { const d = palmasB.getChannelData(k); for (let n = 0; n < 1500; n++) { const p = Math.random() * (d.length - 900) | 0, env = Math.min(1, p / sr / .25) * Math.pow(1 - p / d.length, .8), v = (.1 + Math.random() * .22) * env, dur = 160 + Math.random() * 380; let b = 0; for (let i = 0; i < dur; i++) { b = b * .55 + (Math.random() * 2 - 1) * .45; d[p + i] += b * v * Math.pow(1 - i / dur, 3) * 2; } } }
    S.pronto = true;
  };
  // Precisa ser chamado dentro de um toque: é a regra do iPhone para liberar áudio.
  S.liga = () => { try { if (!A) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; S.monta(new C({ latencyHint: 'interactive' })); } if (A.state !== 'running') A.resume().catch(() => {}); } catch { S.pronto = false; } };
  S.cala = m => { S.mudo = m; if (saida) saida.gain.setTargetAtTime(m ? 0 : .85, A.currentTime, .03); };
  S.abaixa = (quanto, k = .3) => { if (!fundo) return; const t = A.currentTime, b = quanto !== false; if (b) k = quanto < .2 ? .16 : .08; fundo.gain.setTargetAtTime(b ? quanto : 1, t, k); efeitos.gain.setTargetAtTime(b ? .6 : .9, t, k); }; // enquanto ela fala, sobra só um pouco da música; no suspense, quase nada. false: volta ao normal
  S.dorme = d => { if (!A || !A.suspend) return; d ? A.suspend().catch(() => {}) : A.resume().catch(() => {}); };

  // ---- a voz gravada ----
  S.acorda = () => !A ? Promise.reject(new Error('sem áudio')) : A.state === 'running' ? Promise.resolve() : A.resume(); // uma ligação para o som do jogo: resolve quando ele volta
  S.decodifica = b => new Promise((ok, no) => { if (!A) return no(new Error('sem áudio')); const p = A.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
  S.fala = (partes, { eco: quanto = .3, ganho = 1, musica: resto = .25 } = {}) => { // partes: gravações já decodificadas e quando cada uma entra, em segundos
    if (!A || A.state === 'closed' || document.hidden) return null; const g = A.createGain(), t = A.currentTime + .03; g.gain.value = ganho; g.connect(vozes); ecoDaVoz.gain.setTargetAtTime(quanto, A.currentTime, .02); S.abaixa(resto);
    const fontes = partes.map(({ b, em }) => { const s = A.createBufferSource(); s.buffer = b; s.connect(g); s.start(t + em); return s; });
    return { para() { if (A.state === 'running') g.gain.setTargetAtTime(0, A.currentTime, .025); else g.disconnect(); for (const s of fontes) try { s.stop(A.currentTime + .15); } catch {} } }; // sai em um piscar, sem estalo
  };
  S.volume = () => { if (!medidor || !medidor.getFloatTimeDomainData || A.state !== 'running') return 0; medidor.getFloatTimeDomainData(amostra); let s = 0; for (const x of amostra) s += x * x; return Math.sqrt(s / amostra.length); }; // a boca dela segue este valor

  // ---- instrumentos ----
  const env = (g, t, pico, ataque, dura, solta = .08) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + ataque); g.gain.setTargetAtTime(0.0001, t + ataque + dura, solta); };
  function tom(tipo, f, t, dura, pico, o = {}) { const w = A.createOscillator(), g = A.createGain(); w.type = tipo; w.frequency.setValueAtTime(f, t); if (o.para) w.frequency.exponentialRampToValueAtTime(o.para, t + (o.em || dura)); if (o.desafina) w.detune.value = o.desafina; let no = w; if (o.passa) { const q = A.createBiquadFilter(); q.type = o.filtro || 'lowpass'; q.frequency.setValueAtTime(o.passa, t); if (o.passaPara) q.frequency.exponentialRampToValueAtTime(o.passaPara, t + (o.passaEm || dura)); q.Q.value = o.q || .8; w.connect(q); no = q; } no.connect(g); env(g, t, pico, o.ataque || .006, dura, o.solta); g.connect(o.bus || efeitos); if (o.eco) { const e = A.createGain(); e.gain.value = o.eco; g.connect(e); e.connect(eco); } w.start(t); w.stop(t + (o.ataque || .006) + dura + (o.solta || .08) * 7); return w; }
  function chiado(t, dura, pico, o = {}) { const s = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(); s.buffer = ruidoB; s.loop = true; q.type = o.filtro || 'bandpass'; q.frequency.setValueAtTime(o.f || 2000, t); if (o.para) q.frequency.exponentialRampToValueAtTime(o.para, t + dura); q.Q.value = o.q || 1; s.connect(q); q.connect(g); env(g, t, pico, o.ataque || .003, dura, o.solta || .04); g.connect(o.bus || efeitos); if (o.eco) { const e = A.createGain(); e.gain.value = o.eco; g.connect(e); e.connect(eco); } s.start(t, Math.random()); s.stop(t + (o.ataque || .003) + dura + (o.solta || .04) * 8); }
  const bumbo = (t, v = 1, bus = musica) => { tom('sine', 128, t, .13, .85 * v, { para: 41, em: .15, bus, solta: .07 }); chiado(t, .012, .16 * v, { f: 1600, bus }); };
  const surdo = (t, v = 1, bus = efeitos) => tom('sine', 74, t, .1, .95 * v, { para: 38, em: .16, bus, solta: .09, eco: .12 });
  const metal = (t, notas, dura, v = .2, bus = efeitos) => notas.forEach((n, i) => { for (const d of [-9, 8]) tom('sawtooth', hz(n), t + i * .006, dura, v / Math.sqrt(notas.length), { desafina: d, passa: 500, passaPara: 3400, passaEm: .09, ataque: .02, solta: .16, eco: .35, bus }); });
  const sino = (n, t, v = .2, bus = efeitos, dura = .3) => { tom('sine', hz(n), t, dura, v, { solta: .3, eco: .5, bus }); tom('sine', hz(n) * 2.76, t, .05, v * .32, { solta: .1, eco: .3, bus }); };
  const agora = () => A.currentTime + .012, ok = () => S.pronto && A.state !== 'closed';
  const E = (nome, f) => { S[nome] = (...a) => { if (ok()) try { f(agora(), ...a); } catch {} }; };

  // ---- trilha: ré menor, ostinato próprio, mais apertada a cada faixa de prêmio ----
  const FAIXAS = {
    tema: { bpm: 116, passo(t, i, b) { const c = Math.floor(i / 16) % 4, r = [38, 38, 34, 33][c]; if (i % 4 === 0) bumbo(t, .8); if (i % 8 === 4) chiado(t, .09, .2, { f: 1900, q: .7, bus: musica, eco: .3 }); if (i % 2 === 1) chiado(t, .02, .06, { filtro: 'highpass', f: 8000, bus: musica }); if ([0, 3, 6, 8, 11, 14].includes(i % 16)) tom('sawtooth', hz(r), t, .1, .24, { passa: 520, passaPara: 190, bus: musica }); const m = [62, 0, 0, 65, 0, 0, 64, 0, 69, 0, 0, 68, 0, 65, 0, 0][i % 16]; if (m) sino(m + (c === 2 ? -2 : c === 3 ? -1 : 0), t, .1, musica, .12); if (i % 16 === 0) metal(t, [r + 24, r + 31, r + 36], .22, .15, musica); } },
    0: { bpm: 92, passo(t, i) { const c = Math.floor(i / 16) % 4, r = [38, 38, 41, 40][c]; if (i % 16 === 0 || i % 16 === 10) bumbo(t, .45); if (i % 4 === 2) chiado(t, .015, .045, { filtro: 'highpass', f: 9000, bus: musica }); if ([0, 6, 10].includes(i % 16)) tom('triangle', hz(r), t, .16, .3, { bus: musica }); const m = [74, 0, 0, 0, 77, 0, 0, 76, 0, 0, 0, 0, 69, 0, 0, 0][i % 16]; if (m && c % 2 === 0) sino(m, t, .05, musica, .1); } },
    1: { bpm: 104, passo(t, i) { const c = Math.floor(i / 16) % 4, r = [38, 38, 36, 34][c]; if (i % 8 === 0) bumbo(t, .6); if (i % 2 === 0) chiado(t, .014, i % 4 ? .035 : .06, { filtro: 'highpass', f: 8500, bus: musica }); if (i % 16 === 12) chiado(t, .05, .1, { f: 1200, bus: musica, eco: .3 }); if ([0, 2, 3, 6, 8, 11, 14].includes(i % 16)) tom('sawtooth', hz(r), t, .07, .17, { passa: 420, passaPara: 170, bus: musica }); if (i % 32 === 0) tom('sawtooth', hz(r + 24), t, 2, .045, { passa: 900, ataque: .8, solta: .5, bus: musica, eco: .3, desafina: 6 }); const m = [0, 0, 74, 0, 0, 0, 73, 0, 0, 0, 74, 0, 0, 0, 77, 0][i % 16]; if (m && c > 1) sino(m, t, .04, musica, .06); } },
    2: { bpm: 118, passo(t, i) { const c = Math.floor(i / 16) % 4; if (i % 16 === 0) bumbo(t, .8); if (i % 16 === 3) bumbo(t, .5); chiado(t, .011, i % 4 ? .026 : .05, { filtro: 'highpass', f: 9000, bus: musica }); const r = 38 + [0, 0, 1, 0, 0, 0, 1, 3, 0, 0, 1, 0, 0, 1, 0, -1][i % 16] - (c === 3 ? 2 : 0); if (i % 2 === 0) tom('sawtooth', hz(r), t, .055, .19, { passa: 480, passaPara: 160, bus: musica }); if (i % 32 === 0) { tom('sawtooth', hz(69), t, 2.4, .035, { passa: 1500, ataque: 1.1, solta: .4, bus: musica, eco: .4 }); tom('sawtooth', hz(c > 1 ? 70 : 68), t, 2.4, .03, { passa: 1500, ataque: 1.3, solta: .4, bus: musica, eco: .4, desafina: -9 }); } } },
    3: { bpm: 58, passo(t, i) { if (i % 16 === 0) surdo(t, .75, musica); if (i % 16 === 3) surdo(t, .5, musica); if (i % 4 === 0) chiado(t, .012, .05, { f: 5200, q: 4, bus: musica, eco: .5 }); if (i % 64 === 0) { tom('sine', hz(26), t, 6, .22, { ataque: 2, solta: 1.2, bus: musica }); tom('sine', hz(98), t, 6, .012, { ataque: 2.5, solta: 1.2, bus: musica, eco: .6 }); } } },
  };
  S.trilha = nome => {
    if (!ok()) { S.pedida = nome; return; } if (S.atual === nome && seq) return; S.para(); S.atual = nome; const F = FAIXAS[nome]; if (!F) return; const g = musica.gain; g.cancelScheduledValues(A.currentTime); g.setTargetAtTime(nome === 'tema' ? .72 : .6, A.currentTime, .12);
    let i = 0, t = A.currentTime + .08; const dt = 60 / F.bpm / 4, roda = () => { if (A.state !== 'running') { t = Math.max(t, A.currentTime + .08); return; } if (t < A.currentTime - .3) t = A.currentTime + .05; while (t < A.currentTime + .24) { try { F.passo(t, i); } catch {} t += dt; i++; } }; roda(); seq = setInterval(roda, 70);
  };
  S.para = (ms = .1) => { clearInterval(seq); seq = null; S.atual = null; if (ok()) musica.gain.setTargetAtTime(.0001, A.currentTime, ms); };
  // coração: acelera enquanto o dedo segura e durante o suspense
  S.coracao = (bpm, forca = 1) => { S.semCoracao(); if (!ok()) return; let v = bpm; const toca = () => { if (A.state === 'running') { const t = agora(); surdo(t, .8 * forca); surdo(t + .17, .5 * forca); } S.aoBater && S.aoBater(); batida = setTimeout(toca, 60000 / v); }; S.ritmo = x => { v = x; }; toca(); };
  S.semCoracao = () => { clearTimeout(batida); batida = null; };
  S.sobe = dura => { S.solta(); if (!ok()) return; const t = agora(), g = A.createGain(), q = A.createBiquadFilter(), w = [0, 7, 12.08].map(n => { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(38 + n), t); o.frequency.exponentialRampToValueAtTime(hz(50 + n), t + dura); o.connect(q); o.start(t); return o; }); q.type = 'lowpass'; q.frequency.setValueAtTime(180, t); q.frequency.exponentialRampToValueAtTime(3200, t + dura); q.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + dura); g.connect(efeitos); g.connect(eco); tensao = { g, w }; };
  S.solta = () => { if (!tensao) return; const { g, w } = tensao, t = A.currentTime; tensao = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .035); w.forEach(o => o.stop(t + .4)); };

  // ---- efeitos ----
  E('toque', t => { tom('square', 620, t, .02, .06, { passa: 2400 }); chiado(t, .008, .08, { f: 3200 }); });
  E('tecla', (t, i = 0) => { tom('triangle', hz(62 + i * 3), t, .05, .16, { eco: .25 }); chiado(t, .01, .1, { f: 2600 }); });
  E('escolhe', (t, i = 0) => { tom('sawtooth', hz(50), t, .14, .16, { passa: 1400, passaPara: 300, eco: .3 }); sino(74 + i, t, .1); });
  E('chave', t => { chiado(t, .03, .5, { f: 900, q: .6, eco: .5 }); tom('square', 92, t, .05, .3, { para: 48, passa: 700, eco: .3 }); });
  E('acende', t => { tom('sawtooth', hz(26), t, .8, .16, { para: hz(50), em: .9, passa: 300, passaPara: 3000, passaEm: .9, ataque: .1, eco: .4 }); chiado(t, .8, .1, { f: 500, para: 6000, ataque: .5 }); });
  E('valendo', (t, f = 0) => { bumbo(t, 1, efeitos); metal(t, [[62, 65, 69], [62, 65, 70], [61, 65, 68], [62, 68, 74]][f], .3, .3); chiado(t, .35, .12, { f: 5000, para: 900, eco: .4 }); if (f > 1) surdo(t + .36, .8); });
  E('trava', t => { tom('sine', 96, t, .5, 1, { para: 27, em: .7, solta: .25, eco: .3 }); chiado(t, .05, .5, { f: 420, q: .5, eco: .6 }); tom('sawtooth', hz(38), t, .3, .2, { passa: 900, passaPara: 90, eco: .5 }); });
  E('tique', (t, alto) => { chiado(t, .008, alto ? .3 : .1, { f: 3900, q: 5, eco: .25 }); tom('square', alto ? 1180 : 980, t, .012, alto ? .1 : .035, { passa: 3000 }); });
  E('acerto', (t, n = 1) => { const v = n > 6 ? 1 : .8; bumbo(t, 1, efeitos); metal(t, [62, 66, 69, 74], .34, .4 * v); metal(t + .2, [67, 71, 74, 79], .3, .34 * v); metal(t + .4, [69, 73, 76, 81], .75, .42 * v); [81, 85, 88, 93].forEach((k, i) => sino(k, t + .42 + i * .07, .1)); S.aplauso(n > 6 ? .9 : n > 3 ? .6 : .36); });
  E('aplauso', (t, v = .5) => { const s = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(); s.buffer = palmasB; s.playbackRate.value = .94 + Math.random() * .12; q.type = 'bandpass'; q.frequency.value = 1500; q.Q.value = .35; g.gain.value = v * 1.5; s.connect(q); q.connect(g); g.connect(efeitos); g.connect(eco); s.start(t); });
  E('erro', t => { tom('sine', 88, t, .7, 1, { para: 25, em: 1, solta: .3, eco: .3 }); [38, 39, 45, 51].forEach((n, i) => tom('sawtooth', hz(n), t, 1.1, .13, { para: hz(n - 5), em: 1.4, passa: 1800, passaPara: 160, solta: .3, eco: .5, desafina: i * 5 })); chiado(t, .09, .5, { f: 300, q: .5, eco: .5 }); S.lamento(); });
  E('lamento', t => { for (let i = 0; i < 9; i++) { const f = 165 + Math.random() * 130; for (const [b, v] of [[520, .055], [860, .035]]) tom('sawtooth', f, t + .18 + Math.random() * .12, .7 + Math.random() * .3, v, { para: f * .8, em: 1.1, passa: b, filtro: 'bandpass', q: 5, ataque: .16, solta: .22, eco: .5 }); } });
  E('corta', t => { chiado(t, .05, .4, { f: 6200, q: 2, eco: .3 }); tom('square', 2100, t, .03, .1, { para: 900 }); chiado(t + .11, .06, .45, { f: 4600, q: 2, eco: .4 }); tom('square', 1500, t + .11, .04, .12, { para: 500 }); surdo(t + .16, .6); });
  E('voto', (t, i = 0) => tom('triangle', hz(57 + i * .5), t, .03, .09, { eco: .15 }));
  E('ponto', t => { chiado(t, .32, .12, { f: 2400, q: 2 }); tom('sine', 1320, t + .05, .06, .1); tom('sine', 1760, t + .15, .08, .1, { eco: .3 }); chiado(t + .3, .12, .06, { f: 3600, q: 3 }); });
  E('ficha', t => { chiado(t, .1, .22, { f: 1400, para: 5200, q: .8 }); chiado(t + .16, .05, .3, { f: 2100, q: .8, eco: .2 }); });
  E('carimbo', t => { surdo(t, 1); chiado(t, .05, .5, { f: 700, q: .6, eco: .4 }); sino(81, t + .1, .14); sino(88, t + .2, .12); });
  E('caneta', t => { for (let i = 0; i < 7; i++) chiado(t + i * .075, .05, .05 + Math.random() * .05, { f: 4200 + Math.random() * 2400, q: 1.6 }); });
  E('conta', (t, u = 0) => tom('triangle', hz(74 + u * 14), t, .02, .07, { eco: .2 }));
  E('vinheta', t => { [[62, 0], [65, .14], [69, .28], [68, .56], [74, .72]].forEach(([n, d]) => metal(t + d, [n, n + 12], .12, .22)); bumbo(t, 1, efeitos); bumbo(t + .56, 1, efeitos); metal(t + .98, [62, 69, 74, 77], 1, .42); surdo(t + .98, 1); chiado(t + .98, .9, .16, { f: 7000, para: 1500, eco: .5 }); });
  E('vitoria', t => { const M = [[0, [62, 66, 69]], [.3, [62, 66, 69]], [.45, [64, 67, 71]], [.6, [66, 69, 74]], [1.05, [67, 71, 74]], [1.35, [69, 73, 76]], [1.65, [74, 78, 81, 86]]]; M.forEach(([d, n]) => { metal(t + d, n, d > 1.6 ? 1.8 : .2, .46); bumbo(t + d, .9, efeitos); }); for (let i = 0; i < 22; i++) sino(86 + [0, 4, 7, 12][i % 4] + (i > 11 ? 0 : -12), t + 1.7 + i * .085, .085); S.aplauso(1); setTimeout(() => S.aplauso(1), 2300); setTimeout(() => S.aplauso(.8), 4600); });
  S.faixas = FAIXAS; DV.som = S;
}
