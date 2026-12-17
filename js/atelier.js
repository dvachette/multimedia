// atelier.js : l'atelier shaders (fourni, à ne pas modifier)
import { W, H, Sources } from './sources.js';
import { ShaderCanvas } from './shadercanvas.js';

const $ = id => document.getElementById(id);
const toile = $('toile');
toile.width = W; toile.height = H;
const ctx = toile.getContext('2d');

const source = document.createElement('canvas');
source.width = W; source.height = H;
const ctxS = source.getContext('2d', { willReadFrequently: true });

const sources = new Sources();
const shader = new ShaderCanvas(W, H);
const souris = [0, 0, 0, 0];

function message(texte) {
  $('messages').innerHTML = '';
  if (!texte) return;
  const d = document.createElement('div');
  d.className = 'msg'; d.textContent = texte;
  $('messages').append(d);
}

function compiler() {
  try { shader.compiler($('code').value); message(''); }
  catch (e) { message(e.message); }
}

async function charger() {
  $('code').value = await (await fetch($('exemple').value, { cache: 'no-store' })).text();
  compiler();
}

let fps = 0, tPrec = performance.now(), n = 0;
function boucle(maintenant) {
  requestAnimationFrame(boucle);
  sources.lire(ctxS, maintenant / 1000);
  ctx.drawImage(shader.rendre(maintenant / 1000, source, souris), 0, 0);
  const dt = maintenant - tPrec; tPrec = maintenant;
  fps = fps ? fps * 0.95 + (1000 / dt) * 0.05 : 60;
  if (++n % 15 === 0) $('stats').textContent = `${fps.toFixed(0)} i/s`;
}

function position(e) {
  const r = toile.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, (1 - (e.clientY - r.top) / r.height) * H];
}
toile.addEventListener('mousedown', e => { const [x, y] = position(e); souris.splice(0, 4, x, y, x, y); });
toile.addEventListener('mousemove', e => { if (e.buttons) { const [x, y] = position(e); souris[0] = x; souris[1] = y; } });
addEventListener('mouseup', () =>   // sur la fenêtre : on peut relâcher hors de la toile
  { souris[2] = -Math.abs(souris[2]); souris[3] = -Math.abs(souris[3]); });

$('exemple').addEventListener('change', charger);
$('recharger').addEventListener('click', charger);
$('compiler').addEventListener('click', compiler);
$('code').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); compiler(); }
  if (e.key === 'Tab') {                         // la touche Tab insère une tabulation
    e.preventDefault();
    const t = e.target, p = t.selectionStart;
    t.setRangeText('\t', p, t.selectionEnd, 'end');
  }
});
$('canal').addEventListener('change', async () => {
  try { await sources.utiliser($('canal').value); }
  catch (e) { message(`Source indisponible : ${e.message}`); }
});

charger();
requestAnimationFrame(boucle);
