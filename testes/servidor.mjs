// Servidor de desenvolvimento: node testes/servidor.mjs (muda a porta com PORTA=4180 e a pasta com RAIZ=/outra/pasta).
// Em /moldura?w=390&h=844 o jogo aparece num iframe isolado do tamanho de um celular, com um coletor de erros da página.
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { resolve, join, extname, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
const PORTA = +(process.env.PORTA || 4173), RAIZ = resolve(process.env.RAIZ || fileURLToPath(new URL('..', import.meta.url)));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const COLETOR = `<script>window.ERROS=[];for(const k of ['AudioContext','webkitAudioContext'])if(window[k]){const C=window[k];window[k]=class extends C{constructor(...a){super(...a);window.CTX=this;}}}addEventListener('error',e=>ERROS.push(e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',e=>ERROS.push('promessa: '+(e.reason&&e.reason.message||e.reason)));</script>`;
createServer((q, s) => { try {
  const u = new URL(q.url, 'http://x'), manda = (tipo, corpo) => { s.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' }); s.end(corpo); };
  if (u.pathname === '/moldura') { const n = (k, d) => +u.searchParams.get(k) || d; return manda(TIPOS['.html'], `<!DOCTYPE html><body style="margin:0;background:#555"><iframe sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock" allow="autoplay" src="/index.html?coletor" style="border:0;display:block;width:${n('w', 390)}px;height:${n('h', 844)}px"></iframe>`); }
  const caminho = decodeURIComponent(u.pathname), f = join(RAIZ, caminho === '/' ? 'index.html' : caminho);
  if (caminho.includes('/.') || !f.startsWith(RAIZ + sep) || !existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); return s.end('não existe'); }
  const corpo = readFileSync(f), pedaco = /^bytes=(\d+)-(\d+)$/.exec(q.headers.range || ''); // os trechos de vozes/ saem como no GitHub Pages
  if (pedaco && +pedaco[1] < corpo.length) { const a = +pedaco[1], b = Math.min(+pedaco[2], corpo.length - 1); s.writeHead(206, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'content-range': `bytes ${a}-${b}/${corpo.length}` }); return s.end(corpo.subarray(a, b + 1)); }
  manda(TIPOS[extname(f)] || 'application/octet-stream', u.searchParams.has('coletor') ? String(corpo).replace('<head>', '<head>' + COLETOR) : corpo);
} catch { s.writeHead(400); s.end('endereço inválido'); } }).listen(PORTA, '127.0.0.1', () => console.log(`no ar em http://127.0.0.1:${PORTA}`));
