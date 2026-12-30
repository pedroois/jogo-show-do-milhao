// Voz da apresentadora. É opcional e começa desligada; o texto continua sempre na tela.
{
  let claudeTts = null, vozes = [], vez = 0, solta = null;
  const V = { tem: false, ligada: false, aoDescobrir: null };
  const sint = window.speechSynthesis, portugues = () => vozes.find(v => /^pt[-_]br/i.test(v.lang) && /luciana|fernanda|premium|enhanced/i.test(v.name)) || vozes.find(v => /^pt[-_]br/i.test(v.lang));
  const avisa = () => { V.tem = !!claudeTts || !!portugues(); V.aoDescobrir && V.aoDescobrir(V.tem); };
  const leVozes = () => { try { vozes = sint ? sint.getVoices() : []; } catch { vozes = []; } avisa(); };
  if (sint) { leVozes(); try { sint.addEventListener('voiceschanged', leVozes); } catch {} }
  if (window.claude && window.claude.use) window.claude.use('tts').then(t => { claudeTts = t; avisa(); }, () => {});

  // O iPhone só libera a fala dentro de um toque: chame aqui no toque que abre o programa.
  V.acorda = () => { if (!V.ligada || claudeTts || !sint) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; sint.speak(u); } catch {} };
  // Resolve quando ela termina de falar, quando alguém pula, se a fala não começou ou depois de um limite: o programa nunca fica esperando a voz.
  V.diz = (texto, limite = 7000) => {
    if (!V.ligada || !V.tem || !texto) return Promise.resolve();
    V.para(); const n = ++vez, som = DV.som, daqui = !claudeTts, teto = new Promise(ok => { solta = ok; setTimeout(ok, limite); }); som.abaixa(true);
    const fala = claudeTts ? claudeTts.speak(texto, { language: 'pt-BR', voice: 'airy', rate: 1.05 }).catch(e => { if (e && e.code === 'not_granted') { claudeTts = null; avisa(); } })
      : new Promise(ok => { try { const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.voice = portugues() || null; u.rate = 1.06; u.pitch = .88; u.onend = u.onerror = ok; sint.speak(u); } catch { ok(); } });
    const muda = new Promise(ok => { if (daqui) setTimeout(() => { if (!sint.speaking && !sint.pending) ok(); }, 400); });
    return Promise.race([fala, teto, muda]).then(() => { if (n === vez) som.abaixa(false); return n === vez; });
  };
  V.para = () => { vez++; if (solta) { solta(); solta = null; DV.som.abaixa(false); } try { claudeTts ? claudeTts.stop() : sint && sint.cancel(); } catch {} };
  DV.voz = V;
}
