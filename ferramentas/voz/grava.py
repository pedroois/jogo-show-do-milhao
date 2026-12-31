"""Grava com a voz da Áurea as falas que ainda não têm gravação, confere cada uma de ouvido eletrônico e junta tudo em vozes/.
  python grava.py                        grava só o que falta
  python grava.py --refaz "meio milhão"  grava de novo as falas que têm esse trecho, e só elas
  python grava.py --lista                mostra o que seria gravado, sem gravar
Pode parar no meio: cada gravação pronta fica guardada em obra/, e da próxima vez ele continua dali.
A voz e o tom de cada clima vêm das gravações em mestre/. O resto do passo a passo está no LEIA-ME.md."""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, time, zlib
import empacota
AQUI = os.path.dirname(os.path.abspath(__file__)); VOZES, MESTRE, OBRA = AQUI + '/../../vozes', AQUI + '/mestre', AQUI + '/obra'
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('--refaz', metavar='TRECHO'); p.add_argument('--lista', action='store_true'); p.add_argument('--tentativas', type=int, default=4)
p.add_argument('--modelo', default=os.environ.get('VOXCPM', 'openbmb/VoxCPM2'), help='pasta dos pesos, ou o nome no Hugging Face'); p.add_argument('--ouvido', default=os.environ.get('OUVIDO', AQUI + '/ouvido'), help='pasta do reconhecedor de fala'); a = p.parse_args()

le = lambda f: json.load(open(f, encoding='utf-8')); r = subprocess.run(['node', AQUI + '/roteiro.mjs'], stdout=subprocess.PIPE, encoding='utf-8')
if r.returncode: sys.exit('Não consegui montar o roteiro. O motivo está logo acima.')
R, D = json.loads(r.stdout), le(MESTRE + '/direcao.json'); I = le(VOZES + '/indice.json') if os.path.exists(VOZES + '/indice.json') else dict(climas=[], arquivos=[], falas={}, nomes={})
itens = [dict(id=x['chave'], fala=x['fala'], tela=[x['tela'].replace('\u00a0', ' ')], clima='pergunta_alta' if x['tipo'] == 'pergunta' and x['nivel'] >= 7 else x['clima'], dificeis=x.get('dificeis') or []) for x in R['falas']] + [dict(id=f'nome-{n}', fala=x['fala'] + '.', tela=x['grafias'], clima='nome', dificeis=[]) for n, x in enumerate(R['nomes'])]

prontas = {x['chave']: v for x in R['falas'] if (v := I['falas'].get(x['chave'])) and I['climas'][v[4]] == x['clima']}; donos = {}  # mudou o clima, grava de novo
for sem_acento in (False, True):  # cada gravação de nome é de uma linha só, e a grafia exata vem primeiro. Senão, “Mariá” passaria por gravada com a voz de “Maria”
    for n, x in enumerate(R['nomes']):
        for g in x['grafias']:
            v = I['nomes'].get(' '.join(empacota.palavras(empacota.liso(g) if sem_acento else g)))
            if v: donos.setdefault(tuple(v), n)
for v, n in donos.items(): prontas.setdefault(f'nome-{n}', v)

def da_obra(x):
    """o que já foi gravado numa rodada que parou no meio"""
    try: o = le(f"{OBRA}/{x['id']}.json")
    except (OSError, ValueError): return None
    return o if (o['fala'], o['clima']) == (x['fala'], x['clima']) and os.path.exists(f"{OBRA}/{x['id']}.mp3") else None
quer = [x for x in itens if (any(a.refaz.lower() in t.lower() for t in [x['fala'] or '', *x['tela']]) if a.refaz else x['id'] not in prontas)]; mudas = [x['tela'][0] for x in quer if not x['fala']]; falta = [x for x in quer if x['fala'] and not da_obra(x)]
if a.refaz and not quer: sys.exit(f'Nenhuma fala tem “{a.refaz}”.')
print(f'{len(prontas)} prontas, {len(falta)} para gravar' + (f', {n} guardadas de uma rodada que parou no meio' if (n := sum(bool(da_obra(x)) for x in itens)) else ''))
if mudas: print('Estas têm número, sigla ou símbolo. Escreva em perguntas-faladas.json como se leem em voz alta:', *mudas, sep='\n  ')
if a.lista: [print(' ', x['clima'], '|', x['fala']) for x in falta]; sys.exit()

duvidosas = []
def erro(fala, ouvidas):
    """quanto o que se ouve difere do texto, letra a letra, sem contar acento nem espaço: 0 é igual"""
    x, y = (''.join(empacota.ditas(t)) for t in (fala, ' '.join(w for w, _ in ouvidas))); L = list(range(len(y) + 1))
    for i, c in enumerate(x, 1):
        ant, L[0] = L[0], i
        for j, d in enumerate(y, 1): ant, L[j] = L[j], min(L[j] + 1, L[j - 1] + 1, ant + (c != d))
    return L[-1] / max(1, len(x))

def grava():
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
    m = VoxCPM.from_pretrained(a.modelo, load_denoiser=False, optimize=torch.cuda.is_available()); sr = m.tts_model.sample_rate; os.makedirs(OBRA, exist_ok=True); rodada = time.time_ns() if a.refaz else 0  # com a mesma semente, refazer daria a mesma gravação
    for n, x in enumerate(falta, 1):
        tons = D['climas'][x['clima']]; melhor = None
        for t in range(a.tentativas):
            g = D['guias'][tons[t % len(tons)]]; fala = x['fala']
            if t > 1:  # não saiu direito: escreve as palavras difíceis do jeito que soam
                for de, para in x['dificeis']: fala = re.sub(r'(?<!\w)' + re.escape(de) + r'(?!\w)', para, fala)
            torch.manual_seed(zlib.crc32(f"{x['id']}/{t}/{rodada}".encode()))
            try: y = m.generate(text=fala.replace('…', '...'), prompt_wav_path=f"{MESTRE}/{g['wav']}", prompt_text=g['texto'], reference_wav_path=f"{MESTRE}/{D['mestre']}", cfg_value=D['cfg'], inference_timesteps=D['passos']); sf.write(OBRA + '/tentativa.wav', y, sr); acaba.acaba(OBRA + '/tentativa.wav', x['fala'], x['clima'].split('_alta')[0], OBRA + '/tentativa.mp3'); dura, ouvidas = ouve(OBRA + '/tentativa.mp3')
            except Exception as e: print(f"   {x['fala']} | tentativa {t + 1} perdida: {e}", flush=True); continue
            e = min(erro(f, ouvidas) for f in [x['fala'], *x['tela']]) + (.05 if np.sqrt(np.mean(np.square(y[-sr // 100:]))) > .025 else 0)  # o reconhecedor escreve “Washington”, e não “Uóchinton”. Às vezes o modelo para antes da hora: quem acaba no meio do som perde pontos
            if melhor is None or e < melhor[0]: melhor = e, dura, ouvidas; os.replace(OBRA + '/tentativa.mp3', f"{OBRA}/{x['id']}.mp3")
            if e == 0: break
        if melhor is None: duvidosas.append(x['fala'] + ' (nenhuma tentativa deu certo: ficou sem gravação)'); continue
        json.dump(dict(fala=x['fala'], clima=x['clima'], dura=melhor[1], palavras=melhor[2]), open(f"{OBRA}/{x['id']}.json", 'w', encoding='utf-8'), ensure_ascii=False); print(f"{n}/{len(falta)} {x['fala']} | ouvi: {' '.join(w for w, _ in melhor[2])}", flush=True)
        if melhor[0] > .1: duvidosas.append(x['fala'])

try:
    if falta: grava()
except KeyboardInterrupt: sys.exit('\nParei. O que já foi gravado está guardado: rode de novo para continuar dali.')
with tempfile.TemporaryDirectory() as pasta:  # junta de novo as gravações de hoje com as novas
    tempos = {}
    for x in itens:
        o, v, f = da_obra(x), prontas.get(x['id']), f"{pasta}/{x['id']}.mp3"
        if o: shutil.copy(f"{OBRA}/{x['id']}.mp3", f); tempos[x['id']] = o
        elif v:
            with open(f"{VOZES}/{I['arquivos'][v[0]]}", 'rb') as g: g.seek(v[1]); open(f, 'wb').write(g.read(v[2]))
            tempos[x['id']] = dict(dura=v[3] / 1000, quando=list(v[5:]))
    empacota.monta(R, pasta, tempos, VOZES)
shutil.rmtree(OBRA, ignore_errors=True)
if duvidosas: print('Ouça estas antes de publicar, porque o reconhecedor entendeu outra coisa:', *duvidosas, sep='\n  ')
