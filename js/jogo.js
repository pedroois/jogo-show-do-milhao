// O programa: fases, relógio, dedo que trava, ajudas, suspense, revelação e final.
{
  const D = DV, S = D.som, V = D.voz, $ = id => document.getElementById(id), corpo = document.body, LETRAS = 'ABCD';
  const midia = matchMedia('(prefers-reduced-motion: reduce)'), calmo = () => midia.matches;
  const est = D.est = new D.Estudio($('palco'));
  const icone = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const cria = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto != null) e.textContent = texto; return e; };

  // ---- memória (aparelho e conta: memoria.js) ----
  const M = { nome: '', som: true, fala: true, relogio: true, segurar: true, placar: [], vistos: [], fins: [], jogo: null, quando: 0, ...D.memoria.le() }; // fins: as partidas que já acabaram: [id, quando, certas]
  let vistos = new Set(M.vistos), aoAbrir = { ...M }; // aoAbrir: como a memória estava quando a página abriu
  const anota = ja => { M.vistos = [...vistos]; M.quando = Math.max(Date.now(), M.quando + 1); D.memoria.guarda(M, ja); }; // opções e placar; a partida guardada fica como está
  const salva = ja => { if (j && !j.fim) { j.em = Math.max(Date.now(), (j.em || 0) + 1); M.jogo = j; } anota(ja); }; // em: sempre cresce, mesmo que o relógio do aparelho ande para trás. Entre duas cópias da mesma partida, diz qual andou mais
  const risca = (g, em = Date.now()) => { M.fins = D.memoria.encerradas(M.fins, [[g.id, em, g.ganho]]); if (M.jogo && M.jogo.id === g.id) M.jogo = null; }; // uma cópia atrasada não traz de volta a partida que acabou

  // ---- estado da partida ----
  let banco = [], porId = new Map(), j = null, P = null; // j: jogo (regras.js); P: pergunta na tela
  let vez = 0; // cada sequência guarda o seu número; se ele mudar, a sequência antiga para sozinha
  let aceita = false, curiosa = false, sel = -1, dedo = null, armada = null, teclas = [], fugiu = false, estreia = !M.placar.length;
  let escolhe = null; // com as cartas na mesa: a função que recebe a escolhida
  const rel = { total: 40, resta: 40, gasto: 0, anda: false, metade: false, ultimo: 0 };

  // ---- esperas que um toque adianta ----
  const esperas = new Set();
  const pausa = ms => new Promise(ok => { const fim = () => { clearTimeout(id); esperas.delete(fim); ok(); }, id = setTimeout(fim, ms); esperas.add(fim); });
  let pulou = -1e4; const pular = () => { V.para(); if (esperas.size) { pulou = performance.now(); est.pressa = 5; for (const f of [...esperas]) f(); } };

  // ---- um toque vale só para a tela em que começou ----
  // Quem toca depressa para adiantar não aperta sem querer o botão da tela que acabou de chegar.
  // Os botões da placa e do final só aparecem quando já valem, e somem enquanto os toques apressados continuam.
  // Já um botão à vista não estica a espera: quem insiste nele seria ignorado para sempre.
  let chegada = 0, livre = 0, guardou = -1e4, mostraBotoes, toque = { fase: '', cedo: false, quando: -1e4, valia: false }; // valia: as letras estavam valendo quando o dedo encostou
  const assenta = (ms = 350, tela) => { livre = Math.max(livre, performance.now() + ms); if (!tela) return; corpo.classList.add('assentando'); clearTimeout(mostraBotoes); mostraBotoes = setTimeout(() => corpo.classList.remove('assentando'), livre - performance.now()); };
  document.addEventListener('pointerdown', () => { const t = performance.now(), cedo = t < livre; toque = { fase: corpo.dataset.fase, cedo, quando: t, valia: aceita }; if (cedo && corpo.classList.contains('assentando')) assenta(450, true); }, { passive: true, capture: true });
  document.addEventListener('pointerup', () => { toque.quando = performance.now(); }, { passive: true, capture: true });
  document.addEventListener('click', e => { const t = performance.now(), doDedo = e.detail && t - toque.quando < 700; if (doDedo ? toque.cedo || toque.fase !== corpo.dataset.fase : t < livre) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---- telas ----
  const mede = ja => { const r = $('janela').getBoundingClientRect(); corpo.style.setProperty('--cena', r.height + 'px'); corpo.classList.toggle('baixa', r.height < 200); const c = $('fala').firstElementChild; if (c) equilibra($('fala'), c); if (r.width > 10 && r.height > 10) est.mede({ x: r.left, y: r.top, w: r.width, h: r.height }, ja); };
  function fase(nome) { if (corpo.dataset.fase !== nome) { chegada = performance.now(); assenta(chegada - pulou < 500 ? 700 : 350, true); for (const id of ['slam', 'gc']) $(id).classList.remove('vai'); } corpo.dataset.fase = nome; corpo.classList.remove('pressa', 'segurando', 'revela', 'curiosa', 'coberta', 'cartas'); escolhe = null; mede(true); }
  function luz(i, ja) { corpo.dataset.faixa = i; est.luz(i, ja); }
  function cabe(el, min = 20) { el.style.fontSize = ''; const pai = el.parentElement.clientWidth; let f = parseFloat(getComputedStyle(el).fontSize); const w = el.scrollWidth; if (w > pai && pai > 40) el.style.fontSize = Math.max(min, Math.floor(f * pai / w * .98)) + 'px'; }
  const relanca = (el, classe) => { el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); };
  const curto = v => v >= 1e6 ? '1\u00a0milhão' : v ? `${v / 1000}\u00a0mil` : 'nada';

  // ---- falas ----
  const dados = extra => { const n = j ? j.n : 1; return { nome: (j && j.nome) || 'Participante', letra: sel >= 0 ? LETRAS[sel] : '', premio: D.reais(D.PREMIOS[n]), ganho: j ? (j.ganho ? D.reais(D.naMao(j)) : 'nada') : '', relogio: M.relogio, segurar: M.segurar, resta: rel.resta, garantido: j ? (j.garantido ? D.reais(D.seErrar(j)) : 'nada') : '', perde: j ? D.reais(D.naMao(j) - D.seErrar(j)) : '', certa: j && j.perg ? LETRAS[D.certa(j)] : '', ...extra }; };
  let falaN = 0, falaSome, lendo = 0; const ocupada = () => V.falando() || performance.now() < lendo; // lendo: até quando a legenda da tela tem direito de ficar
  const quem = () => (j && j.nome) || 'Participante';
  // No Safari, o fundo que acompanha cada linha (box-decoration-break: clone) desliga o text-wrap: balance e sobra uma palavra sozinha embaixo.
  // Aqui as quebras são medidas sem esse fundo e depois fixadas.
  function equilibra(el, caixa) { for (const b of caixa.querySelectorAll('br')) b.remove(); const quebras = []; let y = null; el.classList.add('medindo'); for (const e of caixa.children) { const t = e.offsetTop; if (y !== null && t - y > 6) quebras.push(e); y = t; } el.classList.remove('medindo'); for (const e of quebras) e.before(document.createElement('br')); }
  // Mostra a legenda palavra por palavra, junto com a voz gravada. Sem gravação, no ritmo de quem lê. A promessa acaba quando ela termina a frase, ou quando deu tempo de ler.
  function mostra(texto, producao) {
    const n = ++falaN, el = $('fala'), caixa = cria('span'), palavras = texto.split(' '), voz = producao ? null : V.ensaia(texto, quem()); clearTimeout(falaSome);
    palavras.forEach((w, i) => { const e = cria('i', '', w); if (voz) e.style.animationDelay = Math.round(voz.quando[i]) + 'ms'; else e.style.setProperty('--i', i); caixa.append(e, i < palavras.length - 1 ? ' ' : ''); });
    el.className = producao ? 'producao' : voz ? 'aguarda' : ''; el.replaceChildren(caixa); equilibra(el, caixa); $('ouve').textContent = voz ? '' : texto; // o leitor de tela só diz o que a voz não disser
    const leitura = voz ? voz.dura + 150 : Math.max(1100, 420 + texto.length * 43); lendo = performance.now() + leitura; const some = () => { falaSome = setTimeout(() => { if (n === falaN) el.replaceChildren(); }, leitura + 1900); };
    if (!voz) { V.para(); if (!producao) est.fala((calmo() ? 0 : palavras.length * 62) + 250); some(); return pausa(leitura); }
    return soltaVoz(voz).then(pulada => { if (n !== falaN) return; if (!voz.soou) $('ouve').textContent = texto; el.classList.remove('aguarda'); some(); if (!pulada) return pausa(leitura); });
  }
  // Espera a voz começar: se a gravação não chegar a tempo, a cena segue só com a legenda. Devolve true se a pessoa pulou a fala antes disso.
  async function soltaVoz(voz) { const marca = performance.now(), fica = () => {}; esperas.add(fica); voz.soou = await voz.toca(); esperas.delete(fica); const pulada = pulou > marca; if (!pulada && voz.soou !== null) est.fala(voz.dura); return pulada; }
  async function recita(texto) { const voz = V.ensaia(texto, quem()); if (!voz) return false; cala(); if (await soltaVoz(voz)) return true; if (voz.soou === false) { est.fala(0); return false; } await pausa(voz.dura); return true; } // só a voz: o texto já está na tela. false: ela não leu, então basta o tempo de olhar
  const falada = () => V.ligada && V.tem && !S.mudo, comFala = (ms, linha) => Promise.all([pausa(ms), falada() && linha]); // com a voz ligada, ela termina a frase
  const diz = (tipo, extra) => mostra(D.fala(tipo, dados(extra)));
  const vem = (...tipos) => { const d = dados(); V.prepara(tipos.flatMap(t => (d.letra ? [d.letra] : [...LETRAS]).map(letra => D.espia(t, { ...d, letra }))), quem()); }; // busca antes as gravações do que ela deve dizer daqui a pouco
  const cala = () => { falaN++; lendo = 0; clearTimeout(falaSome); $('fala').replaceChildren(); V.para(); };
  function slam(rotulo, texto, ms) { const e = $('slam'), b = e.lastElementChild; e.firstElementChild.textContent = rotulo; b.className = texto ? '' : 'logo'; if (texto) b.textContent = texto; else b.innerHTML = $('logo').innerHTML; e.style.setProperty('--d', ms + 'ms'); e.classList.remove('vai'); cabe(b); relanca(e, 'vai'); setTimeout(() => e.classList.remove('vai'), ms); }
  function gc(nome, sub) { const e = $('gc'); e.firstElementChild.textContent = nome; e.lastElementChild.textContent = sub; relanca(e, 'vai'); setTimeout(() => e.classList.remove('vai'), 3100); }

  // ---- topo ----
  function topo(rotulo = 'Valendo') {
    $('rotulo').textContent = rotulo; $('premio').textContent = D.reais(D.valendo(j)); $('b-premio').setAttribute('aria-label', `${rotulo} ${D.falado(D.valendo(j))}. Pergunta ${j.n} de ${D.ULTIMA}. Ver todos os prêmios`);
    $('degraus').innerHTML = Array.from({ length: D.ULTIMA }, (_, i) => `<i class="${i < j.ganho ? 'foi' : i === j.ganho ? 'vez' : ''}"></i>`).join('');
    $('leva').textContent = 'leva ' + curto(D.naMao(j)); $('b-parar').disabled = !j.ganho || corpo.dataset.fase === 'resultado';
  }

  // ---- abertura ----
  async function entra(nome) {
    if (!V.tem) V.busca(); // sem o índice, ela fica muda: pede de novo enquanto a abertura corre
    escreveu = false; const v = ++vez, volta = !estreia && (nome === M.nome || M.placar.some(l => l.nome === nome)); estreia = false; S.liga(); acordado(); est.fol = { s: 0, n: 0, antes: 0 }; j = D.novo(nome); j.novato = !volta; M.nome = nome === 'Participante' ? '' : nome; salva(); cala();
    fase('abertura'); vem(...(volta ? ['volta'] : ['abertura', 'abertura2']), 'valendo1'); luz(2, true); S.para(.05); const cena = est.abertura(); $('pula').textContent = volta ? 'Toque para adiantar' : 'Melhor com som: tire o iPhone do silencioso'; await pausa(calmo() ? 200 : 1760); if (v !== vez) return;
    S.vinheta(); S.aplauso(.9); slam('Começa agora', '', 2000); S.trilha('tema'); await Promise.race([Promise.all([cena, pausa(1900)]), pausa(2300)]); if (v !== vez) return; $('pula').textContent = 'Toque para adiantar';
    est.cara('apresenta');
    if (volta) { gc(nome, 'vale até um milhão'); await diz('volta'); }
    else { gc('Áurea Valente', 'apresenta, duvidando'); await diz('abertura'); if (v !== vez) return; est.plano('perto', true); est.cara('encara'); gc(nome, 'vale até um milhão'); await diz('abertura2'); }
    if (v === vez) pergunta();
  }

  // ---- pergunta ----
  function montaTecla(k, i) {
    const b = cria('button', 'tecla apagada'), dentro = alvo => { alvo.append(cria('span', 'l', LETRAS[i]), cria('span', 't', P.a[k]), cria('span', 'v')); return alvo; };
    let t0 = 0, p0 = -1e3, era = false; b.type = 'button'; dentro(b); b.append(cria('span', 'barra'), dentro(cria('span', 'cheia'))); b.lastElementChild.setAttribute('aria-hidden', 'true');
    b.addEventListener('touchstart', e => { t0 = e.timeStamp; }, { passive: true }); b.addEventListener('touchend', e => { if (e.timeStamp - t0 > 25) e.preventDefault(); }, { passive: false }); // sem isto, tocar e segurar abre a lupa de texto do iPhone
    b.addEventListener('pointerdown', e => { p0 = e.timeStamp; era = sel === i; desce(i, e); }); b.addEventListener('pointermove', mexe); b.addEventListener('pointerup', sobe); b.addEventListener('pointercancel', () => larga(true)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('animationend', e => { if (e.animationName === 'acende' || e.animationName === 'chama') b.classList.remove(e.animationName); });
    b.addEventListener('click', e => { if (e.timeStamp - p0 < 25 ? era : e.detail === 0) ativa(i); }); return b; // teclado e leitores de tela: o VoiceOver manda o toque inteiro de uma vez
  }
  function rotula(i) { if (!j || !j.perg || !P) return; const k = j.perg.ordem[i], b = teclas[i], voto = j.perg.votos && j.perg.votos[k], cort = j.perg.cortadas.includes(k); b.setAttribute('aria-label', `${LETRAS[i]}: ${P.a[k]}${cort ? ', cortada' : ''}${voto && !cort ? `, ${voto} por cento da plateia` : ''}`); b.setAttribute('aria-pressed', sel === i); if (cort) b.setAttribute('aria-disabled', 'true'); const dica = sel === i && aceita && !curiosa ? (M.segurar ? 'segure' : 'toque de novo') : ''; for (const e of b.querySelectorAll('.v')) e.textContent = voto != null && !cort ? voto + '%' : dica; b.style.setProperty('--v', voto && !cort ? voto / 100 : 0); }
  function monta() {
    P = porId.get(j.perg.id); sel = -1; $('cat').textContent = P.c; const q = $('pergunta'); q.textContent = P.q; q.style.opacity = 0;
    teclas = j.perg.ordem.map(montaTecla); $('teclas').replaceChildren(...teclas); teclas.forEach((_, i) => rotula(i)); $('ponto').hidden = true; if (j.perg.dica) sopra(); ajudas();
  }
  async function pergunta(modo = 'nova') { // nova, pulo ou retoma
    const v = ++vez, n = j.n, f = D.luzDe(n), mudou = +corpo.dataset.faixa !== f || modo === 'retoma'; aceita = curiosa = false; dedo = cedinho = null; rel.anda = false; desarma();
    if (!j.perg) { D.sorteia(j, banco, vistos); j.resta = null; } j.tela = 'pergunta'; salva(); if (modo !== 'pulo') cala(); est.calma(); est.nivel = n - 1;
    rel.total = D.TEMPO[n]; rel.resta = Math.min(j.resta || rel.total, rel.total); rel.gasto = rel.total - rel.resta; rel.metade = rel.resta < rel.total * .5; rel.pressa = false; monta(); est.anel = { modo: 'relogio', frac: rel.resta / rel.total }; if (modo !== 'retoma') V.prepara([P.q]); vem('valendo' + n, 'escolheu', 'rapido');
    if (n === D.ULTIMA && modo === 'nova') { // a última: ela manda, e o estúdio apaga
      fase('valendo'); S.para(.3); est.plano('aberto', true); est.cara('seria'); await diz('valendo12'); if (v !== vez) return; S.chave(); est.mestreA = 0; await pausa(1100); if (v !== vez) return; S.chave(); luz(3, true); est.mestre = .2; est.mestreA = 1; est.celulares = 1; est.cam.treme = 3; await pausa(900); if (v !== vez) return;
    } else if (mudou) { luz(f, modo === 'nova'); if (modo === 'nova') { S.chave(); est.pisque(D.LUZ[f].luz2, .55); est.cam.treme = 3; } }
    est.celulares = n === D.ULTIMA ? 1 : 0;
    if (modo === 'nova') { fase('valendo'); S.para(.12); est.plano('medio', true); est.cara('apresenta'); const ms = n < 4 ? 1300 : n < 7 ? 1650 : 2000; S.valendo(f); slam('Valendo', curto(D.valendo(j)), ms); est.cam.treme = 4 + n * .5; await comFala(ms, n < D.ULTIMA && diz('valendo' + n)); if (v !== vez) return; }
    fase('pergunta'); topo(); pinta(); est.cara('le'); if (modo !== 'retoma') S.ficha(); const q = $('pergunta'); q.style.opacity = 1; if (!calmo() && q.animate) q.animate([{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    const le = modo !== 'retoma' && falada(), foca = () => q.focus({ preventScroll: true }); if (!le) foca(); const lida = le && await recita(P.q); if (v !== vez) return; if (le) foca(); // o foco faz o leitor de tela ler a pergunta: só depois dela
    if (!lida) await pausa(n < 4 ? 520 : n < 7 ? 800 : 1150); if (v !== vez) return; vem('mudou', 'soltou', 'metade', 'pressa', 'quase', 'fugiu'); V.prepara([D.espia('pressa', dados({ resta: 8 }))], quem()); // se ela ainda estiver falando aos dez segundos, a frase do fim é outra: busca as duas
    for (let i = 0; i < 4; i++) { teclas[i].classList.remove('apagada'); teclas[i].classList.add(j.perg.cortadas.includes(j.perg.ordem[i]) ? 'cortada' : 'acende'); S.tecla(i); if (!cedinho) await pausa(n < 4 ? 90 : 170); if (v !== vez) return; }
    est.cara('espera'); S.trilha(f); proxCara = 5; marcou = performance.now() + 550; if (D.naMesa(j)) usa('cartas'); else libera(); // quem saiu com as cartas na mesa volta para elas
  }
  let quer = null; const noTopo = f => { if (corpo.dataset.fase === 'pergunta' && !curiosa && !corpo.classList.contains('revela')) { quer = f; pular(); } }; // Parar, a pausa ou os prêmios enquanto ela ainda lê: adianta a cena e abre assim que as letras valerem
  function libera() { aceita = true; rel.anda = true; aperto(); if (quer) { const f = quer; quer = cedinho = null; return f(); } if (cedinho) { const c = cedinho; cedinho = null; desce(c.i, c.e); } }

  // ---- relógio (roda a cada quadro) ----
  let antes = 0, proxCara = 0, ledV = -1, segV = '';
  function pinta() { const fr = M.relogio ? rel.resta / rel.total : 1, q = Math.round(fr * 500); if (q !== ledV) { ledV = q; const vert = getComputedStyle($('led')).position === 'absolute'; $('led').firstElementChild.style.transform = vert ? `scaleY(${fr})` : `scaleX(${fr})`; } const s = M.relogio ? String(Math.ceil(rel.resta)) : ''; if (s !== segV) { segV = s; $('seg').textContent = s; if (s && +s <= 10) { $('conta').innerHTML = `<i>${s}</i>`; relanca($('conta'), 'bateu'); } } if (est.anel.modo === 'relogio') est.anel.frac = fr; }
  const aberta = () => document.querySelector('dialog[open]');
  function quadro(ts) {
    requestAnimationFrame(quadro); const dt = Math.min(.25, (ts - antes) / 1000); antes = ts; if (dedo) segura(ts);
    if (!rel.anda || aberta() || document.hidden) return; rel.gasto += dt; if ((proxCara -= dt) < 0) { proxCara = 5 + Math.random() * 5; if (!dedo && aceita) est.cara(['espera', 'duvida', 'espera', 'seria'][Math.random() * 4 | 0]); }
    if (!M.relogio || curiosa) return; const a = rel.resta; rel.resta = Math.max(0, a - dt); j.resta = rel.resta;
    if (!rel.metade && rel.resta < rel.total * .48) { rel.metade = true; if (!dedo && !ocupada()) diz('metade'); salva(); } // o relógio nunca corta uma frase dela, nem a explicação de uma ajuda
    if (rel.resta <= 10 && !est.anel.alerta) { corpo.classList.add('pressa'); est.anel.alerta = true; est.agito = .5; rel.pressa = true; vem('tempo'); if (!dedo) S.coracao(116, .55); }
    if (rel.pressa && !dedo && !ocupada()) { rel.pressa = false; if (rel.resta > 6) diz('pressa'); } // espera ela terminar, se ainda der tempo
    if (rel.resta < 10 && Math.ceil(a) !== Math.ceil(rel.resta)) { S.tique(rel.resta < 5); est.bate(rel.resta < 5 ? .8 : .45); }
    if (!dedo && aceita && j.n > 3 && !calmo()) { est.cam.za = 1 + .2 * (1 - rel.resta / rel.total); est.cam.vel = 1.4; }
    pinta(); if (rel.resta <= 0 && !dedo) acabou();
  }
  requestAnimationFrame(quadro);
  function aperto() { const on = M.relogio && aceita && !curiosa && rel.resta <= 10; if (!on) { corpo.classList.remove('pressa'); est.anel.alerta = rel.pressa = false; } if (!dedo) { if (on && !aberta()) S.coracao(116, .55); else S.semCoracao(); } }

  // ---- o dedo: tocar considera, segurar trava ----
  const cortada = i => j.perg.cortadas.includes(j.perg.ordem[i]);
  const treme = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
  function considera(i) {
    const mudou = sel >= 0 && sel !== i, rapido = sel < 0 && rel.gasto < 2.4; sel = i; teclas.forEach((_, k) => rotula(k)); S.escolhe(i); treme(8); const r = teclas[i].getBoundingClientRect(); est.cara('duvida'); est.olhaPara(r.left + 60, r.top); proxCara = 5; vem('duvido', 'travou', 'encara', 'veredito');
    if (j.novato && j.n === 1 && !mudou && M.segurar) mostra('Agora segure a letra para travar.', true); else diz(mudou ? 'mudou' : rapido ? 'rapido' : 'escolheu');
  }
  let cedinho = null, marcou = 0; // cedinho: o dedo que encostou enquanto as letras ainda acendiam
  function desce(i, e) {
    if (e.button || dedo) return; if (!aceita) { if (corpo.dataset.fase === 'pergunta' && !corpo.classList.contains('revela') && !curiosa && j.perg && !teclas[i].classList.contains('apagada')) cedinho = { i, e }; return; }
    if (cortada(i)) return; desarma(); if (curiosa) return chuta(i);
    const nova = sel !== i, t = performance.now(), firme = t - marcou > 350; marcou = Math.max(marcou, t); if (nova) considera(i); else if (!M.segurar) { if (firme) trava(i); return; } // com dois toques, um toque duplo sem querer não trava
    if (!M.segurar) return; try { teclas[i].setPointerCapture(e.pointerId); } catch {} dedo = { i, id: e.pointerId, ini: performance.now(), quando: e.timeStamp, p: 0, nova };
  }
  function ativa(i) { if (!aceita || cortada(i)) return; desarma(); if (curiosa) chuta(i); else if (sel === i) trava(i); else considera(i); }
  function segura(ts) {
    const t = ts - dedo.ini - 230, dura = D.SEGURAR[j.n]; if (t <= 0 || !aceita) return;
    if (!dedo.on) { dedo.on = true; teclas[dedo.i].classList.remove('chama'); corpo.classList.add('segurando'); S.sobe(dura / 1000); S.coracao(100 + j.n * 4, .9); est.cara('encara'); est.plano('perto', false, 900 / dura); est.barrasA = .6; cala(); }
    dedo.p = Math.min(1, t / dura); teclas[dedo.i].style.setProperty('--p', dedo.p); if (dedo.p >= 1) trava(dedo.i);
  }
  const mexe = e => { if (!dedo || e.pointerId !== dedo.id) return; const r = teclas[dedo.i].getBoundingClientRect(), m = 28; if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) larga(); };
  const LICAO = 'Um toque só não trava. Segure até a letra encher.';
  const sobe = e => { // um toque curto na letra já marcada: a pessoa acha que basta tocar. O VoiceOver manda o toque inteiro de uma vez, e o click logo atrás trava
    if (!dedo || e.pointerId !== dedo.id) return; const d = dedo; larga(); if (d.nova || d.p > .22 || !aceita || e.timeStamp - d.quando < 25) return;
    if ($('fala').textContent !== LICAO) mostra(LICAO, true); S.toque(); teclas[d.i].classList.remove('acende'); relanca(teclas[d.i], 'chama'); // quem insiste consegue ler: a frase não recomeça
  };
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => { if (cedinho && cedinho.e.pointerId === e.pointerId) cedinho = null; }, { passive: true, capture: true });
  function larga() {
    if (!dedo) return; const d = dedo; dedo = null; teclas[d.i].style.setProperty('--p', 0); corpo.classList.remove('segurando');
    if (d.on) { S.solta(); S.semCoracao(); est.plano('medio'); est.barrasA = 0; est.cara('duvida'); if (rel.resta > 10 && M.relogio) corpo.classList.remove('pressa'); else if (M.relogio && rel.resta > 0) S.coracao(116, .55); if (d.p > .22) { diz('soltou'); vem('soltou'); } }
    if (M.relogio && rel.resta <= 0 && aceita) acabou();
  }

  // ---- travou ----
  async function trava(i, retoma) {
    const v = ++vez, n = j.n, forca = (n - 1) / 11; aceita = false; dedo = quer = null; rel.anda = false; sel = i; j.travada = i; j.resta = rel.resta; salva(); corpo.classList.remove('segurando', 'pressa'); S.solta(); S.semCoracao(); S.para(.04); S.trava(); treme([30, 40, 60]); est.cam.treme = 9; est.bate(1.6); est.pisque(D.LUZ[D.luzDe(n)].luz2, .35); cala();
    teclas.forEach((b, k) => { b.classList.toggle('trava', k === i); rotula(k); }); await pausa(retoma || calmo() ? 150 : 460); if (v !== vez) return;
    const [l, t] = $('travada').querySelectorAll('.l,.t'); l.textContent = LETRAS[i]; t.textContent = P.a[j.perg.ordem[i]]; fase('suspense'); est.suspense(true, forca); S.coracao(74 + n * 3, .75 + forca * .3);
    slam('Letra ' + LETRAS[i], '', 1100); S.carimbo(); est.cam.treme = 7; $('ouve').textContent = `Letra ${LETRAS[i]} travada.${falada() ? '' : ' Duvido.'}`; const ok = i === D.certa(j), respiro = () => falada() && pausa(240 + n * 45), /* com a voz, o silêncio entre as frases também conta */ comercial = j.intervalo !== n && (n === D.ULTIMA || !j.intervalo && (n === 9 || n === 10) && Math.random() < .35); await Promise.all([pausa(950), recita(D.fala('duvido'))]); if (v !== vez) return; vem(...(!ok ? ['errou', 'errouAlto', 'estaErrada'] : n < D.ULTIMA ? ['acertou', 'acertouAlto', 'estaCerta'] : ['certaFinal']), ...(comercial ? ['intervalo', 'voltamos'] : [])); if (ok && n === D.ULTIMA) V.prepara(doMilhao(), quem());
    if (n >= 4) { await diz(n < 7 && Math.random() < .5 ? 'encara' : 'travou'); if (v !== vez) return; await respiro(); if (v !== vez) return; } // uma fala no meio do caminho, duas de cem mil para cima
    if (n >= 7) { vem('encara'); await diz('encara'); if (v !== vez) return; await respiro(); if (v !== vez) return; }
    if (n >= 8) { est.plano('olhos', true, .4); await pausa(700 + n * 60); if (v !== vez) return; }
    if (comercial) { j.intervalo = n; salva(); await intervalo(v); if (v !== vez) return; S.coracao(96 + n, 1); est.suspense(true, 1); await diz('voltamos'); if (v !== vez) return; }
    const noAr = Math.random() < (n > 9 ? 1 : n > 6 ? .7 : n > 3 ? .4 : 0); if (noAr) { S.ritmo && S.ritmo(100 + n * 4); await diz('veredito'); if (v !== vez) return; } // “A letra B… está…”: o coração acelera, para de repente, e a revelação completa a frase
    S.semCoracao(); if (!noAr) cala(); await pausa(n < 4 ? 260 : 380 + n * (noAr ? 80 : 55)); if (v === vez) revela(i, noAr); // um segundo de silêncio antes da resposta
  }

  const MARCAS = [
    ['', 'Esmaltes Unha Roída', 'Porque você chegou até aqui.', '<path d="M18 5h12v15H18z" fill="#2A1200"/><path d="M14 20h20l3 5v15a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V25z" fill="#D21F3C"/><path d="M15 27v11" stroke="#fff" stroke-width="2.4"/>'],
    ['b2', 'Chá Calma Nada', 'Camomila, melissa e um pouco de suspense.', '<path d="M8 20h27v10a11 11 0 0 1-11 11h-5A11 11 0 0 1 8 30z" fill="#fff"/><path d="M35 23h3a5 5 0 0 1 0 10h-4M5 44h34"/><path d="M16 15c-3-4 3-5 0-9M25 15c-3-4 3-5 0-9"/>'],
    ['b3', 'Colchões Noite em Claro', 'Para quem vai lembrar desta pergunta às três da manhã.', '<path d="M4 25h40v10H4z" fill="#fff"/><path d="M7 25v-4a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v4z" fill="#fff"/><path d="M4 30h40M8 35v5M40 35v5"/><path d="M36 5a7 7 0 1 0 6 10 6 6 0 0 1-6-10z" fill="#2A1200"/>'],
  ];
  let marcaN = Math.random() * MARCAS.length | 0; // as marcas se revezam: dois comerciais na mesma noite nunca são iguais
  async function intervalo(v) { // corta para o comercial bem na hora
    est.cara('sorri'); await diz('intervalo'); if (v !== vez) return; const t = $('intervalo'), [cor, marca, texto, desenho] = MARCAS[marcaN++ % MARCAS.length]; S.semCoracao(); cala(); t.className = ''; t.hidden = false; S.vinheta(); t.innerHTML = `<div class="volta">${'<svg style="stroke:none"><use href="#i-logo" style="stroke:#2A1200"/></svg>'}<b>Voltamos já</b></div>`; await pausa(1500);
    if (v === vez) { t.className = cor; S.moeda && S.moeda(); S.conta(.8); t.innerHTML = `<svg class="prod" viewBox="0 0 48 48">${desenho}</svg><b>${marca}</b><p>${texto}</p>`; await pausa(2500); } t.hidden = true;
  }

  // ---- a resposta ----
  async function revela(i, noAr) {
    const v = vez, n = j.n, c = D.certa(j), ok = i === c, tudo = dados(); fase('pergunta'); corpo.classList.add('revela'); topo(); teclas.forEach((b, k) => { b.classList.remove('acende', 'apagada'); b.classList.toggle('trava', k === i && ok); }); delete j.travada;
    if (ok) {
      teclas[i].classList.remove('trava'); teclas[i].classList.add('certa'); est.nivel = n; const fim = D.acertou(j, rel.gasto); j.tela = 'resultado'; j.ultima = P.id; j.resta = null; if (fim) encerra('venceu'); else salva();
      if (fim) return vitoria(v, noAr); vem(convite()); S.acerto(n); est.acerto(n); treme(40); await Promise.all([pausa(n < 4 ? 1500 : n < 7 ? 2000 : 2600), mostra(D.fala(noAr ? 'estaCerta' : n > 6 ? 'acertouAlto' : 'acertou', tudo))]); if (v === vez) resultado(D.PREMIOS[n - 1]);
    } else {
      teclas[i].classList.add('errada'); encerra('errou'); S.erro(); est.erro(); treme([80, 60, 160]); await pausa(700); if (v !== vez) return; teclas[c].classList.add('certa'); despenca(D.naMao(j), D.seErrar(j), 1500); await comFala(3300, mostra(D.fala(noAr ? 'estaErrada' : n > 6 ? 'errouAlto' : 'errou', tudo))); if (v === vez) final();
    }
  }
  function despenca(de, ate, ms) { // o dinheiro cai na placa, diante dela
    if (de <= ate) return; const el = $('premio'), v = vez, t0 = performance.now(); let bip = 0; $('rotulo').textContent = 'Na sua mão';
    const roda = ts => { if (v !== vez) return; const u = calmo() ? 1 : Math.min(1, Math.max(0, (ts - t0) / ms)); el.textContent = D.cheio(Math.round((de + (ate - de) * u * u) / 100) * 100); if (ts - bip > 70 && u < 1) { bip = ts; S.conta(1 - u); } if (u < 1) requestAnimationFrame(roda); }; requestAnimationFrame(roda);
  }
  async function acabou() { const v = ++vez; aceita = false; chegada = performance.now() + 900; /* quem ainda está tocando nas letras precisa ver o que aconteceu */ rel.anda = false; dedo = null; S.semCoracao(); S.para(.05); encerra('tempo'); corpo.classList.remove('segurando', 'pressa'); corpo.classList.add('revela'); S.erro(); est.erro(); const dita = diz('tempo'); await pausa(1500); if (v !== vez) return; chegada = performance.now() + 700; teclas[D.certa(j)].classList.add('certa'); $('rotulo').textContent = 'Na sua mão'; $('premio').textContent = D.reais(D.naMao(j)); relanca($('premio'), 'pula'); await comFala(2300, dita); if (v === vez) final(); }

  // ---- entre perguntas: seguir, garantir ou parar ----
  function contagem(de, ate, ms) { const el = $('ganho').querySelector('b'), t0 = performance.now(), v = vez; let bip = 0; el.textContent = D.cheio(ate); cabe(el); if (calmo()) return; const roda = ts => { if (v !== vez || corpo.dataset.fase !== 'resultado') return; const u = Math.min(1, Math.max(0, (ts - t0) / ms)), k = 1 - Math.pow(1 - u, 3); el.textContent = D.cheio(Math.round((de + (ate - de) * k) / 100) * 100); if (ts - bip > 62 && u < 1) { bip = ts; S.conta(k); } if (u < 1) requestAnimationFrame(roda); else { el.textContent = D.cheio(ate); relanca($('ganho'), 'pula'); } }; requestAnimationFrame(roda); }
  const convite = () => j.ganho === 3 && !j.garantiu ? 'podeGarantir' : j.ganho > 3 ? 'oferta' : 'ofertaLeve'; // o que ela diz na placa
  function resultado(de) {
    vez++; const q = porId.get(j.ultima), tem = D.naMao(j); aceita = false; rel.anda = false; fase('resultado'); topo('A próxima vale'); est.plano('medio', true); $('fato').replaceChildren(); if (q) { const s = cria('span'); s.append(cria('b', '', /[.!?…]$/.test(q.a[0]) ? q.a[0] : q.a[0] + '.'), ' ' + q.f); $('fato').append(s); } contagem(de ?? tem, tem, 700); botoes(); S.trilha('tema'); est.cara(j.ganho > 3 ? 'apresenta' : 'sorri'); diz(convite()); vem('valendo' + j.n, 'quase', ...($('b-garante').hidden ? [] : ['garantiu'])); $('b-segue').focus({ preventScroll: true });
  }
  function botoes() {
    const tem = D.naMao(j), g = $('b-garante'), c = $('cofre'); $('b-segue').textContent = j.n === D.ULTIMA ? 'Ir para o milhão' : `Arriscar por ${D.reais(D.valendo(j))}`; g.hidden = j.garantiu || j.ganho < 3; g.innerHTML = `Garantir ${curto(tem)}<small>fica seu mesmo se errar</small>`; $('b-para').innerHTML = `Parar<small>e levar ${curto(tem)}</small>`; c.hidden = !j.garantido; c.lastElementChild.textContent = `${D.reais(D.seErrar(j))} garantidos`;
  }
  $('b-segue').addEventListener('click', () => { S.toque(); if (corpo.dataset.fase === 'resultado') pergunta(); });
  $('b-garante').addEventListener('click', () => { if (j.garantiu) return; guardou = performance.now(); D.garante(j); salva(); S.carimbo(); botoes(); relanca($('cofre'), 'bate'); est.cam.treme = 4; est.cara('duvida'); diz('garantiu'); });
  $('b-para').addEventListener('click', () => { if (performance.now() - guardou > 700) pedeParar(); }); // ele toma o lugar do Garantir: o resto de um toque duplo não pode cair aqui
  $('b-parar').addEventListener('click', () => { if (aceita && !curiosa) pedeParar(); else noTopo(pedeParar); });

  // ---- parar ----
  function pedeParar() { S.toque(); larga(); desarma(); const tem = D.reais(D.naMao(j)), cai = j.garantido ? `com ${D.reais(D.seErrar(j))}` : 'sem nada'; $('t-parar').textContent = `Levar ${tem}?`; $('p-parar').textContent = `Se continuar e errar, você sai ${cai}. Se acertar, vai a ${D.reais(D.valendo(j))}.`; $('b-levar').textContent = `Levar ${tem}`; abre('d-parar'); est.cara('duvida'); diz('quase'); vem('ficou', ...(corpo.dataset.fase === 'pergunta' ? ['parou', 'curiosa', 'seria', 'naoSeria'] : ['fimParou'])); }
  $('b-ficar').addEventListener('click', () => { $('d-parar').close(); diz('ficou'); });
  $('b-levar').addEventListener('click', async () => {
    if (!viva()) return; const naPergunta = corpo.dataset.fase === 'pergunta'; $('d-parar').close(); const v = ++vez; rel.anda = false; S.para(.1); S.semCoracao(); encerra('parou'); S.carimbo(); S.aplauso(.7); est.cara('sorri'); corpo.classList.remove('pressa');
    if (!naPergunta) return final(); // na placa, o cheque vem na hora: nenhum botão antigo fica à mão
    curiosa = true; sel = -1; est.anel = { modo: 'cheio', frac: 1 }; corpo.classList.add('curiosa'); $('b-parar').disabled = true; teclas.forEach((_, k) => rotula(k)); aceita = false; await diz('parou'); if (v !== vez) return; aceita = true; est.cara('duvida'); diz('curiosa');
  });
  $('b-naosaber').addEventListener('click', () => { vez++; S.toque(); fim.perg = null; final(); });
  async function chuta(i) { // depois de parar: só pela curiosidade
    const v = ++vez, c = D.certa(j), ok = i === c; cala(); aceita = false; sel = i; corpo.classList.add('revela'); teclas[i].classList.add('trava'); S.trava(); est.suspense(true, .5); await pausa(1100); if (v !== vez) return; est.suspense(false); est.plano('medio', true); teclas[i].classList.remove('trava'); teclas[i].classList.add(ok ? 'certa' : 'errada'); teclas[c].classList.add('certa'); ok ? S.lamento() : S.aplauso(.8); est.cara(ok ? 'lamenta' : 'sorri'); await diz(ok ? 'seria' : 'naoSeria'); await pausa(900); if (v === vez) final();
  }

  // ---- ajudas ----
  const AJUDAS = { // nome, o que faz e a regra inteira, para a janela
    cartas: ['Cartas', 'vire uma de quatro e tire até três erradas', 'vire uma de quatro. O rei não tira nada, o ás tira uma errada, o dois tira duas e o três tira as três'],
    plateia: ['Plateia', 'duzentas pessoas votam'], ponto: ['Ponto', 'sopram uma dica no seu ouvido'], pula: ['Pular', 'outra pergunta, do mesmo valor', 'outra pergunta, do mesmo valor. São três pulos por programa'],
  };
  const quantas = id => D.AJUDAS[id] < 2 ? '' : j.ajudas[id] > 1 ? ` Você tem ${j.ajudas[id]} pulos.` : j.ajudas[id] ? ' É o seu último pulo.' : ' Os pulos acabaram.';
  $('ajudas').innerHTML = Object.entries(AJUDAS).map(([id, [nome]]) => `<button type="button" id="a-${id}">${icone(id)}${nome}${D.AJUDAS[id] > 1 ? '<b></b>' : ''}</button>`).join('');
  $('lista-ajudas').innerHTML = Object.entries(AJUDAS).map(([id, [nome, faz, regra]]) => `<li>${icone(id)}<span><b>${nome}:</b> ${regra || faz}.</span></li>`).join('');
  const ajudas = () => { for (const id in AJUDAS) { const b = $('a-' + id), n = b.querySelector('b'); b.setAttribute('aria-disabled', !j.ajudas[id]); b.setAttribute('aria-label', `${AJUDAS[id][0]}: ${AJUDAS[id][1]}.${quantas(id)}`); if (n) n.textContent = j.ajudas[id]; } };
  function desarma() { if (armada) { $('a-' + armada).classList.remove('pronta'); armada = null; } }
  for (const id in AJUDAS) $('a-' + id).addEventListener('click', () => {
    if (!aceita || curiosa || dedo || !j.ajudas[id]) return;
    if (armada !== id) { desarma(); armada = id; $('a-' + id).classList.add('pronta'); S.toque(); mostra(`${AJUDAS[id][0]}: ${AJUDAS[id][1]}.${quantas(id)} Toque de novo para usar.`, true); vem(...({ cartas: ['cartas'], plateia: ['plateia', 'plateiaDepois'], ponto: ['ponto'], pula: ['constar', j.ajudas.pula > 1 ? 'pula' : 'ultimoPulo'] })[id]); return; } // o primeiro toque explica, o segundo usa
    desarma(); usa(id);
  });
  async function usa(id) {
    const v = ++vez; aceita = false; rel.anda = false; S.semCoracao(); await ({ cartas, plateia, ponto, pula })[id](v); if (v !== vez) return;
    rel.resta = Math.min(rel.total, rel.resta + (id === 'cartas' ? 5 : 15)); j.resta = rel.resta; salva(); ajudas(); pinta(); aceita = true; teclas.forEach((_, k) => rotula(k)); proxCara = 3; libera();
  }
  // Quatro cartas viradas para baixo, no lugar das letras. A que a pessoa virar diz quantas erradas saem.
  const CARTAS = [['rei', 'K', 'Rei', 'não sai nenhuma'], ['as', 'A', 'Ás', 'sai uma errada'], ['dois', '2', 'Dois', 'saem duas erradas'], ['tres', '3', 'Três', 'saem as três erradas']];
  function vira(b, n) { const [tipo, letra, nome, faz] = CARTAS[n], f = b.querySelector('.frente'), naipe = `<svg aria-hidden="true"><use href="#n-${tipo}"/></svg>`; f.className = 'frente ' + tipo; f.innerHTML = `<b>${letra}</b><span>${naipe.repeat(n || 1)}</span><b>${letra}</b>`; b.setAttribute('aria-label', `${nome}: ${faz}`); b.classList.add('virada'); S.ficha(); }
  async function cartas(v) {
    if (!D.naMesa(j)) { D.cartas(j); ajudas(); salva(true); } // gasta antes de mostrar: recarregar a página não embaralha de novo
    const mesa = cria('div'), nota = cria('p', '', 'O rei não tira nada. O ás tira uma errada, o dois tira duas e o três tira as três.'); mesa.id = 'cartas'; mesa.setAttribute('role', 'group'); mesa.setAttribute('aria-label', 'Quatro cartas viradas para baixo. Escolha uma');
    const L = j.perg.cartas.map((_, i) => { const b = cria('button', 'carta'); b.type = 'button'; b.style.setProperty('--i', i); b.setAttribute('aria-label', `Carta ${i + 1}, virada para baixo`); b.innerHTML = '<span><span class="costas"><svg aria-hidden="true"><use href="#i-logo"/></svg></span><span class="frente"></span></span>'; b.addEventListener('click', () => escolhe && escolhe(i)); return b; });
    mesa.append(...L, nota); $('teclas').append(mesa); corpo.classList.add('cartas'); est.cara('apresenta'); diz('cartas'); assenta(420); // o resto de um toque duplo na ajuda não vira carta
    const escolhida = new Promise(ok => { escolhe = ok; }); for (let i = 0; i < 4; i++) { S.ficha(); await pausa(calmo() ? 0 : 95); if (v !== vez) return; } if (!mesa.contains(document.activeElement)) L[0].focus({ preventScroll: true });
    const k = await escolhida; if (v !== vez) return; escolhe = null; const n = D.vira(j, k), [tipo, , nome, faz] = CARTAS[n]; salva(true); cala(); vem(tipo);
    L.forEach((b, i) => { b.classList.add(i === k ? 'escolhida' : 'fora'); b.setAttribute('aria-disabled', true); }); nota.textContent = ''; S.escolhe(k); treme(12); S.sobe(1.2); S.coracao(112, .9); est.cara('encara'); est.plano('perto', false, 1.1); await pausa(calmo() ? 600 : 1250); if (v !== vez) return;
    S.solta(); S.semCoracao(); vira(L[k], n); await pausa(calmo() ? 0 : 300); if (v !== vez) return; nota.textContent = `${nome}: ${faz}`; est.plano('medio', true); est.cam.treme = n ? 4 : 2; est.cara(['sorri', 'duvida', 'apresenta', 'surpresa'][n]); if (n > 2) { S.acerto(2); S.aplauso(.9); est.confete(60); } else if (n) { S.valendo(0); S.aplauso(.2 + n * .15); } else S.lamento();
    const dita = diz(tipo); await pausa(1000); if (v !== vez) return; for (const i of [0, 1, 2, 3]) if (i !== k) { vira(L[i], j.perg.cartas[i]); await pausa(130); if (v !== vez) return; } // o que estava nas outras
    await Promise.all([dita, pausa(1100)]); if (v !== vez) return; mesa.classList.add('sai'); await pausa(calmo() ? 0 : 260); if (v !== vez) return; mesa.remove(); corpo.classList.remove('cartas'); est.cara('aponta');
    await corta(v, j.perg.cortadas.map(x => j.perg.ordem.indexOf(x)));
  }
  async function corta(v, fora) {
    for (const i of fora) { S.corta(); est.cam.treme = 4; const b = teclas[i], r = b.offsetTop, h = b.offsetHeight; if (!calmo()) for (const lado of ['a', 'b']) { const m = b.cloneNode(true); m.className = 'tecla metade ' + lado; m.setAttribute('aria-hidden', 'true'); m.tabIndex = -1; m.style.top = r + 'px'; m.style.height = h + 'px'; $('teclas').append(m); setTimeout(() => m.remove(), 760); } b.classList.remove('acende'); b.classList.add('cortada'); if (sel === i) sel = -1; rotula(i); await pausa(300); if (v !== vez) return; }
    await pausa(350); est.cara('duvida');
  }
  async function plateia(v) {
    const dita = diz('plateia'); est.cara('apresenta'); est.plano('aberto', false, 3); est.agito = .75; est.anel = { modo: 'cometa' }; const luzes = est.celulares; est.celulares = 1; const final = D.plateia(j); ajudas(); salva(); await pausa(600);
    const ms = calmo() ? 300 : 2300, t0 = performance.now(), vivos = [0, 1, 2, 3].filter(k => !cortada(k)); let i = 0;
    while (v === vez && performance.now() - t0 < ms) { const u = (performance.now() - t0) / ms; for (const k of vivos) { const alvo = final[j.perg.ordem[k]], x = Math.max(0, Math.round(alvo * Math.min(1, u * 1.15) + (Math.random() - .5) * 26 * (1 - u))); teclas[k].style.setProperty('--v', x / 100); for (const e of teclas[k].querySelectorAll('.v')) e.textContent = x + '%'; } S.voto(i++); await pausa(95); if (est.pressa > 1) break; }
    if (falada()) await dita; if (v !== vez) return; teclas.forEach((_, k) => rotula(k)); S.valendo(0); est.celulares = luzes; est.agito = .3; est.anel = { modo: 'relogio', frac: 1 }; est.plano('medio'); est.cara('duvida'); diz('plateiaDepois');
  }
  function sopra() { const p = $('ponto'); p.lastElementChild.textContent = P.d; p.hidden = false; }
  async function ponto(v) { const dita = diz('ponto'); est.cara('duvida', { olharX: .9, olharY: -.4, vira: .3 }); S.ponto(); await dita; if (v !== vez) return; S.ponto(); j.perg.dica = true; j.ajudas.ponto = 0; ajudas(); salva(); cala(); sopra(); $('ouve').textContent = 'No ponto: ' + P.d; await pausa(300); est.cara('espera'); }
  async function pula(v) {
    const c = D.certa(j); j.ajudas.pula--; j.perg = null; salva(true); const nova = { ...j, usadas: [...j.usadas], cats: [...j.cats] }; V.prepara([D.sorteia(nova, banco, vistos).q]); // sorteia já: enquanto ela conta a resposta desta, dá tempo de buscar a voz da próxima
    ajudas(); const era = diz('constar', { certa: LETRAS[c] }); teclas[c].classList.add('certa'); await comFala(1500, era); if (v !== vez) return; const dita = diz(j.ajudas.pula ? 'pula' : 'ultimoPulo'); S.ficha(); est.tween(520, u => { est.fichaVira = u * 2; }).then(() => { est.fichaVira = 0; }); if (!calmo()) for (const b of teclas) b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-110%)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); await comFala(420, dita); if (v !== vez) return;
    Object.assign(j, { perg: nova.perg, usadas: nova.usadas, cats: nova.cats, resta: null }); pergunta('pulo');
  }

  // ---- fim do programa ----
  let fim = null; const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
  const doMilhao = () => D.FALAS.venceu.map(t => t.replace('{nome}', quem())), despedida = f => ({ venceu: 'fimVenceu', parou: 'fimParou', tempo: f.valor ? 'fimZerou' : 'fimCedo', errou: f.valor ? 'fimSalvou' : f.certas ? 'fimPerdeu' : 'fimCedo' })[f.tipo];
  function encerra(tipo) { // grava na hora: fechar a página não apaga o prêmio
    const valor = tipo === 'venceu' ? 1e6 : tipo === 'errou' ? D.seErrar(j) : D.naMao(j); fim = { tipo, valor, certas: j.ganho, tempo: j.tempos.length ? j.tempos.reduce((a, b) => a + b, 0) / j.tempos.length : 0, ajudas: soma(D.AJUDAS) - soma(j.ajudas), nome: j.nome, perg: j.perg && P, marcada: tipo === 'errou' ? P.a[j.perg.ordem[sel]] : null };
    if (corpo.dataset.fase !== 'inicio') vem(despedida(fim)); const linha = { nome: j.nome, valor, certas: j.ganho, quando: Date.now(), id: j.id }; M.placar = D.memoria.melhores(M.placar, [linha]); fim.linha = linha; j.fim = true; risca(j); salva(true);
  }
  async function vitoria(v, noAr) {
    if (noAr) { diz('certaFinal'); await pausa(falada() ? 620 : 200); if (v !== vez) return; } S.vitoria(); // a palavra sai sozinha, no silêncio, e a festa explode logo atrás
    treme([60, 40, 60, 40, 200]); est.pisque('#fff', 1); est.suspense(false); est.plano('medio', true); est.cara('surpresa'); await pausa(1500); if (v !== vez) return; // primeiro a tecla acende, depois o estúdio inteiro
    fase('festa'); luz(2, true); est.vitoria(); slam('Você ganhou', '1 milhão', 5600); await pausa(900); if (v !== vez) return; const [doze, errei] = doMilhao(); mostra(doze); await pausa(3900); if (v !== vez) return; est.plano('perto', false, 1); est.cara('sorri'); await mostra(errei); await pausa(900); if (v === vez) final();
  }
  const ASSINATURA = '<svg viewBox="0 0 150 50" aria-hidden="true"><path d="M8 40C16 22 24 6 31 6c6 0 2 22 4 33M13 28c10-3 20-4 29-3M46 26c-1 8 0 12 4 12s7-6 8-12c-1 8 0 12 4 11 4 0 5-7 7-10 1 3 0 7-1 11 2-7 5-11 9-10-4 7 1 10 6 8 4-2 7-7 3-9-5-1-8 8-3 11 5 2 10-3 13-8 2-4 8-3 8 0-3-2-10 0-9 6 1 5 8 2 10-5-1 6 0 10 5 9 8-2 14-9 22-22M30 47c30-5 66-6 104-3"/></svg>';
  const XICARA = '<svg viewBox="0 0 72 72" aria-hidden="true"><path d="M12 30h38v14a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14z" fill="#fff"/><path d="M50 34h5a7 7 0 0 1 0 14h-6M8 64h46M24 23c-4-5 4-7 0-13M36 23c-4-5 4-7 0-13"/></svg>';
  function final() {
    vez++; const f = fim, p = f.perg; aceita = curiosa = false; rel.anda = false; S.semCoracao(); est.toma(); luz(f.tipo === 'venceu' || f.valor ? 2 : D.luzDe(Math.min(11, j.n))); fase('final'); est.celulares = 0; est.suspense(false); est.plano('medio', true); est.mestreA = f.valor ? 1 : .55; est.anel = { modo: f.tipo === 'venceu' ? 'arco' : 'cheio', frac: 1 }; est.feixe.modo = f.tipo === 'venceu' ? 'festa' : 'passeia'; est.cara(f.valor ? 'sorri' : 'seria'); if (f.tipo === 'venceu') est.chuva = 20; mede(true);
    $('fim-titulo').textContent = f.tipo === 'venceu' ? 'Um milhão de reais' : f.valor ? (f.tipo === 'parou' ? `Você leva ${D.reais(f.valor)}` : `Você sai com ${D.reais(f.valor)}`) : 'Desta vez, nada';
    const c = $('cheque'), hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); c.className = f.valor ? '' : 'vale';
    c.innerHTML = f.valor ? `<div class="c-topo"><span>Banco da Dúvida</span><span class="c-valor">${D.cheio(f.valor)}</span></div><p class="c-linha">Pague a quantia de <b>${D.EXTENSO[D.PREMIOS.indexOf(f.valor)]}</b></p><p class="c-linha">para <b>${esc(f.nome)}</b></p><div class="c-pe"><span>${hoje}</span><span class="c-ass">${ASSINATURA}Áurea Valente</span></div><i class="carimbo" style="font-style:normal">Duvidei</i>` : `${XICARA}<p><b>Vale um cafezinho</b>na saída do estúdio, por conta da produção.</p>`;
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    $('fim-certa').innerHTML = p ? `<q>${esc(p.q)}</q><p class="resp">${icone('certo')}${esc(p.a[0])}</p>${f.marcada ? `<p>Você travou: ${esc(f.marcada)}</p>` : ''}<p>${esc(p.f)}</p>` : '';
    $('numeros').innerHTML = [['certas', `${f.certas} de 12`], ['por resposta', f.tempo ? `${Math.round(f.tempo)} s` : '–'], ['ajudas usadas', `${f.ajudas} de ${soma(D.AJUDAS)}`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('placar').innerHTML = M.placar.length > 1 ? M.placar.map(l => `<li class="${l.quando === f.linha.quando ? 'agora' : ''}"><span>${esc(l.nome)}</span><b>${D.reais(l.valor)}</b></li>`).join('') : ''; $('fim').scrollTop = 0; mede(true); $('fim-titulo').focus({ preventScroll: true });
    S.trilha('tema'); if (f.valor) { setTimeout(() => S.caneta(), 760); setTimeout(() => corpo.dataset.fase === 'final' && S.carimbo(), 2200); } diz(despedida(f)); j = null;
  }
  $('b-denovo').addEventListener('click', () => { S.toque(); D.memoria.confere(); if (M.jogo && !crua(M.jogo)) return inicio(); /* enquanto o cheque estava na tela, uma partida andou em outro aparelho */ entra(M.nome || 'Participante'); });
  $('b-inicio').addEventListener('click', () => { S.toque(); inicio(); });

  // ---- capa ----
  function inicio() {
    vez++; aceita = curiosa = false; rel.anda = false; dedo = quer = null; S.semCoracao(); S.solta(); S.para(.2); cala(); $('intervalo').hidden = true; j = M.jogo; fase('inicio'); luz(2); est.calma(); est.nivel = 0; est.chuva = 0; est.plano('poster'); est.cara('duvida'); mede(true); P = null;
    const volta = !!j; $('entrada').classList.toggle('volta', volta); $('b-novo').hidden = !volta || j.travada != null; $('b-novo').textContent = 'Começar outro programa'; largar = 0; if (!escreveu) $('nome').value = M.nome; porta(); chega();
  }
  // Na capa, já busca a primeira fala do programa. O nome dela na boca da Áurea vem quando a pessoa entra.
  const chega = () => { if (!j) vem(...(estreia ? ['abertura', 'abertura2'] : ['volta']), 'valendo1'); };
  $('logo').addEventListener('animationend', () => { $('logo').style.animation = 'none'; }); // a espera pela fonte vale uma vez só: a capa volta a cada fim de programa
  let falhou = false; function porta() { // o botão grande da capa e a linha de baixo
    const b = $('b-entrar'), r = M.placar[0]; b.disabled = !banco.length && !falhou; b.textContent = banco.length ? (j ? `Continuar, valendo ${D.reais(D.valendo(j))}` : 'Entrar ao vivo') : falhou ? 'Tentar de novo' : 'Abrindo o estúdio…';
    $('recorde').textContent = falhou ? 'As perguntas não chegaram. Confira a internet e toque em tentar de novo.' : j && j.ganho ? `Programa de ${j.nome}: ${D.reais(D.naMao(j))} na mão` : r && r.valor ? `Recorde: ${D.reais(r.valor)}, ${r.nome}` : 'Dinheiro de mentira. Nervoso de verdade.';
  }
  let escreveu = false; $('nome').addEventListener('input', () => { escreveu = true; }); // a capa pode se redesenhar enquanto a pessoa digita
  $('entrada').addEventListener('submit', e => { e.preventDefault(); if (!banco.length) { if (falhou) carrega(); return; } S.liga(); $('nome').blur(); scrollTo(0, 0); D.memoria.confere(); if (M.jogo) return retoma(); entra(($('nome').value.trim().replace(/\s+/g, ' ') || 'Participante').slice(0, 14)); });
  let largar = 0; $('b-novo').addEventListener('click', () => { // com dinheiro na mão, pede dois toques e leva o que ganhou, como quem para
    S.toque(); const tem = j ? D.naMao(j) : 0, t = performance.now(); if (tem && !largar) { largar = t; $('b-novo').textContent = `Encerrar com ${D.reais(tem)}? Toque de novo`; return; } if (tem && t - largar < 450) return;
    if (tem) encerra('parou'); else if (j) risca(j); M.jogo = j = null; salva(); inicio(); assenta(900); $('nome').focus();
  });
  function retoma() { j = M.jogo; acordado(); est.fol = { s: 0, n: 0, antes: 0 }; if (j.travada != null && j.perg) { const i = j.travada; rel.total = D.TEMPO[j.n]; rel.resta = j.resta || rel.total; rel.gasto = rel.total - rel.resta; luz(D.luzDe(j.n), true); est.calma(); est.nivel = j.n - 1; monta(); fase('pergunta'); topo(); $('pergunta').style.opacity = 1; teclas.forEach((b, k) => { b.classList.remove('apagada'); if (cortada(k)) b.classList.add('cortada'); }); trava(i, true); } else if (j.tela === 'resultado') { luz(D.luzDe(j.ganho), true); est.calma(); est.nivel = j.ganho; resultado(); } else pergunta('retoma'); }

  // ---- janelas ----
  function abre(id) { const d = $(id); assenta(); S.semCoracao(); if (corpo.dataset.fase === 'pergunta' && !curiosa) corpo.classList.add('coberta'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); }); d.addEventListener('close', () => { assenta(); if (aberta()) return; corpo.classList.remove('coberta'); if (rel.anda) aperto(); }); for (const b of d.querySelectorAll('.fecha')) b.addEventListener('click', () => { S.toque(); d.close(); }); }
  function opcoes() { S.toque(); larga(); desarma(); $('o-som').checked = M.som; $('o-voz').checked = M.fala; $('o-relogio').checked = M.relogio; $('o-segurar').checked = M.segurar; $('b-sair').hidden = corpo.dataset.fase === 'inicio'; $('b-sair').textContent = j && !j.fim ? 'Sair e continuar depois' : 'Voltar ao início'; $('b-volta').textContent = corpo.dataset.fase === 'inicio' ? 'Pronto' : 'Voltar ao jogo'; abre('d-opcoes'); }
  $('b-pausa').addEventListener('click', () => { if (aceita || escolhe || corpo.dataset.fase === 'resultado') opcoes(); else noTopo(opcoes); }); $('b-opcoes').addEventListener('click', opcoes); $('b-como').addEventListener('click', () => { S.toque(); abre('d-como'); }); $('b-regras').addEventListener('click', () => { S.toque(); $('d-opcoes').close(); abre('d-como'); }); $('b-volta').addEventListener('click', () => { S.toque(); $('d-opcoes').close(); });
  $('b-sair').addEventListener('click', () => { $('d-opcoes').close(); if (j && !fimJa()) { salva(); } inicio(); });
  const fimJa = () => curiosa || corpo.dataset.fase === 'final';
  $('b-premio').addEventListener('click', escada); function escada() {
    if (!(aceita && !curiosa) && !escolhe && corpo.dataset.fase !== 'resultado') return noTopo(escada); S.toque(); larga(); desarma();
    $('escada').innerHTML = D.PREMIOS.slice(1).map((v, i) => { const n = i + 1, foi = n <= j.ganho, vez = n === j.n; return `<li class="${foi ? 'foi' : vez ? 'vez' : ''}"${vez ? ' aria-current="step"' : ''}><b>${D.reais(v)}</b><span>${n === j.garantido ? 'garantido' : n === j.ganho ? 'na sua mão' : vez ? 'valendo agora' : ''}</span></li>`; }).reverse().join('');
    $('risco').textContent = `Se errar, você sai ${j.garantido ? 'com ' + D.reais(D.seErrar(j)) : 'sem nada'}.${j.ganho ? ` Se parar, leva ${D.reais(D.naMao(j))}.` : ''}`; abre('d-escada');
  }
  $('o-som').addEventListener('change', e => { M.som = e.target.checked; S.liga(); S.cala(!M.som); S.toque(); anota(); });
  const pintaVoz = () => { $('l-voz').hidden = !V.tem; $('o-voz').checked = M.fala; };
  $('o-voz').addEventListener('change', e => { M.fala = V.ligada = e.target.checked; S.liga(); if (M.fala) diz('ligou'); else V.para(); anota(); });
  $('o-relogio').addEventListener('change', e => { M.relogio = e.target.checked; S.toque(); corpo.classList.remove('pressa'); est.anel.alerta = false; S.semCoracao(); pinta(); anota(); });
  $('o-segurar').addEventListener('change', e => { M.segurar = e.target.checked; S.toque(); if (teclas.length && j && P) teclas.forEach((_, k) => rotula(k)); anota(); });

  // ---- aparelho ----
  let trancaTela = null; async function acordado() { try { if (navigator.wakeLock && !trancaTela) { trancaTela = await navigator.wakeLock.request('screen'); trancaTela.addEventListener('release', () => { trancaTela = null; }); } } catch {} }
  S.aoBater = () => est.bate(dedo ? .5 + dedo.p : corpo.dataset.fase === 'suspense' ? .9 : .4);
  document.addEventListener('pointerdown', e => { S.liga(); if (!aceita && !toque.valia && performance.now() - chegada > 250 && !e.target.closest('input,dialog,a,label,#capa,#placa,#fim,#topo') && !(escolhe && e.target.closest('#cartas'))) pular(); }, { passive: true });
  for (const t of ['touchend', 'click']) document.addEventListener(t, () => S.liga(), { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cedinho = null; larga(); fugiu = rel.anda && !aberta() && !curiosa; V.para(); S.dorme(true); if (j && !fimJa() && rel.anda) salva(true); else D.memoria.agora(); } else { D.memoria.confere(); S.dorme(false); est.fala(0); est.figK = null; if (j && !fimJa() && corpo.dataset.fase !== 'inicio') acordado(); if (fugiu && aceita) { est.cara('encara'); diz('fugiu'); } fugiu = false; } });
  addEventListener('pagehide', () => { if (j && !fimJa() && rel.anda) salva(true); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input')) return; if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; } if (e.ctrlKey || e.metaKey || e.altKey || aberta()) return; const k = e.key.toUpperCase(), i = 'ABCD'.indexOf(k) >= 0 && k.length === 1 ? 'ABCD'.indexOf(k) : '1234'.indexOf(k);
    if (k.length === 1 && i >= 0 && escolhe) escolhe(i); else if (k.length === 1 && i >= 0 && aceita && !cortada(i)) { desarma(); if (curiosa) chuta(i); else if (sel !== i) { considera(i); teclas[i].focus(); } } else if (e.key === 'Escape' && (aceita || escolhe || corpo.dataset.fase === 'resultado')) { e.preventDefault(); opcoes(); } else if (!aceita && (e.key === ' ' || e.key === 'Enter') && !e.target.closest('button')) pular();
  });
  new ResizeObserver(() => { mede(false); est.ajusta(); }).observe($('janela')); addEventListener('resize', () => { ledV = -1; mede(false); if (corpo.dataset.fase === 'pergunta') pinta(); });

  // ---- começa ----
  const boa = g => { if (!g || g.fim || !g.ajudas || !(g.n >= 1 && g.n <= D.ULTIMA) || g.ganho !== g.n - 1) return null; if (porId.size && g.perg && !porId.has(g.perg.id)) { g.perg = null; delete g.travada; g.tela = 'pergunta'; } return g; };
  // A cópia da conta chegou: na abertura, ou porque outra aba ou aparelho gravou. Ninguém apaga ninguém:
  // placar, perguntas vistas e partidas encerradas se somam, e da mesma partida vale a que andou mais. A encerrada só volta se outro aparelho tinha passado do ponto em que ela acabou aqui.
  const crua = g => !g.ganho && g.travada == null, viva = () => !!j && !j.fim && corpo.dataset.fase !== 'inicio'; // crua: ainda não tem nada a perder
  function junta(c, velha, primeira) {
    if (!c) { if (primeira && (M.placar.length || M.jogo)) anota(); return; }
    const capa = corpo.dataset.fase === 'inicio', emJogo = viva(), retrato = () => JSON.stringify([M.nome, M.jogo, M.placar]), era = retrato();
    const base = velha || c.quando > aoAbrir.quando && D.memoria.traco(aoAbrir); if (base) for (const k of ['nome', 'som', 'fala', 'relogio', 'segurar']) if (k in c && JSON.stringify(M[k]) === base[k]) M[k] = c[k]; // o que a pessoa mudou aqui continua valendo
    M.fins = D.memoria.encerradas(c.fins, M.fins); M.placar = D.memoria.melhores(c.placar, M.placar); vistos = new Set([...c.vistos, ...vistos]); M.vistos = [...vistos]; M.quando = Math.max(M.quando, c.quando);
    const segue = g => g && !M.fins.some(x => x[0] === g.id && x[2] >= g.ganho) ? g : null, eu = segue(emJogo ? j : M.jogo), ela = segue(boa(c.jogo)); let fica = eu || ela;
    if (eu && ela && eu.id === ela.id) { const d = ela.ganho - eu.ganho || (ela.em || 0) - (eu.em || 0); fica = d > 0 || !d && !emJogo ? ela : eu; }
    else if (eu && ela) { // duas partidas, e só cabe uma: o que a outra tinha na mão vai para o placar, e ela se encerra. Quem está jogando só perde o lugar se mal começou
      fica = crua(eu) !== crua(ela) ? (crua(eu) ? ela : eu) : emJogo || (eu.em || 0) > (ela.em || 0) ? eu : ela;
      const sai = fica === eu ? ela : eu, em = sai.em || c.quando; if (sai.ganho) { M.placar = D.memoria.melhores(M.placar, [{ nome: sai.nome, valor: D.naMao(sai), certas: sai.ganho, quando: em, id: sai.id }]); if (primeira || !emJogo) risca(sai, em); } // com as duas telas jogando, cada uma segue até o fim
    }
    M.jogo = fica; if (emJogo && ela && ela.id !== fica.id && !primeira) D.memoria.espelha(M); else D.memoria.guarda(M, primeira); // com outra partida sendo jogada ao mesmo tempo, não responde na hora: as duas telas ficariam se empurrando
    V.ligada = M.fala; pintaVoz(); S.cala(!M.som);
    if (emJogo && fica !== j) { for (const d of document.querySelectorAll('dialog[open]')) d.close(); inicio(); } // a partida desta tela acabou ou andou mais em outra: volta para a capa
    else if (capa) { estreia = !M.placar.length; j = M.jogo; if (retrato() !== era) inicio(); }
  }
  async function carrega() {
    falhou = false; porta(); if (!V.tem) V.busca(); try {
      const r = await fetch('perguntas.json'), b = await r.json(); if (!Array.isArray(b) || !b.length) throw 0;
      if (!M.quando || M.jogo) await Promise.race([D.memoria.resposta, new Promise(ok => setTimeout(ok, 2500))]); // sem memória aqui, ou com uma partida que pode ter andado em outro aparelho: espera um instante pela conta
      banco = b; for (const p of banco) { p.q = D.cola(p.q); p.a = p.a.map(D.cola); p.d = D.cola(p.d); p.f = D.cola(p.f); } porId = new Map(banco.map(p => [p.id, p])); vistos = new Set([...vistos].filter(id => porId.has(id))); M.jogo = boa(M.jogo); if (corpo.dataset.fase === 'inicio') inicio();
    } catch { falhou = !banco.length; porta(); }
  }
  function comeca(d) {
    if (d && d.M) { Object.assign(M, d.M); vistos = new Set(M.vistos); aoAbrir = { ...M }; } V.ligada = M.fala; V.aoDescobrir = () => { pintaVoz(); if (corpo.dataset.fase === 'inicio') chega(); }; addEventListener('online', () => { if (!V.tem) V.busca(); }); V.aoCalar = () => est.fala(0); est.ouve = () => V.falando() ? S.volume() : null; pintaVoz(); S.cala(!M.som); est.luz(2, true); est.plano('poster', true); est.cara('duvida'); inicio(); carrega(); D.memoria.quandoChegar(junta); if (document.fonts) { document.fonts.load('900 50px Archivo').then(l => { if (l.length) document.documentElement.classList.remove('semletra'); }).catch(() => {}); document.fonts.ready.then(() => mede(false)); }
  }
  const hot = window.claude && window.claude.hot; try { if (hot && hot.snapshot) hot.snapshot(() => ({ M: { ...M, vistos: [...vistos], jogo: j && !j.fim ? j : M.jogo } })); } catch {}
  if (hot && hot.ready) hot.ready(comeca); else comeca(hot && hot.data);
  D.jogo = { get calma() { return Math.max(0, livre - performance.now(), guardou + 700 - performance.now()); }, get j() { return j; }, get P() { return P; }, get aceita() { return aceita; }, get escolhe() { return escolhe; }, rel, M, est };
}
