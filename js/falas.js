// O que a Áurea diz. Nenhuma fala depende de a resposta estar certa ou errada antes da revelação:
// ela provoca do mesmo jeito nos dois casos, então não adianta tentar ler a cara dela.
{
  const F = {
    abertura: ['Boa noite a quem está em casa. Eu sou Áurea Valente, e este é o Duvido.', 'Boa noite. Estamos ao vivo, sem corte e sem rede. Este é o Duvido.'],
    abertura2: ['{nome}, são doze perguntas entre você e um milhão de reais. Eu duvido.', '{nome}, sente-se. São doze respostas certas até um milhão. Eu duvido.', 'Doze perguntas, {nome}. Um milhão de reais. E eu aqui, duvidando de você.'],
    volta: ['De novo aqui, {nome}? Coragem você tem. Vamos ver o resto.', '{nome} voltou. Eu também não esqueci.', 'A cadeira ainda está quente, {nome}. Sente-se.', 'Você de novo, {nome}? Eu tinha acabado de limpar a cadeira.', 'Voltou, {nome}. Trouxe as respostas?', 'Eu apostei que você voltava, {nome}. Ganhei um café.'],
    valendo1: ['Vale mil reais. Se errar essa, eu finjo que a gente não se viu.', 'Mil reais. Começa leve. Aproveite, porque não dura.', 'Mil reais. Se essa for difícil, a noite vai ser longa.', 'Vale mil. Quem está no sofá vai gritar a resposta.', 'Mil reais para começar. Errar aqui vira história de família.'],
    valendo2: ['Dois mil. Ainda é aquecimento, mas o relógio já é de verdade.', 'Dois mil reais. Não relaxe. É aqui que muita gente relaxa.', 'Dois mil. A plateia ainda está se ajeitando na cadeira.', 'Dois mil reais. Hoje eu estou de bom humor. Por enquanto.'],
    valendo3: ['Cinco mil reais. Daqui em diante, o cheque começa a pesar.', 'Cinco mil. A última fácil da noite. Pelo menos eu acho fácil.', 'Cinco mil. Acertando essa, já dá para garantir.', 'Cinco mil reais. Já paga uma bela viagem. Só de ida.'],
    valendo4: ['Dez mil reais. A luz mudou. Reparou?', 'Dez mil. Acabou o aquecimento, {nome}.', 'Dez mil. A partir daqui, a plateia larga o celular.', 'Dez mil reais. Agora vale ler duas vezes, {nome}.'],
    valendo5: ['Vinte mil reais. Tem gente que trabalha um ano inteiro por isso.', 'Vinte mil. Agora a sua família parou de comer pipoca.', 'Vinte mil. Quem só veio passear costuma descer aqui.'],
    valendo6: ['Cinquenta mil reais. Metade da plateia já teria ido embora com o dinheiro.', 'Cinquenta mil. É um carro. Você apostaria um carro no seu palpite?', 'Cinquenta mil reais. Já vi amizade acabar por menos.'],
    valendo7: ['Cem mil reais. A boca secou? É normal. Piora.', 'Cem mil. Seis dígitos, {nome}. Mãos na mesa.'],
    valendo8: ['Cento e cinquenta mil. Daqui, a queda é feia.', 'Cento e cinquenta mil reais. O estúdio ficou quente ou é impressão sua?'],
    valendo9: ['Duzentos mil reais. Já vi gente muito segura tremer nessa cadeira.', 'Duzentos mil. A esta altura, a resposta que parece certa costuma ser armadilha.'],
    valendo10: ['Trezentos mil, {nome}. Vão aparecer parentes que você nem conhece.', 'Trezentos mil reais. Quem gosta de você está com a mão na boca agora.'],
    valendo11: ['Quinhentos mil reais. Meio milhão. Ninguém aqui está respirando.', 'Meio milhão. Se quiser rezar, a hora é esta.'],
    valendo12: ['Um milhão de reais. Apaga tudo. Só você e eu.', 'É a última, {nome}. Um milhão. Apaguem as luzes.'],
    escolheu: ['{letra}? Olhe para mim e repita.', 'Letra {letra}. Interessante.', 'Hum. Se é essa mesmo, o que falta para travar?', 'Letra {letra}. Você sabe ou está chutando?', 'Eu não faria essa cara de certeza.', '{letra}. Diga isso com mais convicção.', 'Vale {premio}. E você vai de {letra}.', 'Anotei a {letra}. A lápis.', 'Essa é a sua primeira ideia ou a melhor?', 'Metade do Brasil está balançando a cabeça agora.', 'Quem está do seu lado concorda? Eu perguntaria.', 'Você olhou para a {letra}, e ela olhou de volta.', 'Vai de {letra}? Respire antes.', 'E se eu disser que não é a {letra}?', '{letra}. Eu ouvi alguém suspirar na plateia.', 'Gostei da coragem. Da letra, eu não falo nada.'],
    rapido: ['Foi rápido. Rápido demais?', 'Nem terminou de ler e já escolheu?', 'Que pressa. O dinheiro não vai fugir. Ou vai.'],
    mudou: ['Mudou de ideia. A primeira era a boa ou a ruim?', 'Agora é a {letra}. Daqui a pouco é qual?', 'Dança das letras, {nome}? Decida.', 'Trocou. A dúvida custa caro aqui.'],
    soltou: ['Soltou. Achei que tivesse certeza.', 'Tremeu o dedo?', 'Quase. O que passou pela sua cabeça?', 'O dedo foi mais honesto que você.', 'Recuou. Eu anoto essas coisas.'],
    metade: ['Metade do tempo já foi. A outra metade é mais curta.', 'Silêncio não paga conta, {nome}.', 'Eu tenho a noite toda. O relógio, não.', 'Você já leu três vezes. A pergunta não vai mudar.', 'Você perde {perde} se errar. Só para lembrar.', 'O país inteiro já escolheu a letra dele. Falta a sua.'],
    pressa: ['Dez segundos. Ou trava, ou o relógio decide.', 'O tempo está acabando e a sua mão está parada.', 'Dez segundos, {nome}. Agora.'],
    travou: ['Travou. Não tem mais volta.', 'Resposta travada. Agora é comigo.', 'Pronto. Agora nem eu posso mudar.', 'Letra {letra} trancada. A chave ficou comigo.', 'Pode tirar o dedo. O que tinha que ser já foi.', 'Assinou embaixo. Vamos ver o que você assinou.', 'Escute. É o som de ninguém respirando.', 'Feito. Daqui para a frente, só eu sei.'],
    encara: ['Olhe para mim. Não para a letra.', 'Eu já sei. Só estou decidindo como contar.', 'Quer saber? Metade da plateia está de olhos fechados.', 'Se essa estiver errada, {perde} vão embora agora.', 'Eu consigo ouvir o seu coração daqui.', 'Você ainda acha que é a {letra}?', 'Não peça para eu ir mais rápido.', 'Repare que eu não estou sorrindo. Nem deixando de sorrir.', 'Quer mudar? Tarde demais. Eu só queria ver a sua cara.', 'Alguém na sua casa marcaria outra. Eu ouvi daqui.'],
    acertou: ['Está certa.', 'E não é que você sabia?', 'Certa. Pode voltar a respirar.', 'Acertou. Eu duvidei.', 'É essa. Da próxima vez, disfarce melhor o susto.', 'Certíssima. Não se acostume.', 'Certa. Eu já ia pedir o seu táxi.', 'É essa mesma. Anotei à caneta.', 'Está certa. Sorte também conta, {nome}.', 'Certa. Perdi um café para a produção.', 'Acertou. Sua professora mandou um beijo.', 'É ela. E eu com o lencinho na mão.'],
    acertouAlto: ['Está certa! {premio}!', 'É ela! Inacreditável.', 'Certa! Eu duvidei, e duvidei com força.', 'Está certíssima, {nome}! Olhe essa plateia!', 'Certa! E eu já estava com a cara de pena pronta.', 'É essa! {premio}, e eu sem ter o que dizer.'],
    oferta: ['O cheque de {ganho} está assinado. É só estender a mão.', 'Pense no que {ganho} fazem na sua segunda-feira.', 'Ganhar é fácil. Difícil é saber a hora de parar.', 'Tem gente em casa gritando para você parar. E tem gente gritando para seguir.', 'Você pode sair daqui com {ganho}. Ou com {garantido}.', 'Mais uma pergunta, {nome}? Ou a gente aperta as mãos?', 'Já vi muita gente se arrepender. Dos dois lados.', 'A próxima é pior. Eu já li.', 'Se errar a próxima, {perde} voltam para mim. Eu gosto deles.', 'Eu pararia. Mas quem está na cadeira é você.'],
    ofertaLeve: ['Não comemore. Eu ainda não comecei.', 'Isso foi só para esquentar.', 'Calma, {nome}. Ainda nem começou.', 'Guarde esse sorriso. Ele vai fazer falta.', 'Até aqui, a minha avó também iria.', 'Você está indo bem. Isso me preocupa.', 'Bonito. Agora tente com o coração acelerado.', 'Está fácil? Ótimo. Lembre-se desta sensação.'],
    podeGarantir: ['Já dá para garantir. Uma vez só na noite. É agora?', 'O cofre abriu. Só guarda uma vez. Agora ou mais para a frente?', 'Daqui em diante, dá para garantir. Uma vez só. Escolha bem a hora.', 'Garantir é uma vez só. Quem usa cedo guarda pouco. Quem espera, treme.'],
    garantiu: ['Garantido. Esses {ganho} ninguém tira de você. Nem eu.', 'Guardou {ganho}. Prudência ou medo? Não precisa responder.', 'Cheque no cofre. Agora você só tem a perder o sono.'],
    quase: ['Parar agora? São {ganho} na mão. E uma dúvida para a vida toda.', 'Estou com o cheque aqui. {ganho}. Posso entregar?', 'Pense bem, {nome}. Lá fora não tem segunda chance.'],
    ficou: ['Ficou. Eu guardo o cheque, então.', 'Recusou {ganho}. O Brasil inteiro viu.'],
    parou: ['Parou com {ganho}. Cabeça fria também vale dinheiro.', '{nome} leva {ganho} para casa. Aplausos.'],
    curiosa: ['Agora sem valer nada: qual você marcaria?', 'O dinheiro já é seu. Agora me conte: qual seria?', 'Só entre nós: qual você ia travar?'],
    seria: ['Era essa. Você acabou de recusar {premio}.', 'Certa. Doeu? Em mim doeu.'],
    naoSeria: ['Não era essa. Parar foi a sua melhor resposta da noite.', 'Errada. Você acabou de se salvar.'],
    errou: ['Não é essa, {nome}.', 'Não. Era a {certa}.', 'Que dor. A certa era a {certa}.', 'Não foi desta vez, {nome}.'],
    errouAlto: ['Não… Era a {certa}. {perde}, num segundo.', 'Errada. Essa doeu até em mim, {nome}.', 'Não é essa. Faltou tão pouco.'],
    tempo: ['Acabou o tempo. O relógio parou por você: leve {ganho}.', 'Tempo. Quem não decide também decide, {nome}.'],
    cartas: ['Quatro cartas na mesa. O rei não ajuda ninguém. Escolha uma.', 'Rei, ás, dois e três. Fui eu que embaralhei. Escolha.', 'Uma dessas quatro cartas joga no meu time. Qual você vira?'],
    // o que ela diz de cada carta virada
    rei: ['Rei. Não sai nenhuma. Ele trabalha para mim.', 'O rei. Continuam quatro letras, e uma ajuda a menos.', 'Rei. Que pena. Eu vou guardar essa carta com carinho.'],
    as: ['Ás. Sai uma. Já é alguma coisa.', 'Um ás. Uma errada a menos. Não se anime.'],
    dois: ['Dois. Saem duas. Agora é cara ou coroa. Ou não.', 'Dois. Ficam duas letras, e uma delas está mentindo.'],
    tres: ['Três. Saem as três. Assim, até eu.', 'O três! Sobrou uma letra só. Duvido você errar essa.'],
    plateia: ['Plateia, é com vocês. Ajudem. Ou atrapalhem.', 'Duzentas pessoas votando. Vamos ver o que elas valem.'],
    plateiaDepois: ['A plateia também erra. Só estou avisando.', 'Confiar em desconhecidos com {premio} em jogo. Que ousadia.', 'A plateia falou. Quem assina embaixo é você.'],
    ponto: ['Tem alguém falando no seu ouvido. Eu finjo que não vi.', 'Pode ouvir a produção. Mas eles também gostam de drama.'],
    pula: ['Essa ficha vai para o lixo. Cuidado com o que pede.', 'Pulou. A próxima pode ser pior.', 'Fugiu dessa. Vamos ver a outra.', 'Pulou? Eu gostava tanto dessa pergunta.', 'Pular também é uma resposta. Só não paga nada.'],
    ultimoPulo: ['Esse foi o último pulo. Daqui em diante, é só encarar.', 'Acabaram os pulos. Agora não tem mais para onde fugir.'],
    intervalo: ['A resposta certa… vem depois do intervalo.', 'Vou contar. Mas antes, os nossos patrocinadores.'],
    voltamos: ['Voltamos. Onde a gente estava? Ah, sim. {premio}.', 'Voltamos. Ninguém aqui piscou. Vale {premio}.'],
    fugiu: ['Saiu da tela, {nome}? Eu vi.', 'Foi pesquisar? Aqui a gente chama isso de medo.', 'Voltou. Achou a resposta lá fora?'],
    venceu: ['Doze de doze. Um milhão de reais.', 'Eu duvidei, {nome}. Errei.'],
    // a última frase da noite, uma para cada final. Curtas: a legenda fica logo abaixo do rosto dela.
    fimVenceu: ['Leve, {nome}. E não me faça duvidar de novo.', 'Um milhão. Da próxima vez, eu duvido mais baixo.'],
    fimParou: ['Boa noite, {nome}. Volte com mais coragem.', 'Vá logo, antes que eu me arrependa.'],
    fimZerou: ['O relógio decidiu. Ainda assim, {ganho} são seus.', 'Quem não trava não erra. Leve {ganho}.'],
    fimSalvou: ['O cofre salvou {garantido}. O resto ficou comigo.', 'Garantir foi a sua melhor resposta, {nome}.'],
    fimPerdeu: ['Você tinha {ganho} na mão. Tinha.', 'A cadeira fica aqui. Eu também.', 'Volte quando quiser, {nome}. Eu duvido.'],
    fimCedo: ['Tão rápido que nem decorei o seu nome, {nome}.', 'Nada na mão. Tente de novo. Eu duvido.'],
  };
  // Fica de fora a fala que ameaça tirar zero, que oferece dois valores iguais ou que cita algo que a pessoa desligou.
  const serve = (t, d) => !(t.includes('{perde}') && d.perde === DV.reais(0)) && !(t.includes('{garantido}') && d.garantido === d.ganho) && !(t.includes('{ganho}') && d.ganho === 'nada')
    && !(d.relogio === false && /relógio/.test(t)) && !(d.segurar === false && /dedo/.test(t)) && !(d.resta < 9 && /Dez segundos/.test(t));
  // Cada tipo é um baralho: uma fala só volta depois que todas as outras saíram. O aparelho guarda o baralho, para a visita seguinte não começar repetindo.
  const CHAVE = 'duvido.falas'; let baralho = {}, ultima = {};
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && g.baralho && g.ultima) ({ baralho, ultima } = g); } catch {}
  function fala(tipo, d = {}) {
    let L = F[tipo].filter(t => serve(t, d)); if (!L.length) L = F[tipo]; let b = [].concat(baralho[tipo] || []).filter(t => L.includes(t));
    if (!b.length) { b = DV.embaralha(L); if (b.length > 1 && b[0] === ultima[tipo]) b.push(b.shift()); }
    const t = ultima[tipo] = b.shift(); baralho[tipo] = b; try { localStorage.setItem(CHAVE, JSON.stringify({ baralho, ultima })); } catch {}
    return t.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
  }
  Object.assign(DV, { fala, FALAS: F });
}
