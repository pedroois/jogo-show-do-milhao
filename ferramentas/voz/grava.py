"""Grava com a voz da Áurea as falas que ainda não têm gravação, confere cada uma de ouvido eletrônico e junta tudo em vozes/.
  python grava.py                        grava só o que falta
  python grava.py --refaz "meio milhão"  grava de novo as falas que têm esse trecho
  python grava.py --lista                mostra o que falta, sem gravar
A voz e o tom de cada clima vêm das gravações em mestre/. O resto do passo a passo está no LEIA-ME.md."""
import argparse, json, os, re, subprocess, sys, tempfile, zlib
import empacota
AQUI = os.path.dirname(os.path.abspath(__file__)); VOZES = AQUI + '/../../vozes'; MESTRE = AQUI + '/mestre'
p = argparse.ArgumentParser(); p.add_argument('--refaz'); p.add_argument('--lista', action='store_true'); p.add_argument('--tentativas', type=int, default=4)
p.add_argument('--modelo', default=os.environ.get('VOXCPM', 'openbmb/VoxCPM2'), help='pasta dos pesos, ou o nome no Hugging Face'); p.add_argument('--ouvido', default=os.environ.get('OUVIDO', AQUI + '/ouvido'), help='pasta do reconhecedor de fala'); a = p.parse_args()

R = json.loads(subprocess.run(['node', AQUI + '/roteiro.mjs'], capture_output=True, check=True, text=True).stdout); D = json.load(open(MESTRE + '/direcao.json')); itens = [(x['chave'], x['fala'], 'pergunta_alta' if x['tipo'] == 'pergunta' and x['nivel'] >= 7 else x['clima']) for x in R['falas']] + [(f'nome-{n}', x['fala'] + '.', 'nome') for n, x in enumerate(R['nomes'])]
I = json.load(open(VOZES + '/indice.json')) if os.path.exists(VOZES + '/indice.json') else dict(falas={}, nomes={}, arquivos=[])
def pronta(ident):
    if ident in I['falas']: return I['falas'][ident]
    if ident.startswith('nome-'):
        for g in R['nomes'][int(ident[5:])]['grafias']:
            v = I['nomes'].get(' '.join(empacota.palavras(g))) or I['nomes'].get(' '.join(empacota.palavras(empacota.liso(g))))
            if v: return v
falta = [x for x in itens if not pronta(x[0]) or (a.refaz and a.refaz.lower() in x[1].lower())]; print(f'{len(itens) - len(falta)} prontas, {len(falta)} para gravar')
if a.lista or not falta: [print(' ', c, '|', f) for _, f, c in falta]; sys.exit()

import numpy as np, sherpa_onnx, soundfile as sf, torch
from voxcpm import VoxCPM
import acaba
O = a.ouvido.rstrip('/') + '/'; escuta = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=O + 'encoder.int8.onnx', decoder=O + 'decoder.int8.onnx', joiner=O + 'joiner.int8.onnx', tokens=O + 'tokens.txt', num_threads=2, model_type='nemo_transducer')
def ouve(arq):
    """(duração, [[palavra, segundo em que começa], ...]) do que o reconhecedor entendeu"""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, 'f4'); t = escuta.create_stream(); t.accept_waveform(16000, np.concatenate([np.zeros(4800, 'f4'), x, np.zeros(4800, 'f4')])); escuta.decode_stream(t); r = []
    for s, q in zip(t.result.tokens, t.result.timestamps):
        if s.startswith((' ', '\u2581')) or not r: r.append([s.strip(' \u2581'), round(max(q - .3, 0), 2)])
        else: r[-1][0] += s
    return round(len(x) / 16000, 3), r
def erro(fala, ouvidas):
    """quanto o que se ouve difere do texto, letra a letra, sem contar acento nem espaço: 0 é igual"""
    x, y = (''.join(empacota.ditas(t)) for t in (fala, ' '.join(w for w, _ in ouvidas))); L = list(range(len(y) + 1))
    for i, c in enumerate(x, 1):
        ant, L[0] = L[0], i
        for j, d in enumerate(y, 1): ant, L[j] = L[j], min(L[j] + 1, L[j - 1] + 1, ant + (c != d))
    return L[-1] / max(1, len(x))

m = VoxCPM.from_pretrained(a.modelo, load_denoiser=False, optimize=torch.cuda.is_available()); sr = m.tts_model.sample_rate; duvidosas = []
with tempfile.TemporaryDirectory() as obra:
    tempos = {}
    for ident, _, _ in itens:  # abre os arquivos de hoje, para juntar de novo com as gravações novas
        v = pronta(ident)
        if v:
            with open(f"{VOZES}/{I['arquivos'][v[0]]}", 'rb') as f: f.seek(v[1]); open(f'{obra}/{ident}.mp3', 'wb').write(f.read(v[2]))
            tempos[ident] = dict(dura=v[3] / 1000, quando=v[5:])
    for n, (ident, fala, clima) in enumerate(falta, 1):
        tons = D['climas'][clima]; melhor = None
        for t in range(a.tentativas):
            g = D['guias'][tons[t % len(tons)]]; torch.manual_seed(zlib.crc32(f'{ident}/{t}'.encode())); y = m.generate(text=fala.replace('…', '...'), prompt_wav_path=f"{MESTRE}/{g['wav']}", prompt_text=g['texto'], reference_wav_path=f"{MESTRE}/{D['mestre']}", cfg_value=D['cfg'], inference_timesteps=D['passos'])
            sf.write(obra + '/cru.wav', y, sr); acaba.acaba(obra + '/cru.wav', fala, clima.split('_alta')[0], obra + '/nova.mp3'); dura, ouvidas = ouve(obra + '/nova.mp3'); e = erro(fala, ouvidas)
            if melhor is None or e < melhor[0]: melhor = e, dura, ouvidas; os.replace(obra + '/nova.mp3', f'{obra}/{ident}.mp3')
            if e == 0: break
        tempos[ident] = dict(dura=melhor[1], palavras=melhor[2]); print(f'{n}/{len(falta)} {fala} | ouvi: {" ".join(w for w, _ in melhor[2])}', flush=True)
        if melhor[0] > .1: duvidosas.append(fala)
    empacota.monta(R, obra, tempos, VOZES)
if duvidosas: print('Ouça estas antes de publicar, porque o reconhecedor entendeu outra coisa:', *duvidosas, sep='\n  ')
