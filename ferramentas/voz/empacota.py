"""Junta as gravações prontas em arquivos pequenos e escreve o índice que o jogo lê.
  python empacota.py roteiro.json pasta_dos_mp3 tempos.json vozes/
roteiro.json: a saída de roteiro.mjs. pasta_dos_mp3: <chave>.mp3 para cada fala e nome-<n>.mp3 para cada linha de nomes.txt.
tempos.json: {id: {"dura": segundos, "palavras": [[palavra, segundo em que começa], ...]}}, medido no MP3 pronto. Com "quando" no lugar de "palavras", os tempos da legenda já vêm prontos."""
import hashlib, json, os, re, sys, unicodedata

TETO = 320_000  # bytes por arquivo: se o servidor não souber mandar só um trecho, o aparelho baixa um arquivo pequeno inteiro
UM = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split()
DEZ = '_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split()
CEM = '_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split()

palavras = lambda t: re.findall(r'[^\W_]+|[$%ºª°]', unicodedata.normalize('NFC', t).lower())
liso = lambda t: ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if not unicodedata.combining(c))


def extenso(n):
    if n >= 1_000_000: r = extenso(n // 1_000_000) + (' milhões' if n >= 2_000_000 else ' milhão'); return r + (' ' + extenso(n % 1_000_000) if n % 1_000_000 else '')
    if n >= 1000: r = ('' if n < 2000 else extenso(n // 1000) + ' ') + 'mil'; return r + (' ' + extenso(n % 1000) if n % 1000 else '')
    if n == 100: return 'cem'
    p = [CEM[n // 100]] if n >= 100 else []; d = n % 100
    if d >= 20: p.append(DEZ[d // 10]); d %= 10
    if d or n == 0: p.append(UM[d])
    return ' e '.join(p)


def ditas(t):
    """as palavras de um trecho do jeito que se diz, sem acento: 'R$ 10 mil' vira dez, mil, reais"""
    t = re.sub(r'R\$\s*(\d[\d.]*)(\s*(milhão|milhões)|\s*mil\b)?', lambda m: m[1] + (m[2] or '') + (' de reais' if m[3] else ' reais'), t); t = re.sub(r'(?<=\d)\.(?=\d{3})', '', t); r = []
    for w in re.findall(r'[^\W_]+', t): r += [liso(x) for x in (extenso(int(w)).split() if w.isdigit() else [w])]
    return r


def alinha(a, b):
    """pares (i, j) de palavras iguais ou parecidas nas duas listas, na mesma ordem"""
    n, m = len(a), len(b); T = [[0.] * (m + 1) for _ in range(n + 1)]
    def nota(x, y):
        if x == y: return 1.
        k = len(os.path.commonprefix([x, y])); return .6 if k >= 3 and k >= .5 * max(len(x), len(y)) else .3 if x[:1] == y[:1] and abs(len(x) - len(y)) < 3 else -1.
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1): T[i][j] = max(T[i + 1][j], T[i][j + 1], T[i + 1][j + 1] + nota(a[i], b[j]))
    i = j = 0; r = []
    while i < n and j < m:
        s = nota(a[i], b[j])
        if s > 0 and abs(T[i][j] - T[i + 1][j + 1] - s) < 1e-9: r.append((i, j)); i += 1; j += 1
        elif T[i][j] == T[i + 1][j]: i += 1
        else: j += 1
    return r


def quando(tela, fala, ouvidas, dura):
    """o centésimo em que começa cada pedaço da legenda (as palavras separadas por espaço)"""
    pesos = lambda L: [max(1, len(x)) for x in L]; S = ditas(fala); A = [(w, t) for x, t in ouvidas for w in ditas(x)]; t = [None] * len(S)
    for i, j in alinha(S, [w for w, _ in A]): t[i] = A[j][1]
    fim = max(dura - .15, 0)
    if S and t[0] is None: t[0] = 0.
    i = 0
    while i < len(S):  # o que o reconhecedor não ouviu entra no meio do que ele ouviu, na proporção das letras
        if t[i] is None:
            j = i
            while j < len(S) and t[j] is None: j += 1
            a, b = t[i - 1], t[j] if j < len(S) else max(fim, t[i - 1]); p = pesos(S[i - 1:j]); soma = sum(p); corre = 0
            for k in range(i, j): corre += p[k - i]; t[k] = a + (b - a) * corre / soma
            i = j
        else: i += 1
    fichas = tela.split(' '); T = [(n, w) for n, x in enumerate(fichas) for w in ditas(x)]; comeco = [None] * len(fichas)
    for i, j in alinha([w for _, w in T], S):
        if comeco[T[i][0]] is None: comeco[T[i][0]] = t[j]
    if comeco[0] is None: comeco[0] = 0.
    i = 0
    while i < len(fichas):
        if comeco[i] is None:
            j = i
            while j < len(fichas) and comeco[j] is None: j += 1
            a, b = comeco[i - 1], comeco[j] if j < len(fichas) else max(fim, comeco[i - 1]); p = pesos(fichas[i - 1:j]); soma = sum(p); corre = 0
            for k in range(i, j): corre += p[k - i]; comeco[k] = a + (b - a) * corre / soma
            i = j
        else: i += 1
    comeco[0] = min(comeco[0], .05); r = []
    for x in comeco: r.append(max(round(x * 100), r[-1] if r else 0))
    return r


def monta(roteiro, pasta, tempos, destino):
    falta = [x['chave'] for x in roteiro['falas'] if not os.path.exists(f"{pasta}/{x['chave']}.mp3")] + [n for n in range(len(roteiro['nomes'])) if not os.path.exists(f'{pasta}/nome-{n}.mp3')]
    if falta: nome = {x['chave']: x['tela'] for x in roteiro['falas']}; print(f'{len(falta)} sem gravação:', ' | '.join(nome.get(k) or roteiro['nomes'][k]['grafias'][0] for k in falta[:8]) + (' | …' if len(falta) > 8 else ''), file=sys.stderr)
    ordem = sorted((x for x in roteiro['falas'] if x['chave'] not in falta), key=lambda x: (x['tipo'] == 'pergunta', x.get('nivel') or 0, x['grupo'], x['tipo'], str(x['linha'])))
    itens = [(x['chave'], 'v' if x['tipo'] != 'pergunta' else 'q', x) for x in ordem] + [(f'nome-{n}', 'n', g) for n, g in enumerate(roteiro['nomes']) if n not in falta]
    os.makedirs(destino, exist_ok=True)
    for f in os.listdir(destino):
        if re.fullmatch(r'[vqn]\d+(-\w+)?\.mp3|indice\.json', f): os.remove(os.path.join(destino, f))
    arquivos, onde, atual, lote = [], {}, None, b''
    def fecha():
        nonlocal lote
        if lote: arquivos[-1] = arquivos[-1].replace('.mp3', f'-{hashlib.sha1(lote).hexdigest()[:6]}.mp3'); open(os.path.join(destino, arquivos[-1]), 'wb').write(lote); lote = b''  # o conteúdo entra no nome: quem ainda tem o índice antigo guardado nunca ouve um pedaço de outra fala
    for ident, letra, _ in itens:
        b = open(f'{pasta}/{ident}.mp3', 'rb').read()
        if letra != atual or len(lote) + len(b) > TETO: fecha(); arquivos.append(f'{letra}{sum(a[0] == letra for a in arquivos)}.mp3'); atual = letra
        onde[ident] = [len(arquivos) - 1, len(lote), len(b)]; lote += b
    fecha(); falas, nomes, exatos, climas = {}, {}, {}, []
    for ident, letra, x in itens:
        t = tempos[ident]; ms = round(t['dura'] * 1000)
        if letra != 'n':
            if x['clima'] not in climas: climas.append(x['clima'])
            falas[ident] = onde[ident] + [ms, climas.index(x['clima'])] + ([] if letra == 'q' else t.get('quando') or quando(x['tela'], x['fala'], t.get('palavras', []), t['dura'])); continue  # a pergunta já está inteira na tela: não tem legenda para acompanhar
        for grafia in x['grafias']: exatos.setdefault(' '.join(palavras(grafia)), onde[ident] + [ms])
    for g, v in sorted(exatos.items(), key=lambda x: x[0] != liso(x[0])): nomes.setdefault(' '.join(palavras(liso(g))), v)  # Thomas antes de Thomás
    for g, v in exatos.items():  # com acento só quando muda a gravação: vô e vó
        if nomes[' '.join(palavras(liso(g)))] != v: nomes[g] = v
    json.dump(dict(climas=climas, arquivos=arquivos, falas=falas, nomes=nomes), open(os.path.join(destino, 'indice.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    peso = sum(os.path.getsize(os.path.join(destino, a)) for a in arquivos)
    print(f"{len(falas)} falas e {len(nomes)} nomes em {len(arquivos)} arquivos, {peso / 1e6:.1f} MB, {sum(v[3] for v in falas.values()) / 60000:.0f} min; índice com {os.path.getsize(os.path.join(destino, 'indice.json')) // 1024} KB")


if __name__ == '__main__': monta(json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), sys.argv[4])
