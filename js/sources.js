// sources.js : d'où viennent les images (fourni, à ne pas modifier)
//
// Toutes les sources sont ramenées à la même taille de travail, W x H pixels,
// pour que les traitements des séances restent rapides en JavaScript.
//
// 480 x 270 par défaut : les valeurs de référence des sujets et de verifier.html
// sont données pour cette taille. Le menu « Résolution » de l'appli recharge la
// page avec ?res=960 (960 x 540) ou ?res=1280 (1280 x 720) : plus net, plus lent.
// Les sources dessinées (mire, personne) sont simplement agrandies d'un facteur K.

const RES = [480, 960, 1280];
const demande = Number(new URLSearchParams(globalThis.location?.search ?? '').get('res'));
export const K = RES.includes(demande) ? demande / 480 : 1;
export const W = 480 * K;
export const H = 270 * K;
const L0 = 480, H0 = 270;            // taille de référence des dessins

// ---------------------------------------------------------------------------
// La mire : une image de test calculée par formule, donc identique sur tous
// les postes. Les valeurs de référence des sujets viennent d'elle.
// (Coordonnées données en 480 x 270 ; à une autre résolution, on divise par K.)
//   - bande du haut (y < 90)   : dégradé de gris, v = round(x * 255 / (W - 1))
//   - bande du milieu (y < 180) : 8 barres de 60 px (blanc, jaune, cyan, vert,
//                                 magenta, rouge, bleu, noir)
//   - bande du bas, x < 360     : toutes les teintes (HSV, s = v = 1)
//   - bande du bas, x >= 360    : gris peu contrasté, de 96 à 160
// ---------------------------------------------------------------------------
export const BARRES = [
  [255, 255, 255], [255, 255, 0], [0, 255, 255], [0, 255, 0],
  [255, 0, 255], [255, 0, 0], [0, 0, 255], [0, 0, 0],
];

function teinteVersRgb(h) {
  // h en degrés, saturation et valeur à 1
  const c = 1, x = 1 - Math.abs(((h / 60) % 2) - 1);
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function creerMire() {
  const img = new ImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const xr = x / K, yr = y / K;    // coordonnées en 480 x 270
      let rgb;
      if (yr < 90) {
        const v = Math.round((x * 255) / (W - 1));
        rgb = [v, v, v];
      } else if (yr < 180) {
        rgb = BARRES[Math.floor(xr / 60)];
      } else if (xr < 360) {
        rgb = teinteVersRgb((xr / 360) * 360);
      } else {
        const v = Math.min(160, Math.round(96 + ((xr - 360) * 64) / 119));
        rgb = [v, v, v];
      }
      const i = (y * W + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
    }
  }
  return img;
}

// ---------------------------------------------------------------------------
// Une personne dessinée, pour travailler sans webcam.
//   decor = 'vert'  : devant un fond vert, toujours présente
//   decor = 'piece' : dans une pièce ; la pièce est vide pendant 3 s
//                     (le temps de capturer le fond), puis la personne entre,
//                     reste, et ressort. Le cycle dure 16 s.
// ---------------------------------------------------------------------------
function dessinerPiece(ctx) {
  ctx.fillStyle = '#d8cfc0'; ctx.fillRect(0, 0, L0, H0);           // mur
  ctx.fillStyle = '#8a6a4a'; ctx.fillRect(0, H0 * 0.78, L0, H0);     // parquet
  ctx.fillStyle = '#9ec9ea'; ctx.fillRect(40, 40, 120, 90);       // fenêtre
  ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, 120, 90);
  ctx.beginPath(); ctx.moveTo(100, 40); ctx.lineTo(100, 130); ctx.stroke();
  ctx.fillStyle = '#6b4f36'; ctx.fillRect(330, 70, 120, 8);       // étagère
  const livres = ['#3d5a80', '#d9541f', '#f2a541', '#11807f', '#7a3e65'];
  livres.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(338 + k * 18, 36, 14, 34); });
  ctx.fillStyle = '#7b5a3c'; ctx.fillRect(408, 176, 30, 34);      // pot
  ctx.fillStyle = '#3f8f3f';                                      // plante verte !
  ctx.beginPath(); ctx.arc(423, 160, 30, 0, Math.PI * 2); ctx.fill();
}

function dessinerSilhouette(ctx, cx, t) {
  const bas = H0, cy = H0 - 150 + 3 * Math.sin(t * 2);
  ctx.fillStyle = '#d9541f';                                       // pull
  ctx.beginPath();
  ctx.moveTo(cx - 115, bas);
  ctx.bezierCurveTo(cx - 110, bas - 70, cx - 70, bas - 88, cx, bas - 90);
  ctx.bezierCurveTo(cx + 70, bas - 88, cx + 110, bas - 70, cx + 115, bas);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e0ac69';                                       // cou et visage
  ctx.fillRect(cx - 17, cy + 30, 34, 40);
  ctx.beginPath(); ctx.ellipse(cx, cy, 42, 52, 0.05 * Math.sin(t), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b2a20';                                       // cheveux
  ctx.beginPath(); ctx.ellipse(cx, cy - 22, 45, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d2233';                                       // yeux
  ctx.beginPath(); ctx.arc(cx - 15, cy + 2, 4, 0, Math.PI * 2); ctx.arc(cx + 15, cy + 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9b4a3a'; ctx.lineWidth = 3;                  // bouche
  ctx.beginPath(); ctx.arc(cx, cy + 20, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
}

function dessinerPersonne(ctx, t, decor) {
  if (decor === 'vert') {
    const g = ctx.createRadialGradient(L0 / 2, H0 / 2, 20, L0 / 2, H0 / 2, 300);
    g.addColorStop(0, '#2fbf5a'); g.addColorStop(1, '#17803b');   // éclairage inégal
    ctx.fillStyle = g; ctx.fillRect(0, 0, L0, H0);
    dessinerSilhouette(ctx, L0 / 2 + 40 * Math.sin(t * 0.8), t);
    return;
  }
  dessinerPiece(ctx);
  const tau = t % 16;
  let cx = null;
  if (tau >= 3 && tau < 5) cx = L0 + 120 - ((tau - 3) / 2) * (L0 / 2 + 120);
  else if (tau >= 5 && tau < 13) cx = L0 / 2 + 30 * Math.sin((tau - 5) * 0.8);
  else if (tau >= 13 && tau < 15) cx = L0 / 2 - ((tau - 13) / 2) * (L0 / 2 + 120);
  if (cx !== null) dessinerSilhouette(ctx, cx, t);
}

// Dessine une image ou une vidéo pour qu'elle couvre tout le cadre W x H
function couvrir(ctx, media, mw, mh) {
  const e = Math.max(W / mw, H / mh);
  const w = mw * e, h = mh * e;
  ctx.drawImage(media, (W - w) / 2, (H - h) / 2, w, h);
}

export class Sources {
  constructor() {
    this.type = 'mire';
    this.mire = creerMire();
    this.image = null;
    this.video = document.createElement('video');
    this.video.muted = true; this.video.loop = true; this.video.playsInline = true;
    this.flux = null;
    this.demandes = 0;    // numéro de la dernière demande : une demande dépassée est abandonnée
  }

  arreterWebcam() {
    if (this.flux) { this.flux.getTracks().forEach(p => p.stop()); this.flux = null; }
  }

  // type : 'mire' | 'vert' | 'piece' | 'image' | 'video' | 'webcam'
  // Renvoie false si une autre source a été demandée entre-temps (cette demande est alors abandonnée).
  async utiliser(type, fichier) {
    const n = ++this.demandes;
    this.arreterWebcam();
    this.video.pause();
    if (type === 'image') {
      const bmp = await createImageBitmap(fichier);
      this.image?.close?.();
      this.image = bmp;
    } else if (type === 'video') {
      this.video.srcObject = null;
      if (this.video.src.startsWith('blob:')) URL.revokeObjectURL(this.video.src);
      this.video.src = URL.createObjectURL(fichier);
      await this.video.play();
    } else if (type === 'webcam') {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('webcam indisponible : ouvrez la page par http://localhost (serveur local)');
      }
      const flux = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: Math.max(640, W) }, height: { ideal: Math.max(360, H) } }, audio: false,
      });
      // une autre source a été choisie pendant la demande d'autorisation : on referme la caméra
      if (n !== this.demandes) { flux.getTracks().forEach(p => p.stop()); return false; }
      this.flux = flux;
      this.video.src = '';
      this.video.srcObject = this.flux;
      await this.video.play();
    }
    if (n !== this.demandes) return false;   // une demande plus récente a déjà pris la main
    this.type = type;
    return true;
  }

  // Dessine l'image courante dans ctx (W x H) et la renvoie en ImageData.
  // t : temps en secondes. Renvoie null si la source n'est pas encore prête.
  lire(ctx, t) {
    switch (this.type) {
      case 'mire': ctx.putImageData(this.mire, 0, 0); break;
      case 'vert': case 'piece':
        ctx.save(); ctx.setTransform(K, 0, 0, K, 0, 0);     // dessin prévu en 480 x 270
        dessinerPersonne(ctx, t, this.type);
        ctx.restore(); break;
      case 'image': couvrir(ctx, this.image, this.image.width, this.image.height); break;
      default:
        if (this.video.readyState < 2) return null;
        couvrir(ctx, this.video, this.video.videoWidth, this.video.videoHeight);
    }
    return ctx.getImageData(0, 0, W, H);
  }
}

// Met une image quelconque (fichier) aux dimensions W x H, en ImageData
export async function imageDepuisFichier(fichier) {
  const bmp = await createImageBitmap(fichier);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  couvrir(ctx, bmp, bmp.width, bmp.height);
  bmp.close();
  return ctx.getImageData(0, 0, W, H);
}
