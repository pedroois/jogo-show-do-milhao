// A memória do jogo fica em dois lugares: no aparelho e no espaço particular de quem joga, que só a própria pessoa lê.
// O iPhone apaga a memória do aparelho quando o Safari ou o app é encerrado. A cópia da conta sobrevive.
{
  const CHAVE = 'duvido.v1', INTERVALO = 1500, N = { conta: false };
  let doc = null, enviando = false, texto = null, enviado = null, hora = null, antes = 0, falhas = 0, copia, avisa = null, responde;

  // Só entra o que tem o formato certo: uma memória estragada não pode travar o jogo.
  function limpa(m) {
    const r = {}; if (!m || typeof m !== 'object') return r; const num = Number.isFinite;
    if (typeof m.nome === 'string') r.nome = m.nome.slice(0, 14); for (const k of ['som', 'voz', 'relogio', 'segurar']) if (typeof m[k] === 'boolean') r[k] = m[k];
    if (Array.isArray(m.placar)) r.placar = m.placar.filter(l => l && typeof l.nome === 'string' && num(l.valor) && num(l.certas) && num(l.quando)); if (Array.isArray(m.vistos)) r.vistos = m.vistos.filter(x => typeof x === 'string');
    if (m.jogo && typeof m.jogo === 'object') r.jogo = m.jogo; if (num(m.quando)) r.quando = m.quando; return r;
  }
  N.le = () => { try { return limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch { return {}; } };
  N.guarda = (m, ja) => { texto = JSON.stringify(m); try { localStorage.setItem(CHAVE, texto); } catch {} agenda(ja); };
  N.resposta = new Promise(ok => { responde = ok; }); // cumprida quando a conta responde ou quando se sabe que não há conta
  const entrega = () => { if (avisa && copia !== undefined) { const f = avisa; avisa = null; f(copia); } };
  N.quandoChegar = f => { avisa = f; entrega(); };

  // Uma gravação por vez, só quando algo mudou, e nunca antes de saber o que já estava guardado.
  const falta = () => N.conta && !enviando && texto !== null && texto !== enviado;
  function agenda(ja) { if (!falta()) return; clearTimeout(hora); if (ja) envia(); else hora = setTimeout(envia, Math.max(0, INTERVALO - (Date.now() - antes))); }
  async function envia() {
    if (!falta()) return; enviando = true; antes = Date.now(); const t = texto;
    try { await doc.set(JSON.parse(t)); enviado = t; falhas = 0; }
    catch (e) { if (!['unavailable', 'resource_exhausted'].includes(e && e.code)) N.conta = false; else if (++falhas < 4) antes = Date.now() + 2000 * falhas + Math.random() * 1500; else { enviado = t; falhas = 0; } } // tenta de novo mais tarde; depois de quatro falhas, espera a próxima mudança
    enviando = false; agenda();
  }
  async function liga() {
    const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user && await user.id(); if (!id) return;
    await new Promise(ok => {
      let solta = null, fim = false; const acaba = () => { if (fim) return; fim = true; if (solta) solta(); ok(); };
      doc = db.doc(`data/users/${id}/duvido`); // particular: nem o dono da página lê o de outra pessoa
      solta = doc.onSnapshot(s => { if (fim || (s.metadata && s.metadata.fromCache)) return; copia = s.exists ? { placar: [], vistos: [], jogo: null, quando: 0, ...limpa(s.data()) } : null; if (copia) copia = JSON.parse(JSON.stringify(copia)); N.conta = true; acaba(); entrega(); }, acaba); // só vale a leitura confirmada
      if (fim) solta();
    });
  }
  liga().catch(() => {}).then(responde);
  DV.memoria = N;
}
