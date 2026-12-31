"""Acabamento de uma gravação: apara as pontas, acerta as pausas pelo clima da fala, iguala o volume e grava o MP3 do jogo.
  python acaba.py cru.wav "Eu já sei. Só estou decidindo como contar." suspense saida.mp3
De propósito, não mexe no tom nem no tempo da voz: nas medições, esticar e equalizar deixavam a voz menos natural do que a tomada crua.
Precisa de numpy, scipy, soundfile, soxr e do ffmpeg no caminho."""
import os, re, subprocess, sys
import numpy as np, soundfile as sf, soxr
from scipy import signal
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d

SR, VOLUME, TETO = 44100, -18., -2.  # taxa, LUFS da voz sem contar as pausas, pico real máximo em dBTP
ENTRADA, SAIDA = .025, .090          # silêncio antes da primeira e depois da última energia da voz, em segundos
_P = {',': (90, 220), ';': (250, 420), ':': (280, 480), '-': (220, 420), '.': (380, 560), '?': (380, 560), '!': (300, 480), '…': (650, 900)}
PAUSAS = {  # quanto dura o silêncio depois de cada sinal, em ms: (mínimo, máximo). É daqui que vem boa parte do suspense
    'calma': _P,
    'provoca': {**_P, '.': (480, 680), '?': (450, 650), ',': (110, 260), '…': (750, 1000)},
    'ameaca': {**_P, '.': (650, 850), '?': (600, 800), ',': (120, 260), ':': (450, 700), '…': (1000, 1300)},
    'suspense': {**_P, '.': (750, 950), '?': (750, 950), '!': (600, 800), ',': (130, 280), ':': (600, 850), '-': (500, 750), '…': (1150, 1500)},
    'revela_bem': {**_P, '!': (250, 400), '.': (320, 480)},
    'revela_mal': {**_P, '.': (700, 900), ',': (120, 260), '…': (1000, 1300)},
    'pergunta': {**_P, '.': (420, 600), '?': (380, 560), ',': (130, 260), ':': (380, 560)},
    'festa': {**_P, '!': (300, 450), ',': (110, 260), '.': (380, 550)},
}
PAUSAS.update(veredito=PAUSAS['suspense'], pressa=PAUSAS['provoca'], ordem=PAUSAS['provoca'], nome=PAUSAS['calma'])

db = lambda x: 20 * np.log10(np.maximum(np.abs(x), 1e-9))
lin = lambda d: 10 ** (np.asarray(d) / 20)
PASSO = int(.0025 * SR)


# ---------- medir ----------
def rms(y): return 10 * np.log10(np.maximum(uniform_filter1d(np.square(y), int(.010 * SR), mode='constant')[::PASSO], 1e-12))  # dB a cada 2,5 ms
def agudos(y): return signal.sosfiltfilt(signal.butter(2, 90, 'high', fs=SR, output='sos'), y) if len(y) > 200 else y
def limiar(y):
    """(nível abaixo do qual é silêncio, nível da fala)"""
    r = rms(agudos(y)); fala = np.percentile(r[r > r.max() - 40], 90); f = np.flatnonzero(r > fala - 25); chao = np.percentile(uniform_filter1d(r, 12)[f[0]:f[-1] + 1], 1)
    return float(np.clip(chao + 7, fala - 41, fala - 34)), fala
def filtro_k():
    """a ponderação da BS.1770: o volume do jeito que o ouvido percebe"""
    def bi(f0, q, g=None):
        k = np.tan(np.pi * f0 / SR); a0 = 1 + k / q + k * k; a = [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]
        if g is None: return [1, -2, 1] + a
        vh = 10 ** (g / 20); vb = vh ** .4996667741545416; return [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0] + a
    return np.array([bi(1681.974450955533, .7071752369554196, 3.999843853973347), bi(38.13547087602444, .5003270373238773)])
def volume(y):
    """LUFS só da voz: quadros de 50 ms a até 15 dB da média da própria fala, para “Duvido.” e uma pergunta longa saírem iguais"""
    k = signal.sosfilt(filtro_k(), np.concatenate([y, np.zeros(int(.05 * SR))])); e = uniform_filter1d(k * k, int(.05 * SR), mode='constant')[::int(.01 * SR)]; e = e[e > 1e-7 * max(e.max(), 1e-12)]; m = e.mean()
    for _ in range(3): m = e[e > m * 10 ** -1.5].mean()
    return float(-.691 + 10 * np.log10(m))


# ---------- aparar ----------
def rampa(n): return .5 - .5 * np.cos(np.pi * (np.arange(n) + .5) / max(1, n))
def bordas(y):
    """onde a voz começa e acaba, com folga para a respiração, o ataque surdo e o fim da vogal"""
    lim, fala = limiar(y); ok = np.flatnonzero(uniform_filter1d((rms(agudos(y)) > max(lim - 4, fala - 50)).astype(float), 9) > .55)
    return (max(0, ok[0] * PASSO - int(.012 * SR)), min(len(y), ok[-1] * PASSO + int(.035 * SR))) if len(ok) else (0, len(y))
def apara(y):
    a, b = bordas(y); z = y[a:b].copy(); n = min(int(.006 * SR), len(z) // 4); m = min(int(.030 * SR), len(z) // 4)
    if n: z[:n] *= rampa(n)
    if m: z[-m:] *= rampa(m)[::-1]
    return z


# ---------- pausas ----------
def pontuacao(texto):
    """[(sinal, posição no texto falado, de 0 a 1, é o fim)]: a posição é pesada pelas letras"""
    t = re.sub(r'\.{3,}', '…', texto.strip()); peso, marcas = 0., []
    for i, c in enumerate(t):
        if c.isalnum(): peso += 4.5 if c.isdigit() else 1.35 if c.lower() in 'aeiouáàâãéêíóôõú' else .8
        elif c == ' ': peso += .15
        elif c in '—–' or (c == '-' and t[max(0, i - 1)] == ' '): marcas.append(['-', peso])
        elif c in ',;:.?!…':
            if marcas and marcas[-1][1] == peso: marcas[-1][0] = '…' if '…' in (c, marcas[-1][0]) else c
            else: marcas.append([c, peso])
    return [(s, p / max(peso, 1e-6), p >= peso - .5) for s, p in marcas]
def silencios(y):
    """trechos quietos no meio da fala: [(início, fim, começo do ponto mais quieto, fim dele)]. Dois silêncios separados só por uma respiração viram um, e ela fica inteira"""
    lim, fala = limiar(y); r = rms(agudos(y)); q = r < lim; i, gr = 0, []
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if (j - i) * PASSO >= .025 * SR: gr.append([i, j])
        i = max(j, i + 1)
    junto = []
    for g in (g for g in gr if g[0] > 8 and g[1] < len(q) - 8):
        if junto:
            u = junto[-1]; meio = r[u[-1][1]:g[0]]; longo = max(b - a for a, b in u + [g]) * PASSO / SR; alto = np.percentile(meio, 90) if len(meio) else -120; dura = len(meio) * PASSO / SR
            if (alto < lim + 7 and dura < .08) or (longo > .09 and dura <= .45 and alto < fala - 24): u.append(g); continue
        junto.append([g])
    saida = []
    for u in junto:
        a, b = u[0][0] * PASSO, u[-1][1] * PASSO; k = max(u, key=lambda g: (g[1] - g[0]) * (1.5 if g is u[0] else 1))
        if b - a >= .055 * SR: saida.append((a, b, k[0] * PASSO, k[1] * PASSO))
    return saida
def casa(y, texto):
    """liga cada sinal do meio do texto ao silêncio que é dele, pela posição e pela duração. Silêncio sem dono é a boca fechada de um t, p ou k, e nele não se mexe"""
    sinais = [(s, p) for s, p, fim in pontuacao(texto) if not fim]; gaps = silencios(y)
    if not sinais: return []
    a, b = bordas(y); util = max(1, b - a - sum(g[1] - g[0] for g in gaps if g[1] - g[0] > .12 * SR)); pos, corre, dura = [], 0, util / SR
    for g in gaps:
        pos.append((g[0] - a - corre) / util)
        if g[1] - g[0] > .12 * SR: corre += g[1] - g[0]
    def nota(s, p, k):
        d = (gaps[k][1] - gaps[k][0]) / SR; erro = abs(pos[k] - p) * dura; forte = s in '.?!…:;'; largo = .22 + .075 * dura
        return -9 if d < .07 or erro > largo * (1.6 if d > .16 else .8) else min(d, .6) * (4 if forte else 2.5) - (erro / largo) ** 2 * (.6 if forte else 1.) + (.2 if forte else -.05)
    n, m = len(sinais), len(gaps); T = np.zeros((n + 1, m + 1)); volta = {}
    for i in range(1, n + 1):
        falta = -1.2 if sinais[i - 1][0] in '.?!…' else -.1; T[i, 0] = T[i - 1, 0] + falta; volta[i, 0] = 's'
        for k in range(1, m + 1): T[i, k], volta[i, k] = max([(T[i - 1, k - 1] + nota(*sinais[i - 1], k - 1), 'x'), (T[i, k - 1], 'g'), (T[i - 1, k] + falta, 's')], key=lambda o: o[0])
    i, k, par = n, m, []
    while i > 0:
        v = volta[i, k]
        if v == 'x': par.append((sinais[i - 1][0], gaps[k - 1])); i -= 1; k -= 1
        elif v == 'g': k -= 1
        else: i -= 1
    return par[::-1]
def cruza(a, b, n):
    n = min(n, len(a), len(b)); w = rampa(n); return np.concatenate([a, b]) if n < 2 else np.concatenate([a[:-n], a[-n:] * np.sqrt(1 - w) + b[:n] * np.sqrt(w), b[n:]])
def pausas(y, texto, clima):
    x, folga, z, cur = int(.006 * SR), int(.018 * SR), None, 0; junta = lambda z, p: p if z is None else cruza(z, p, x)
    for s, (a, b, qa, qb) in casa(y, texto):
        dif = int(round((np.clip((b - a) / SR * 1000, *PAUSAS[clima][s]) / 1000 * SR) - (b - a))); qa, qb = qa + folga, qb - folga
        if qb - qa < 2 * x: qa = qb = (qa + qb) // 2
        if dif > 2 * x:  # estica: some até o silêncio e volta, no ponto mais quieto, antes da respiração
            m = (qa + qb) // 2; y = y.copy(); n1, n2 = min(m - qa, int(.09 * SR)), min(qb - m, int(.05 * SR))
            if n1: y[m - n1:m] *= rampa(n1)[::-1]
            if n2: y[m:m + n2] *= rampa(n2)
            z = junta(junta(z, y[cur:m]), np.zeros(dif + 2 * x)); cur = m
        elif dif < -2 * x and min(-dif, qb - qa - x) > x: corta = min(-dif, qb - qa - x); m = (qa + qb - corta) // 2; z = junta(z, y[cur:m + x]); cur = m + corta  # encurta: só tira do trecho quieto
    return junta(z, y[cur:])


# ---------- volume e MP3 ----------
def limita(y):
    """segura os picos: mede em 4x, olha 2 ms à frente e solta em 60 ms"""
    p = np.abs(soxr.resample(y, SR, SR * 4)); p = np.pad(p, (0, max(0, 4 * len(y) - len(p))))[:4 * len(y)].reshape(-1, 4).max(1); g = np.minimum(1, lin(TETO - .1) / np.maximum(maximum_filter1d(p, 5), 1e-9))
    if g.min() >= 1: return y
    n, s = int(.002 * SR), int(.030 * SR); g = minimum_filter1d(g, 2 * n + 1); g = np.minimum(g, uniform_filter1d(minimum_filter1d(g, s), s)); return y * np.minimum(uniform_filter1d(g, n), 1)
def iguala(y):
    y = y * lin(VOLUME - volume(y))
    for _ in range(4):
        z = limita(y); e = VOLUME - volume(z)
        if abs(e) < .05: break
        y = y * lin(e)
    return z
def grava_mp3(y, saida):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '5', '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', saida + '.parcial'], input=np.asarray(y, np.float32).tobytes(), check=True); os.replace(saida + '.parcial', saida)
def acaba(cru, texto, clima, saida):
    y, sr = sf.read(cru, dtype='float64', always_2d=True); y = y.mean(1); y = y - y.mean()
    if np.abs(y).max() < 1e-4: raise ValueError(f'gravação muda: {cru}')
    y = soxr.resample(y, sr, SR, quality='VHQ') if sr != SR else y; y = pausas(apara(y * lin(-3 - db(np.abs(y).max()))), texto, clima)
    grava_mp3(iguala(np.concatenate([np.zeros(int(ENTRADA * SR)), y, np.zeros(int(SAIDA * SR))])), saida)


if __name__ == '__main__': acaba(*sys.argv[1:5])
