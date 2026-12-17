// verifier.js : vérifie vos fonctions sur des valeurs connues (fourni)
//
// Chaque fonction a plusieurs tests : une valeur de référence, et des cas qui
// piègent les erreurs fréquentes (canaux inversés, bords de l'image, pixel déjà
// modifié relu, passe verticale oubliée…). Le nom du test dit ce qui est vérifié.
import { creerMire } from './sources.js';
import * as s1 from './s1_pixels.js';
import * as s2 from './s2_couleur.js';
import * as s3 from './s3_filtres.js';
import * as s4 from './s4_detourage.js';

const mire = () => creerMire();
const px = (img, x, y) => { const i = (y * img.width + x) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
// Petite image : une liste de couleurs [r, v, b], ligne par ligne (alpha 255)
const image = (w, h, couleurs) => {
  const img = new ImageData(w, h);
  couleurs.forEach((c, k) => img.data.set([...c, 255], k * 4));
  return img;
};
const unie = (w, h, c) => image(w, h, Array.from({ length: w * h }, () => c));
const canal = (img, c = 0) => Array.from({ length: img.width * img.height }, (_, k) => img.data[k * 4 + c]);
const egal = (a, b, tol = 0) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= tol);
const fmt = v => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v));
const maxi = t => { let m = 0; for (const v of t) if (v > m) m = v; return m; };
const somme = t => t.reduce((a, b) => a + b, 0);

// Chaque test : [séance, nom, fonction qui renvoie { ok, obtenu, attendu } ou null si pas codée]
const T = [];
const test = (s, nom, f) => T.push([s, nom, f]);
const compare = (obtenu, attendu, tol = 0) =>
  obtenu === null || obtenu === undefined ? null
    : { ok: Array.isArray(attendu) ? egal(obtenu, attendu, tol) : obtenu === attendu || Math.abs(obtenu - attendu) <= tol, obtenu: fmt(obtenu), attendu: fmt(attendu) };
// Pour une condition qui n'est pas une égalité (« au plus 20 », « plus net que… »)
const verifie = (ok, obtenu, attendu) => ({ ok, obtenu, attendu });
const surImage = (r, f) => (r === null || r === undefined ? null : f(r));
// Comme surImage, mais refuse une image dont l'alpha n'est pas 255 (transparente, donc noire dans l'appli)
const surImageOpaque = (r, f) => surImage(r, r => {
  for (let i = 3; i < r.data.length; i += 4) {
    if (r.data[i] !== 255) return verifie(false, `alpha ${r.data[i]} au pixel ${(i - 3) / 4}`, 'alpha 255 partout (sinon l’image est transparente, donc noire dans l’appli)');
  }
  return f(r);
});
// Noyau moyen 3 × 3 tout fait : les tests de convoluer ne dépendent pas de votre noyauMoyen
const moyen3 = { taille: 3, valeurs: new Float32Array(9).fill(1 / 9) };

// --- S1 · Pixels et compression ----------------------------------------------
test(1, 'indice(3, 2, 10)', () => compare(s1.indice(3, 2, 10), 92));
test(1, 'indice : le dernier pixel de la mire (479, 269)', () => compare(s1.indice(479, 269, 480), 480 * 270 * 4 - 4));
test(1, 'lirePixel(mire, 120, 80) : gris du dégradé', () => compare(s1.lirePixel(mire(), 120, 80), [64, 64, 64]));
test(1, 'lirePixel(mire, 90, 120) : jaune', () => compare(s1.lirePixel(mire(), 90, 120), [255, 255, 0]));
test(1, 'lirePixel(mire, 30, 200) : orange, canaux dans l’ordre R, V, B', () => compare(s1.lirePixel(mire(), 30, 200), [255, 128, 0]));
test(1, 'negatif : pixel (120, 80)', () => surImage(s1.negatif(mire()), r => compare(px(r, 120, 80), [191, 191, 191])));
test(1, 'negatif : le jaune devient bleu', () => surImage(s1.negatif(mire()), r => compare(px(r, 90, 120), [0, 0, 255])));
test(1, 'negatif : l’alpha ne change pas', () => {
  const img = new ImageData(1, 1); img.data.set([10, 20, 30, 200]);
  return surImage(s1.negatif(img), r => compare([...r.data], [245, 235, 225, 200]));
});
test(1, 'grisMoyenne : le jaune', () => surImage(s1.grisMoyenne(mire()), r => compare(px(r, 90, 120), [170, 170, 170])));
test(1, 'grisMoyenne : l’orange (255, 128, 0)', () => surImage(s1.grisMoyenne(mire()), r => compare(px(r, 30, 200), [128, 128, 128], 1)));
test(1, 'seuil(128) : pixel (120, 80)', () => surImage(s1.seuil(mire(), 128), r => compare(px(r, 120, 80), [0, 0, 0])));
test(1, 'seuil(128) : le jaune', () => surImage(s1.seuil(mire(), 128), r => compare(px(r, 90, 120), [255, 255, 255])));
test(1, 'seuil(100) : moyenne égale au seuil → blanc', () => surImage(s1.seuil(image(2, 1, [[100, 100, 100], [99, 99, 99]]), 100),
  r => compare([r.data[0], r.data[4]], [255, 0])));
test(1, 'miroir : pixel (0, 120) devient noir, (479, 120) blanc', () => surImage(s1.miroir(mire()), r => compare([...px(r, 0, 120), ...px(r, 479, 120)], [0, 0, 0, 255, 255, 255])));
test(1, 'miroir : largeur impaire, le pixel du milieu ne bouge pas', () => surImage(s1.miroir(image(3, 1, [[255, 0, 0], [0, 255, 0], [0, 0, 255]])),
  r => compare([...px(r, 0, 0), ...px(r, 1, 0), ...px(r, 2, 0)], [0, 0, 255, 0, 255, 0, 255, 0, 0])));
test(1, 'pixeliser(2) sur 3 × 3 : moyenne des blocs, blocs du bord incomplets', () => {
  const v = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const g = 10 * x + 100 * y; v.push([g, g, g]); }
  return surImage(s1.pixeliser(image(3, 3, v), 2), r => compare([px(r, 0, 0)[0], px(r, 1, 1)[0], px(r, 2, 0)[0], px(r, 0, 2)[0], px(r, 2, 2)[0]], [55, 55, 70, 205, 220], 1));
});
test(1, 'niveau(150, 2)', () => compare(s1.niveau(150, 2), 170));
test(1, 'niveau(c, 2) : toujours 0, 85, 170 ou 255, et jamais décroissant', () => {
  if (s1.niveau(0, 2) === null || s1.niveau(0, 2) === undefined) return null;
  const v = Array.from({ length: 256 }, (_, c) => s1.niveau(c, 2));
  const hors = v.filter(x => ![0, 85, 170, 255].includes(x)).length, descentes = v.filter((x, c) => c > 0 && x < v[c - 1]).length;
  return verifie(hors === 0 && descentes === 0 && v[0] === 0 && v[255] === 255, `${hors} valeur(s) hors niveaux, ${descentes} descente(s), 0 → ${v[0]}, 255 → ${v[255]}`, '0 hors niveaux, 0 descente, 0 → 0, 255 → 255');
});
test(1, 'niveau(c, 1) : 127 → 0 et 128 → 255', () => { const a = s1.niveau(127, 1); return a === null ? null : compare([a, s1.niveau(128, 1)], [0, 255]); });
test(1, 'niveau(c, 8) ne change rien : 0, 100, 255', () => { const a = s1.niveau(0, 8); return a === null ? null : compare([a, s1.niveau(100, 8), s1.niveau(255, 8)], [0, 100, 255]); });
test(1, 'posteriser(2) : l’orange (255, 128, 0)', () => surImage(s1.posteriser(mire(), 2), r => compare(px(r, 30, 200), [255, 170, 0])));
test(1, 'posteriser(1) : le dégradé est coupé au milieu', () => surImage(s1.posteriser(mire(), 1), r => compare([px(r, 200, 10)[0], px(r, 300, 10)[0]], [0, 255])));
test(1, 'difference(mire, négatif, 1) : pixel (120, 80)', () => {
  const n = mire();
  for (let i = 0; i < n.data.length; i += 4) for (let c = 0; c < 3; c++) n.data[i + c] = 255 - n.data[i + c];
  return surImage(s1.difference(mire(), n, 1), r => compare([...px(r, 120, 80), r.data[3]], [127, 127, 127, 255]));
});
test(1, 'difference : gain 3, les écarts trop grands plafonnent à 255', () => surImage(s1.difference(image(1, 1, [[0, 0, 0]]), image(1, 1, [[100, 50, 10]]), 3),
  r => compare(px(r, 0, 0), [255, 150, 30])));
test(1, 'difference : l’ordre des images ne compte pas (valeur absolue)', () => surImage(s1.difference(image(1, 1, [[100, 50, 10]]), image(1, 1, [[0, 0, 0]]), 1),
  r => compare(px(r, 0, 0), [100, 50, 10])));
test(1, 'bonus · tramer(1) sur un gris 128 : que du noir et du blanc, moitié-moitié', () => surImage(s1.tramer(unie(8, 8, [128, 128, 128]), 1), r => {
  const v = canal(r), autres = v.filter(x => x !== 0 && x !== 255).length, moy = Math.round(somme(v) / v.length);
  return verifie(autres === 0 && Math.abs(moy - 128) <= 16, `${autres} autre(s) valeur(s), moyenne ${moy}`, '0 autre valeur, moyenne 128 ± 16');
}));
test(1, 'bonus · psnr(mire, mire) : images identiques', () => compare(s1.psnr(mire(), mire()), Infinity));
test(1, 'bonus · psnr : écart de 10 partout → 28,13 dB', () => compare(s1.psnr(image(1, 1, [[0, 0, 0]]), image(1, 1, [[10, 10, 10]])), 28.13, 0.01));

// --- S2 · Couleur ------------------------------------------------------------
test(2, 'luminance(255, 255, 0) : le jaune', () => compare(Math.round(s2.luminance(255, 255, 0) ?? NaN) || null, 226));
test(2, 'luminance du rouge, du vert et du bleu purs', () => {
  const r = s2.luminance(255, 0, 0);
  return r === null || r === undefined ? null : compare([r, s2.luminance(0, 255, 0), s2.luminance(0, 0, 255)].map(Math.round), [76, 150, 29]);
});
test(2, 'grisLuminance : le magenta', () => surImage(s2.grisLuminance(mire()), r => compare(px(r, 270, 120), [105, 105, 105], 1)));
test(2, 'grisLuminance : les huit barres de la mire', () => surImage(s2.grisLuminance(mire()), r => compare([0, 1, 2, 3, 4, 5, 6, 7].map(k => px(r, 30 + 60 * k, 120)[0]), [255, 226, 179, 150, 105, 76, 29, 0], 1)));
test(2, 'histogramme : nombre total de pixels', () => surImage(s2.histogramme(mire()), h => compare(somme([...h]), 480 * 270)));
test(2, 'histogramme : 256 cases, chaque pixel dans la case de sa luminance', () => surImage(s2.histogramme(image(2, 2, [[0, 0, 0], [255, 255, 255], [255, 255, 255], [255, 0, 0]])),
  h => compare([h.length, h[0], h[76], h[255]], [256, 1, 1, 2])));
test(2, 'etirerContraste : 50, 75, 100 deviennent 0, 128, 255', () => surImage(s2.etirerContraste(image(3, 1, [[50, 50, 50], [75, 75, 75], [100, 100, 100]])),
  r => compare(canal(r), [0, 128, 255], 1)));
test(2, 'rgbVersHsv(255, 0, 0)', () => compare(s2.rgbVersHsv(255, 0, 0), [0, 1, 1], 0.01));
test(2, 'rgbVersHsv(0, 255, 255)', () => compare(s2.rgbVersHsv(0, 255, 255), [180, 1, 1], 0.01));
test(2, 'rgbVersHsv(255, 0, 128) : teinte négative ramenée entre 0 et 360', () => compare(s2.rgbVersHsv(255, 0, 128), [329.9, 1, 1], 0.1));
test(2, 'rgbVersHsv(128, 128, 128) : un gris n’a pas de saturation', () => surImage(s2.rgbVersHsv(128, 128, 128), t => compare([t[1], t[2]], [0, 0.502], 0.005)));
test(2, 'ecartTeinte(350, 10)', () => compare(s2.ecartTeinte(350, 10), 20));
test(2, 'ecartTeinte : (10, 350), (90, 100), (0, 180)', () => { const a = s2.ecartTeinte(10, 350); return a === null ? null : compare([a, s2.ecartTeinte(90, 100), s2.ecartTeinte(0, 180)], [20, 10, 180]); });
test(2, 'garderTeinte(20, 25) : rouge gardé, bleu en gris', () => surImage(s2.garderTeinte(mire(), 20, 25),
  r => compare([...px(r, 330, 120), ...px(r, 390, 120)], [255, 0, 0, 29, 29, 29], 1)));
test(2, 'garderTeinte(0, 25) : un rouge peu saturé passe en gris', () => surImage(s2.garderTeinte(image(1, 1, [[140, 120, 120]]), 0, 25),
  r => compare(px(r, 0, 0), [126, 126, 126], 1)));
const pVert = { teinte: 120, tolerance: 30, satMin: 0.25, valMin: 0.15 };
test(2, 'masqueFondVert : la barre verte est du fond, la cyan non', () => surImage(s2.masqueFondVert(mire(), pVert),
  m => compare([m[120 * 480 + 210], m[120 * 480 + 270], m[120 * 480 + 150]], [0, 255, 255])));
test(2, 'masqueFondVert : un octet par pixel ; un vert trop sombre n’est pas du fond', () => surImage(s2.masqueFondVert(image(2, 1, [[0, 30, 0], [40, 200, 40]]), pVert),
  m => compare([m.length, m[0], m[1]], [2, 255, 0])));
test(2, 'bonus · egaliser : le plus clair devient blanc', () => surImage(s2.egaliser(image(2, 1, [[50, 50, 50], [100, 100, 100]])),
  r => compare(canal(r), [128, 255], 1)));
test(2, 'bonus · balanceBlancs : un gris reste gris', () => surImage(s2.balanceBlancs(image(2, 1, [[200, 100, 50], [100, 50, 25]])),
  r => compare(px(r, 0, 0), [117, 117, 117], 1)));
test(2, 'bonus · teinteDuFond : entre 350° et 10°, c’est 0°', () => {
  const img = new ImageData(2, 2);
  for (let i = 0; i < 16; i += 4) { const k = (i / 4) % 2; img.data.set(k ? [255, 0, 43, 255] : [255, 43, 0, 255], i); }
  return surImage(s2.teinteDuFond(img), t => compare(Math.min(t, 360 - t), 0, 1));
});

// --- S3 · Filtres --------------------------------------------------------------
test(3, 'noyauMoyen(1) : 9 coefficients égaux à 1/9', () => surImage(s3.noyauMoyen(1), k => compare([k.taille, k.valeurs.length, Math.min(...k.valeurs), Math.max(...k.valeurs)], [3, 9, 1 / 9, 1 / 9], 0.001)));
test(3, 'noyauMoyen(2) : taille 5, somme 1', () => surImage(s3.noyauMoyen(2), k => compare([k.taille, k.valeurs.length, somme([...k.valeurs])], [5, 25, 1], 0.001)));
test(3, 'convoluer(noyau moyen) garde une zone unie, alpha à 255', () => surImageOpaque(s3.convoluer(mire(), moyen3), r => compare(px(r, 30, 120), [255, 255, 255], 1)));
test(3, 'convoluer(noyau moyen 1) : bord blanc / jaune', () => surImage(s3.convoluer(mire(), moyen3), r => compare(px(r, 59, 120), [255, 255, 170], 1)));
test(3, 'convoluer : on ne relit pas un pixel déjà modifié', () => {
  const img = unie(5, 3, [0, 0, 0]); img.data.set([90, 90, 90], (1 * 5 + 2) * 4);   // un point gris loin des bords
  return surImage(s3.convoluer(img, moyen3), r => compare([px(r, 2, 1)[0], px(r, 3, 1)[0]], [10, 10], 1));
});
test(3, 'convoluer : au bord, on lit le pixel du bord (pas du noir)', () => surImage(s3.convoluer(unie(3, 2, [200, 200, 200]), moyen3), r => compare([px(r, 0, 0)[0], px(r, 2, 1)[0]], [200, 200], 1)));
test(3, 'noyauGaussien(1) : taille 7 (rayon 3σ), somme 1', () => surImage(s3.noyauGaussien(1), k => compare([k.taille, +somme([...k.valeurs]).toFixed(3)], [7, 1])));
test(3, 'noyauGaussien(1) : 0,159 au centre, symétrique', () => surImage(s3.noyauGaussien(1), k => compare([k.valeurs[24], k.valeurs[0] - k.valeurs[48], k.valeurs[3] - k.valeurs[21]], [0.159, 0, 0], 0.002)));
test(3, 'noyauNettete : somme 1, 5 au centre', () => surImage(s3.noyauNettete(), k => compare([k.taille, k.valeurs[4], somme([...k.valeurs])], [3, 5, 1])));
test(3, 'sobel : 0 dans une barre, 116 au bord blanc / jaune, alpha à 255', () => surImageOpaque(s3.sobel(mire()), r => compare([px(r, 30, 120)[0], px(r, 59, 120)[0]], [0, 116], 1)));
test(3, 'sobel : un bord horizontal compte aussi (gy)', () => surImage(s3.sobel(mire()), r => compare(px(r, 30, 89)[0], 255)));
test(3, 'bruiter(img, 50, 0) : proportion nulle, rien ne change', () => surImage(s3.bruiter(unie(10, 10, [100, 100, 100]), 50, 0), r => compare(maxi(canal(r).map(v => Math.abs(v - 100))), 0)));
test(3, 'bruiter(img, 20, 1) : écarts entre −20 et 20, le même sur R, V, B', () => surImage(s3.bruiter(unie(20, 20, [100, 100, 100]), 20, 1), r => {
  const R = canal(r, 0), V = canal(r, 1), B = canal(r, 2);
  const ecart = maxi(R.map(v => Math.abs(v - 100))), changes = R.filter(v => v !== 100).length;
  const memes = R.every((v, k) => Math.abs(v - V[k]) <= 1 && Math.abs(v - B[k]) <= 1);
  return verifie(ecart <= 20 && changes > 100 && memes, `écart max ${ecart}, ${changes} pixels changés sur 400, ${memes ? 'mêmes écarts' : 'écarts différents'} sur R, V, B`, 'écart ≤ 20, la plupart des pixels changés, mêmes écarts');
}));
test(3, 'median(1) efface un pixel isolé, alpha à 255', () => {
  const img = unie(3, 3, [0, 0, 0]); img.data.set([255, 255, 255], 16);
  return surImageOpaque(s3.median(img, 1), r => compare(px(r, 1, 1), [0, 0, 0]));
});
test(3, 'median(1) garde un bord net (contrairement au flou)', () => {
  const v = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) v.push(x < 2 ? [0, 0, 0] : [255, 255, 255]);
  return surImage(s3.median(image(4, 3, v), 1), r => compare([0, 1, 2, 3].map(x => px(r, x, 1)[0]), [0, 0, 255, 255]));
});
test(3, 'median(1) : les valeurs sont triées comme des nombres (10 après 9)', () => {
  const v = [2, 9, 10, 30, 100, 5, 7, 8, 200].map(g => [g, g, g]);
  return surImage(s3.median(image(3, 3, v), 1), r => compare(px(r, 1, 1)[0], 9));
});
test(3, 'noyauGaussien1D(1) : 7 coefficients, somme 1, 0,399 au centre', () => surImage(s3.noyauGaussien1D(1), k => compare([k.taille, somme([...k.valeurs]), k.valeurs[3]], [7, 1, 0.399], 0.002)));
test(3, 'séparable = non séparable (gaussien σ = 1), bords vertical et horizontal', () => {
  const k2 = s3.noyauGaussien(1), k1 = s3.noyauGaussien1D(1);
  if (!k2 || !k1) return null;
  const a = s3.convoluer(mire(), k2), b = s3.convoluerSeparable(mire(), k1);
  return a && surImageOpaque(b, b => compare([...px(b, 59, 120), ...px(b, 30, 89)], [...px(a, 59, 120), ...px(a, 30, 89)], 1));
});
test(3, 'flouMasque : un masque plein reste plein, même au bord', () => surImage(s3.flouMasque(new Uint8ClampedArray(6).fill(255), 3, 2, 1), m => compare(Math.min(...m), 255)));
test(3, 'flouMasque : bord 0 / 255 au milieu du masque', () => surImage(s3.flouMasque(new Uint8ClampedArray([0, 0, 255, 255]), 4, 1, 1), m => compare([m[1], m[2]], [85, 170], 1)));
test(3, 'flouMasque : un point au centre de 3 × 3 vaut 255 / 9 (deux passes)', () => {
  const m = new Uint8ClampedArray(9); m[4] = 255;
  return surImage(s3.flouMasque(m, 3, 3, 1), r => compare([r.length, r[4]], [9, 28], 1));
});
test(3, 'bonus · flouRapide = convoluer(noyau moyen 3)', () => {
  const k = s3.noyauMoyen(3);
  if (!k) return null;
  const a = s3.convoluer(mire(), k), b = s3.flouRapide(mire(), 3);
  return a && surImageOpaque(b, r => compare([...px(r, 59, 120), ...px(r, 30, 89), ...px(r, 0, 0)], [...px(a, 59, 120), ...px(a, 30, 89), ...px(a, 0, 0)], 1));
});
test(3, 'bonus · bilateral : une zone unie ne change pas, le bord blanc / jaune reste net', () => surImageOpaque(s3.bilateral(mire(), 2, 25), r => {
  const uni = px(r, 30, 120), bord = px(r, 59, 120)[2];
  return verifie(egal(uni, [255, 255, 255], 1) && bord >= 230, `zone unie ${fmt(uni)}, bleu au bord ${bord}`, 'zone unie [255, 255, 255], bleu au bord ≥ 230 (le flou moyen donne 170)');
}));
test(3, 'bonus · effetBD : 4 niveaux par canal, contours en noir', () => surImageOpaque(s3.effetBD(mire()), r => {
  const niveaux = new Set(canal(r, 0)); niveaux.delete(0);
  const noirs = canal(r, 0).filter((v, k) => v === 0 && r.data[k * 4 + 1] === 0 && r.data[k * 4 + 2] === 0).length;
  return verifie(niveaux.size <= 4 && noirs > 0, `${niveaux.size} niveau(x) de rouge hors noir, ${noirs} pixels noirs`, 'au plus 4 niveaux hors noir, des pixels noirs');
}));

// --- S4 · Détourage et composition ----------------------------------------------
test(4, 'masqueDifference : image identique au fond', () => surImage(s4.masqueDifference(mire(), mire(), 30), m => compare([m.length, maxi(m)], [480 * 270, 0])));
test(4, 'masqueDifference : seuil strict, écarts additionnés sur R, V, B', () => {
  const a = image(3, 1, [[100, 100, 100], [100, 100, 100], [100, 100, 100]]);
  const b = image(3, 1, [[110, 110, 110], [111, 110, 110], [131, 100, 100]]);
  return surImage(s4.masqueDifference(a, b, 30), m => compare([...m], [0, 255, 255]));
});
test(4, 'eroder(1) : un carré 3 × 3 devient un seul point', () => {
  const m = new Uint8ClampedArray(25); for (const p of [6, 7, 8, 11, 12, 13, 16, 17, 18]) m[p] = 255;
  return surImage(s4.eroder(m, 5, 5, 1), e => compare([e.reduce((s, v) => s + (v === 255), 0), e[12]], [1, 255]));
});
test(4, 'eroder(1) : un point isolé disparaît', () => {
  const m = new Uint8ClampedArray(25); m[12] = 255;
  return surImage(s4.eroder(m, 5, 5, 1), e => compare(maxi(e), 0));
});
test(4, 'eroder : un masque plein reste plein (le bord recopie le bord)', () => surImage(s4.eroder(new Uint8ClampedArray(12).fill(255), 4, 3, 1), e => compare(Math.min(...e), 255)));
test(4, 'dilater(1) : un point devient un carré 3 × 3', () => {
  const m = new Uint8ClampedArray(25); m[12] = 255;
  return surImage(s4.dilater(m, 5, 5, 1), d => compare([d.reduce((s, v) => s + (v === 255), 0), d[6], d[0]], [9, 255, 0]));
});
test(4, 'dilater(2) : un point devient un carré 5 × 5, sans toucher l’original', () => {
  const m = new Uint8ClampedArray(49); m[24] = 255;
  return surImage(s4.dilater(m, 7, 7, 2), d => compare([d.reduce((s, v) => s + (v === 255), 0), d[8], d[0], m.reduce((s, v) => s + (v === 255), 0)], [25, 255, 0, 1]));
});
test(4, 'masqueModele : taille différente, pixel le plus proche', () => {
  const conf = { data: new Float32Array([0, 1, 0.5, 0]), width: 2, height: 2 };
  return surImage(s4.masqueModele(conf, 4, 4), m => compare([m[0], m[3], m[8], m[15]], [0, 255, 128, 0], 1));
});
test(4, 'masqueModele : image non carrée (largeur ≠ hauteur)', () => {
  const conf = { data: new Float32Array([0, 1]), width: 2, height: 1 };
  return surImage(s4.masqueModele(conf, 2, 4), m => compare([...m], [0, 255, 0, 255, 0, 255, 0, 255], 1));
});
test(4, 'composer : moitié personne, moitié décor', () => {
  const p = image(1, 1, [[200, 100, 0]]), f = image(1, 1, [[0, 100, 200]]);
  return surImage(s4.composer(p, new Uint8ClampedArray([128]), f), r => compare(px(r, 0, 0), [100, 100, 100], 2));
});
test(4, 'composer : masque 0 → décor, 255 → personne', () => {
  const p = image(2, 1, [[200, 100, 0], [200, 100, 0]]), f = image(2, 1, [[0, 50, 250], [0, 50, 250]]);
  return surImage(s4.composer(p, new Uint8ClampedArray([0, 255]), f), r => compare([...px(r, 0, 0), ...px(r, 1, 0), r.data[3]], [0, 50, 250, 200, 100, 0, 255]));
});
test(4, 'composer : ne modifie ni la personne ni le décor', () => {
  const p = image(1, 1, [[200, 100, 0]]), f = image(1, 1, [[0, 100, 200]]);
  return surImage(s4.composer(p, new Uint8ClampedArray([255]), f), () => compare([...px(p, 0, 0), ...px(f, 0, 0)], [200, 100, 0, 0, 100, 200]));
});
test(4, 'bonus · majFond : seul le fond bouge', () => {
  const fond = image(2, 1, [[0, 0, 0], [0, 0, 0]]), img = image(2, 1, [[100, 100, 100], [100, 100, 100]]);
  return surImage(s4.majFond(fond, img, new Uint8ClampedArray([0, 255]), 0.5), r => compare([r.data[0], r.data[4]], [50, 0]));
});
test(4, 'bonus · garderPlusGrand', () => {
  const m = new Uint8ClampedArray([255, 0, 255, 255, 0, 0, 255, 255]);
  return surImage(s4.garderPlusGrand(m, 4, 2), r => compare([...r], [0, 0, 255, 255, 0, 0, 255, 255]));
});

// --- TP noté (S7) : seulement avec le tp.js de l'archive du TP --------------------
const tp = await import('./tp.js').catch(e => {
  test(7, 'js/tp.js se charge', () => verifie(false, e.message, 'pas d’erreur de syntaxe'));
  return null;
});
if (tp?.sepia) {
  test(7, 'sepia : (100, 150, 200), alpha à 255', () => {
    const img = new ImageData(1, 1); img.data.set([100, 150, 200, 255]);
    return surImage(tp.sepia(img), r => compare([...r.data], [192, 171, 134, 255], 1));
  });
  test(7, 'sepia : le blanc, borné à 255', () => {
    const img = new ImageData(1, 1); img.data.set([255, 255, 255, 255]);
    return surImage(tp.sepia(img), r => compare(px(r, 0, 0), [255, 255, 239], 1));
  });
  test(7, 'noyauFlouMouvement(2) : la ligne du milieu', () => {
    const k = tp.noyauFlouMouvement(2);
    return k && compare([k.taille, ...[0, 10, 12, 14, 24].map(i => +k.valeurs[i].toFixed(2))], [5, 0, 0.2, 0.2, 0.2, 0]);
  });
  test(7, 'contour : un point devient un carré 7 × 7 évidé', () => {
    const m = new Uint8ClampedArray(81); m[40] = 255;
    return surImage(tp.contour(m, 9, 9), r => compare([r.reduce((a, v) => a + (v >= 128), 0), r[40], r[0]], [48, 0, 0]));
  });
}

// --- Affichage -----------------------------------------------------------------
const corps = document.getElementById('resultats');
const parSeance = new Map();
let ok = 0, codes = 0;
for (const [s, nom, f] of T) {
  let r;
  try { r = f(); } catch (e) { r = { ok: false, obtenu: `erreur : ${e.message}`, attendu: '' }; }
  const tr = document.createElement('tr');
  const etat = r === null || r === undefined ? 'à coder' : r.ok ? 'réussi' : 'échec';
  if (r) codes++;
  if (r?.ok) ok++;
  const b = parSeance.get(s) ?? { ok: 0, n: 0 }; b.n++; if (r?.ok) b.ok++; parSeance.set(s, b);
  tr.className = etat === 'réussi' ? 'ok' : etat === 'échec' ? 'ko' : 'todo';
  for (const v of [`S${s}`, nom, etat, r?.obtenu ?? '', r?.attendu ?? '']) {
    const td = document.createElement('td'); td.textContent = v; tr.append(td);
  }
  corps.append(tr);
}
const detail = [...parSeance].map(([s, b]) => `S${s} ${b.ok}/${b.n}`).join(' · ');
document.getElementById('bilan').textContent = `${ok} réussis sur ${T.length} · ${T.length - codes} à coder   (${detail})`;
