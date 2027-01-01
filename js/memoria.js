// A memória do jogo fica em dois lugares: no aparelho e no espaço particular de quem joga, que só a própria pessoa lê.
// O iPhone apaga a memória do aparelho quando o Safari ou o app é encerrado. A cópia da conta sobrevive.
{
  const CHAVE = 'duvido.v1', INTERVALO = 1500, FRESCA = 8000, N = { conta: false }, CAMPOS = ['nome', 'som', 'fala', 'relogio', 'segurar', 'placar', 'vistos', 'fins', 'jogo'];
  const SEM_VOLTA = ['invalid_argument', 'not_granted', 'revoked', 'quota_exceeded', 'capability_disabled', 'capability_removed', 'transform_error']; // qualquer outro erro é passageiro
  let doc = null, lida = false, aqui = null, la = null, quando = 0, suja = false, enviando = false, retida = null, hora = null, antes = 0, falhas = 0, parada = false, soube = 0, fila = null, entregue = false, avisa = null, responde;

  // Só entra o que tem o formato certo: uma memória estragada não pode travar o jogo.
  function limpa(m) {
    const r = {}; if (!m || typeof m !== 'object') return r; const num = Number.isFinite, txt = x => typeof x === 'string';
    if (txt(m.nome)) r.nome = m.nome.slice(0, 14); for (const k of ['som', 'fala', 'relogio', 'segurar']) if (typeof m[k] === 'boolean') r[k] = m[k];
    if (Array.isArray(m.placar)) r.placar = m.placar.filter(l => l && txt(l.nome) && num(l.valor) && num(l.certas) && num(l.quando)).map(({ nome, valor, certas, quando, id }) => ({ nome, valor, certas, quando, ...txt(id) && { id } }));
    if (Array.isArray(m.vistos)) r.vistos = m.vistos.filter(txt); if (Array.isArray(m.fins)) r.fins = m.fins.filter(f => Array.isArray(f) && txt(f[0]) && num(f[1]) && num(f[2])).map(f => f.slice(0, 3));
    let g = m.jogo; if (txt(g)) try { g = JSON.parse(g); } catch {} if (g && typeof g === 'object') r.jogo = DV.emDia({ id: 'antiga ' + (g.usadas || [])[0], ...g }); if (num(m.quando)) r.quando = m.quando; return r;
  }
  N.le = () => { try { return limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch { return {}; } };
  const poe = m => { aqui = N.traco(m); quando = m.quando; try { localStorage.setItem(CHAVE, JSON.stringify(m)); } catch {} };
  N.guarda = (m, ja) => { poe(m); suja = true; parada = false; agenda(ja); };
  N.espelha = poe; // fica no aparelho; vai para a conta junto com a próxima mudança daqui
  N.agora = () => { parada = false; agenda(true); }; // manda já o que falta: ao sair da tela
  N.confere = () => { soube = 0; N.agora(); }; // lê a conta já: ao voltar do fundo, quando a internet volta e ao sair da capa, a partida pode ter andado em outra tela
  addEventListener('online', N.confere);
  N.resposta = new Promise(ok => { responde = ok; }); // cumprida quando a conta responde ou quando se sabe que não há conta
  const entrega = () => { if (!avisa || !fila) return; const [c, velha] = fila, primeira = !entregue; fila = null; entregue = true; avisa(c, velha, primeira); };
  N.quandoChegar = f => { avisa = f; entrega(); };

  // Duas listas viram uma, sempre a mesma em qualquer aparelho. Se cada um chegasse a uma lista diferente, duas telas abertas ficariam se respondendo sem parar.
  N.melhores = (...L) => { const m = new Map(), vale = (a, b) => b.valor - a.valor || b.certas - a.certas || a.quando - b.quando; for (const l of L.flat()) { const k = l.id || l.quando + l.nome, o = m.get(k); if (!o || vale(l, o) < 0) m.set(k, l); } return [...m.values()].sort((a, b) => vale(a, b) || (a.nome < b.nome ? -1 : 1)).slice(0, 5); };
  N.encerradas = (...L) => { const m = new Map(); for (const [id, q, certas] of L.flat()) { const o = m.get(id) || [id, 0, 0]; m.set(id, [id, Math.max(q, o[1]), Math.max(certas, o[2])]); } return [...m.values()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 40); };

  N.emOrdem = (velhas, novas) => { const s = new Set(velhas); for (const id of novas) { s.delete(id); s.add(id); } return s; }; // perguntas vistas, da que saiu há mais tempo para a última

  // aqui: o que esta tela tem. la: o que a conta tem. Só vai para a conta o campo que está diferente, e assim uma tela que ficou parada não apaga o que andou em outra.
  N.traco = m => Object.fromEntries(CAMPOS.map(k => [k, JSON.stringify(m[k])]));
  const falta = () => CAMPOS.filter(k => aqui[k] !== undefined && !(la && la[k] === aqui[k]));

  // Uma gravação por vez, só quando algo mudou, e nunca antes de saber o que já estava guardado: se a última notícia da conta não é fresca, relê antes.
  // soube: quando a última cópia da conta chegou aqui. A escuta pode atrasar meio minuto, e nesse tempo outra tela pode ter jogado.
  const pode = () => N.conta && !enviando && !parada && (!soube || suja && falta().length > 0);
  function agenda(ja) { if (!pode()) return; clearTimeout(hora); if (ja) envia(); else hora = setTimeout(envia, Math.max(0, INTERVALO - (Date.now() - antes))); }
  async function envia() {
    if (!pode()) return; enviando = true; antes = Date.now(); const leu = !soube || performance.now() - soube > FRESCA, inteira = !leu && (!la || !doc.update), K = leu ? [] : inteira ? CAMPOS : falta(), d = { quando };
    for (const k of K) if (aqui[k] !== undefined) d[k] = k === 'jogo' && aqui.jogo !== 'null' ? aqui.jogo : JSON.parse(aqui[k]); // a partida vai como texto, para nunca se misturar com a que já estava lá
    if (!leu) { suja = false; la = { ...la, ...Object.fromEntries(K.map(k => [k, aqui[k]])) }; }
    try {
      if (leu) { const s = await doc.get(); if (s.metadata && s.metadata.fromCache) throw 0; retida = s; }
      else { await (inteira ? doc.set(d) : doc.update(d)); falhas = 0; }
    } catch (e) {
      const c = e && e.code, sumiu = !leu && !inteira && c === 'invalid_argument'; soube = 0; if (!leu) suja = true; if (inteira || sumiu) la = null; else for (const k of K) delete la[k]; // sumiu: não há o que atualizar; na próxima vai inteira
      if (SEM_VOLTA.includes(c) && !sumiu) N.conta = false; else if (++falhas < 4) antes = Date.now() + 2000 * falhas + Math.random() * 1500; else { parada = true; falhas = 0; } // tenta de novo mais tarde; depois de quatro falhas, espera um motivo: outra mudança, a volta da internet ou da tela
    }
    enviando = false; if (retida) recebe(retida); agenda(leu && soube);
  }
  async function liga() {
    const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user && await user.id(); if (!id) return;
    doc = db.doc(`data/users/${id}/duvido`); // particular: nem o dono da página lê o de outra pessoa
    await new Promise(ok => escuta(ok, 0));
  }
  // A escuta fica ligada: se a partida andar em outra aba ou em outro aparelho, a tela parada daqui acompanha.
  function escuta(ok, tentativa) {
    doc.onSnapshot(s => { const m = s.metadata || {}; if (m.fromCache || m.hasPendingWrites) return; recebe(s); ok(); }, // só vale o que a conta confirmou
      e => { ok(); if (!SEM_VOLTA.includes(e && e.code) && tentativa < 3) setTimeout(escuta, 4000 * (tentativa + 1), ok, tentativa + 1); });
  }
  function recebe(s) {
    if (enviando) { retida = s; return; } retida = null; soube = performance.now(); // no meio de uma gravação não dá para saber se a cópia já tem o que está indo
    const c = s.exists ? { placar: [], vistos: [], fins: [], jogo: null, quando: 0, ...limpa(JSON.parse(JSON.stringify(s.data()))) } : null, velha = fila ? fila[1] : la; la = c && N.traco(c); if (!lida) lida = N.conta = true;
    if (entregue && velha && la && CAMPOS.every(k => la[k] === velha[k])) return; // é o eco do que saiu daqui
    fila = [c, velha]; entrega();
  }
  liga().catch(() => {}).then(responde);
  DV.memoria = N;
}
