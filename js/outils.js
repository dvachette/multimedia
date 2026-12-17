// outils.js : petites fonctions utilitaires (fourni, à ne pas modifier)

// Copie une ImageData (les traitements peuvent ensuite la modifier sans risque)
export function copier(img) {
  return new ImageData(new Uint8ClampedArray(img.data), img.width, img.height);
}

// Crée une ImageData remplie d'une couleur unie
export function imageUnie(w, h, [r, g, b]) {
  const img = new ImageData(w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  return img;
}

// Transforme un masque (un octet par pixel, 0 = fond, 255 = personne) en image grise
export function masqueVersImage(masque, w, h) {
  const img = new ImageData(w, h);
  for (let p = 0, i = 0; p < masque.length; p++, i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = masque[p]; img.data[i + 3] = 255;
  }
  return img;
}

// Encode une ImageData en fichier (PNG ou JPEG) ; renvoie un Blob
export function encoder(img, type = 'image/png', qualite = 0.9) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  c.getContext('2d').putImageData(img, 0, 0);
  return new Promise(ok => c.toBlob(ok, type, qualite));
}

// Décode un fichier image (Blob) en ImageData
export async function decoder(blob) {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  return ctx.getImageData(0, 0, bmp.width, bmp.height);
}

export function octets(n) {
  return n < 1024 ? `${n} o` : n < 1048576 ? `${(n / 1024).toFixed(1)} Ko` : `${(n / 1048576).toFixed(2)} Mo`;
}

// Dessine un histogramme (tableau de 256 effectifs) dans un canvas
export function dessinerHistogramme(canvas, histo) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!histo) return;
  let max = 1;
  for (let v = 0; v < 256; v++) max = Math.max(max, histo[v]);
  ctx.fillStyle = '#3d5a80';
  for (let v = 0; v < 256; v++) {
    const bh = (histo[v] / max) * h;
    ctx.fillRect((v * w) / 256, h - bh, Math.ceil(w / 256), bh);
  }
}

// Simule un éclairage difficile (S2), comme une webcam le verrait :
//   'sombre' : pièce mal éclairée, tout est sombre (0 à 76)
//   'voile'  : contre-jour, image voilée et terne (100 à 215)
//   'chaud'  : lampe à incandescence, tout tire vers l'orange
//   'bruit'  : webcam bruitée (chaque canal ± 25 au hasard, à chaque image)
//   'sombreBruit' : pièce sombre, et le capteur compense en amplifiant le bruit
export function eclairer(img, mode) {
  if (mode === 'bruit' || mode === 'sombreBruit') {
    const d = img.data, k = mode === 'bruit' ? 1 : 0.3, a = mode === 'bruit' ? 25 : 12;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i] * k + (Math.random() * 2 - 1) * a;
      d[i + 1] = d[i + 1] * k + (Math.random() * 2 - 1) * a;
      d[i + 2] = d[i + 2] * k + (Math.random() * 2 - 1) * a;
    }
    return img;
  }
  const reglages = {
    sombre: { k: [0.3, 0.3, 0.3], o: 0 },
    voile: { k: [0.45, 0.45, 0.45], o: 100 },
    chaud: { k: [1, 0.8, 0.55], o: 0 },
  };
  const r = reglages[mode];
  if (!r) return img;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = r.o + d[i] * r.k[0];
    d[i + 1] = r.o + d[i + 1] * r.k[1];
    d[i + 2] = r.o + d[i + 2] * r.k[2];
  }
  return img;
}

// Peint en couleur les pixels où le masque vaut au moins 128 (TP : contour de la personne).
export function peindre(img, masque, [r, g, b]) {
  const out = copier(img), d = out.data;
  for (let k = 0; k < masque.length; k++) {
    if (masque[k] >= 128) { d[4 * k] = r; d[4 * k + 1] = g; d[4 * k + 2] = b; }
  }
  return out;
}
