// A memória do jogo fica em dois lugares: no aparelho e no espaço particular de quem joga, que só a própria pessoa lê.
// O iPhone apaga a memória do aparelho quando o Safari ou o app é encerrado. A cópia da conta sobrevive.
{
  const CHAVE = 'duvido.v1', INTERVALO = 1500, N = { conta: false };
  const SEM_VOLTA = ['invalid_argument', 'not_granted', 'revoked', 'quota_exceeded', 'capability_disabled', 'capability_removed', 'transform_error']; // qualquer outro erro é passageiro
  let doc = null, lida = false, primeira = true, enviando = false, texto = null, enviado = null, hora = null, antes = 0, falhas = 0, parada = false, copia, avisa = null, responde;

  // Só entra o que tem o formato certo: uma memória estragada não pode travar o jogo.
  function limpa(m) {
    const r = {}; if (!m || typeof m !== 'object') return r; const num = Number.isFinite;
    if (typeof m.nome === 'string') r.nome = m.nome.slice(0, 14); for (const k of ['som', 'voz', 'relogio', 'segurar']) if (typeof m[k] === 'boolean') r[k] = m[k];
    if (Array.isArray(m.placar)) r.placar = m.placar.filter(l => l && typeof l.nome === 'string' && num(l.valor) && num(l.certas) && num(l.quando)); if (Array.isArray(m.vistos)) r.vistos = m.vistos.filter(x => typeof x === 'string');
    if (m.jogo && typeof m.jogo === 'object') r.jogo = m.jogo; if (num(m.quando)) r.quando = m.quando; return r;
  }
  N.le = () => { try { return limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch { return {}; } };
  // conhece: a hora da cópia mais nova que este aparelho já viu, recebida ou enviada por ele.
  // Separa “a conta ficou para trás” de “a conta tem algo que eu nunca vi”, e assim nenhuma partida some calada nem volta depois de encerrada.
  const VISTA = 'duvido.conta'; let vista = 0; const conhece = q => { vista = Math.max(vista, q || 0); try { localStorage.setItem(VISTA, vista); } catch {} };
  try { const g = localStorage.getItem(VISTA); conhece(g === null ? N.le().quando : +g); } catch {}
  N.guarda = (m, ja) => { parada = false; texto = JSON.stringify(m); try { localStorage.setItem(CHAVE, texto); } catch {} agenda(ja); };
  N.espelha = m => { texto = enviado = JSON.stringify(m); try { localStorage.setItem(CHAVE, texto); } catch {} }; // veio da conta: fica também no aparelho, sem mandar de volta
  N.agora = () => { parada = false; agenda(true); }; // manda já o que falta, sem mudar a hora da memória: ao sair da tela, ao voltar e quando a internet volta
  addEventListener('online', N.agora);
  N.resposta = new Promise(ok => { responde = ok; }); // cumprida quando a conta responde ou quando se sabe que não há conta
  const entrega = () => { if (!avisa || copia === undefined) return; const c = copia, p = primeira; copia = undefined; primeira = false; avisa(c, p); };
  N.quandoChegar = f => { avisa = f; entrega(); };

  // Uma gravação por vez, só quando algo mudou, e nunca antes de saber o que já estava guardado.
  const falta = () => N.conta && !enviando && !parada && texto !== null && texto !== enviado;
  function agenda(ja) { if (!falta()) return; clearTimeout(hora); if (ja) envia(); else hora = setTimeout(envia, Math.max(0, INTERVALO - (Date.now() - antes))); }
  async function envia() {
    if (!falta()) return; enviando = true; antes = Date.now(); const t = texto, m = JSON.parse(t); conhece(m.quando);
    try { await doc.set(m); enviado = t; falhas = 0; }
    catch (e) { if (SEM_VOLTA.includes(e && e.code)) N.conta = false; else if (++falhas < 4) antes = Date.now() + 2000 * falhas + Math.random() * 1500; else { parada = true; falhas = 0; } } // tenta de novo mais tarde; depois de quatro falhas, espera um motivo: outra mudança, a volta da internet ou da tela
    enviando = false; agenda();
  }
  async function liga() {
    const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user && await user.id(); if (!id) return;
    doc = db.doc(`data/users/${id}/duvido`); // particular: nem o dono da página lê o de outra pessoa
    await new Promise(ok => escuta(ok, 0));
  }
  // A escuta fica ligada: se a partida andar em outra aba ou em outro aparelho, a capa daqui acompanha.
  function escuta(ok, tentativa) {
    doc.onSnapshot(s => {
      const m = s.metadata || {}; if (m.fromCache || m.hasPendingWrites) return; // só vale o que a conta confirmou
      if (!lida) { lida = N.conta = true; texto = null; } // o que esperava para ser gravado é de antes desta leitura: quem recebe a cópia decide de novo
      copia = s.exists ? JSON.parse(JSON.stringify({ placar: [], vistos: [], jogo: null, quando: 0, ...limpa(s.data()) })) : null; if (copia) { copia.nova = copia.quando > vista; conhece(copia.quando); } ok(); entrega();
    }, e => { ok(); if (!SEM_VOLTA.includes(e && e.code) && tentativa < 3) setTimeout(escuta, 4000 * (tentativa + 1), ok, tentativa + 1); });
  }
  liga().catch(() => {}).then(responde);
  DV.memoria = N;
}
