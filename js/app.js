// app.js : l'application « Fond virtuel » (fourni, à ne pas modifier)
//
// À chaque image :
//   1. on lit la source (mire, vidéo, webcam…) en W x H pixels ;
//      (avec, si on le choisit, un éclairage difficile simulé : S2) ;
//   2. on applique les traitements choisis (S1 à S3) ;
//   3. si un masque est choisi (S2, S4), on détoure la personne ;
//   4. on calcule le décor (S3, S5, S6) et on compose (S4) ;
//   5. (TP noté) on applique les briques de tp.js ;
//   6. on affiche la vue choisie (résultat, source, masque, différences JPEG).
// Les fonctions à écrire sont dans s1_pixels.js … s4_detourage.js, shaders/ et s6_scene3d.js.

import { W, H, K, Sources, imageDepuisFichier } from './sources.js';
import * as outils from './outils.js';
import * as s1 from './s1_pixels.js';
import * as s2 from './s2_couleur.js';
import * as s3 from './s3_filtres.js';
import * as s4 from './s4_detourage.js';
import { ShaderCanvas } from './shadercanvas.js';

const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const coche = id => $(id).checked;
const choix = id => $(id).value;
// Curseur exprimé en pixels de l'image 480 x 270 : à une résolution plus grande (menu
// « Résolution »), on l'agrandit d'autant, pour garder le même effet à l'écran.
const px = id => Math.round(val(id) * K);

// Tous les fichiers sont chargés : on retire le message « n'a pas démarré » de index.html.
$('demarrage')?.remove();

// --- Canvas -----------------------------------------------------------------
const sortie = $('sortie');
sortie.width = W; sortie.height = H;
const ctx = sortie.getContext('2d', { willReadFrequently: true });

// La source telle que lue, SANS l'éclairage simulé : c'est elle que lisent le modèle d'IA,
// iChannel0 (shaders) et l'écran de la scène 3D.
const travail = document.createElement('canvas');
travail.width = W; travail.height = H;
const ctxT = travail.getContext('2d', { willReadFrequently: true });

const toileDecor = document.createElement('canvas');       // pour lire les pixels du décor
toileDecor.width = W; toileDecor.height = H;
const ctxD = toileDecor.getContext('2d', { willReadFrequently: true });

const sources = new Sources();
const etat = {
  fond: null,          // fond capturé (S4)
  precedente: null,    // image précédente, pour le masque « mouvement » (S4)
  diffJpeg: null,      // image des différences (S1)
  imageDecor: null,    // image de décor choisie
  shader: null,        // ShaderCanvas (S5)
  scene3d: null,       // scène Three.js (S6)
  segmenteur: null,    // module d'IA (S4)
  fichierShader: null, // fichier .frag compilé dans etat.shader (S5, TP)
  tp: null,            // le module tp.js, s'il contient le TP (S7)
  souris: [0, 0, 0, 0], // iMouse comme sur ShaderToy : [x, y, x du clic, y du clic], origine en bas à gauche
};

// --- Messages et fonctions à coder ------------------------------------------
const aCoder = new Map();    // nom de fonction -> séance, pour le cadre « Fonctions à coder »
const erreurs = new Map();   // messages affichés sous l'image (erreurs et infos), rangés par clé
const clesFonctions = new Set();   // clés des messages d'erreur des fonctions d'étudiant

function message(texte, type = 'erreur', cle = texte) {
  erreurs.set(cle, { texte, type });
  afficherMessages();
}
function effacer(cle) { if (erreurs.delete(cle)) afficherMessages(); }
function afficherMessages() {
  $('messages').innerHTML = '';
  for (const { texte, type } of erreurs.values()) {
    const d = document.createElement('div');
    d.className = 'msg' + (type === 'info' ? ' info' : '');
    d.textContent = texte;
    $('messages').append(d);
  }
}

// Appelle une fonction d'étudiant en se protégeant de ses erreurs.
// Si elle renvoie null (ou rien), on la note « à coder ».
// Si elle lève une erreur, on affiche le message et on continue sans elle.
function appel(seance, nom, fn, ...args) {
  try {
    const r = typeof fn === 'function' ? fn(...args) : null;
    if (r === null || r === undefined) { aCoder.set(nom, seance); return null; }
    aCoder.delete(nom);
    effacer(nom);
    return r;
  } catch (e) {
    aCoder.delete(nom);           // elle est écrite, mais elle plante : ce n'est plus « à coder »
    clesFonctions.add(nom);
    message(`${nom} : ${e.message}`, 'erreur', nom);
    return null;
  }
}

// Comme appel, mais vérifie aussi la forme du résultat. Une erreur de type (return img.data
// au lieu de return img, masque de mauvaise taille…) donne un message clair au lieu de figer l'appli.
const FORMES = {
  image: r => r instanceof ImageData && r.width === W && r.height === H,
  masque: r => !(r instanceof ImageData) && r.length === W * H && typeof r[0] === 'number',
  noyau: r => Number.isInteger(r.taille) && r.valeurs?.length === r.taille * r.taille,
  noyau1D: r => Number.isInteger(r.taille) && r.valeurs?.length === r.taille,
};
const ATTENDU = {
  image: `une ImageData de ${W} × ${H}`,
  masque: `un masque de ${W} × ${H} = ${W * H} cases (un octet par pixel)`,
  noyau: 'un noyau { taille, valeurs } avec taille × taille valeurs',
  noyau1D: 'un noyau 1D { taille, valeurs } avec taille valeurs',
};
function decrire(r) {
  if (r instanceof ImageData) return `une ImageData de ${r.width} × ${r.height}`;
  if (typeof r === 'object' && r.length !== undefined) return `${r.constructor?.name ?? 'tableau'} de ${r.length} cases`;
  return typeof r === 'object' ? r.constructor?.name ?? 'objet' : typeof r;
}
function appelForme(forme, seance, nom, fn, ...args) {
  const r = appel(seance, nom, fn, ...args);
  if (r === null || FORMES[forme](r)) return r;
  clesFonctions.add(nom);
  message(`${nom} doit renvoyer ${ATTENDU[forme]} ; reçu : ${decrire(r)}`, 'erreur', nom);
  return null;
}
const appelImage = (...a) => appelForme('image', ...a);
const appelMasque = (...a) => appelForme('masque', ...a);

let listePrecedente = '';
function afficherACoder() {
  const tout = [...aCoder].sort((a, b) => a[1] - b[1]);
  const ici = seance === 'tout' ? tout : tout.filter(([, s]) => String(s) === seance);
  const items = ici.map(([n, s]) => `S${s} · ${n}`);
  // on ne signale que les séances précédentes : les suivantes viendront en leur temps
  const avant = seance === 'tout' ? 0 : tout.filter(([, s]) => s < Number(seance)).length;
  if (!items.length) items.push('aucune');
  if (avant) items.push(`+ ${avant} des séances précédentes (onglet Tout)`);
  const texte = items.join('|');
  if (texte === listePrecedente) return;
  listePrecedente = texte;
  $('aCoder').innerHTML = '';
  for (const t of items) {
    const li = document.createElement('li'); li.textContent = t; $('aCoder').append(li);
  }
}

// --- Étape 2 : les traitements S1 à S3 -------------------------------------
let tempsConv = 0;

function traiter(img) {
  const bruit = val('bruit');
  // amplitude 60, proportion = curseur Bruit (TD3, 3.1)
  if (bruit > 0) img = appelImage(3, 'bruiter', s3.bruiter, img, 60, bruit / 100) ?? img;

  switch (choix('filtre')) {
    case 'negatif': img = appelImage(1, 'negatif', s1.negatif, img) ?? img; break;
    case 'grisMoyenne': img = appelImage(1, 'grisMoyenne', s1.grisMoyenne, img) ?? img; break;
    case 'grisLuminance': img = appelImage(2, 'grisLuminance', s2.grisLuminance, img) ?? img; break;
    case 'seuil': img = appelImage(1, 'seuil', s1.seuil, img, val('seuilVal')) ?? img; break;
    case 'miroir': img = appelImage(1, 'miroir', s1.miroir, img) ?? img; break;
  }

  if (val('pixel') > 1) img = appelImage(1, 'pixeliser', s1.pixeliser, img, px('pixel')) ?? img;
  if (val('bits') < 8) {
    img = coche('tramage')
      ? appelImage(1, 'tramer (bonus)', s1.tramer, img, val('bits')) ?? img
      : appelImage(1, 'posteriser', s1.posteriser, img, val('bits')) ?? img;
  }

  if (coche('balance')) img = appelImage(2, 'balanceBlancs (bonus)', s2.balanceBlancs, img) ?? img;
  if (coche('contraste')) img = appelImage(2, 'etirerContraste', s2.etirerContraste, img) ?? img;
  if (coche('egaliser')) img = appelImage(2, 'egaliser (bonus)', s2.egaliser, img) ?? img;
  if (coche('teinteOn')) img = appelImage(2, 'garderTeinte', s2.garderTeinte, img, val('teinte'), val('tolTeinte')) ?? img;

  const conv = choix('conv');
  if (conv !== 'aucun') {
    const r = px('rayon'), sep = coche('separable');
    const debut = performance.now();
    let res = null, lent = false;
    // un grand noyau non séparable en 960 ou 1280 prendrait plusieurs secondes par image
    const tropLent = k => !sep && k.taille ** 2 * W * H > 1e8;
    if (conv === 'moyen') {
      const k = sep ? appelForme('noyau1D', 3, 'noyauMoyen1D', s3.noyauMoyen1D, r) : appelForme('noyau', 3, 'noyauMoyen', s3.noyauMoyen, r);
      if (k && tropLent(k)) lent = true;
      else if (k) res = sep ? appelImage(3, 'convoluerSeparable', s3.convoluerSeparable, img, k) : appelImage(3, 'convoluer', s3.convoluer, img, k);
    } else if (conv === 'gaussien') {
      const sigma = r / 2;                     // σ = rayon / 2 (TD3, 1.3)
      const k = sep ? appelForme('noyau1D', 3, 'noyauGaussien1D', s3.noyauGaussien1D, sigma) : appelForme('noyau', 3, 'noyauGaussien', s3.noyauGaussien, sigma);
      if (k && tropLent(k)) lent = true;
      else if (k) res = sep ? appelImage(3, 'convoluerSeparable', s3.convoluerSeparable, img, k) : appelImage(3, 'convoluer', s3.convoluer, img, k);
    } else if (conv === 'nettete') {
      const k = appelForme('noyau', 3, 'noyauNettete', s3.noyauNettete);
      if (k) res = appelImage(3, 'convoluer', s3.convoluer, img, k);
    } else if (conv === 'sobel') {
      res = appelImage(3, 'sobel', s3.sobel, img);
    } else if (conv === 'median') {        // le médian est lent : rayon limité à 3 (en 480 x 270)
      res = appelImage(3, 'median', s3.median, img, Math.min(r, Math.round(3 * K)));
    } else if (conv === 'moyenRapide') {
      res = appelImage(3, 'flouRapide (bonus)', s3.flouRapide, img, r);
    } else if (conv === 'bilateral') {     // rayon limité à 4, écart de couleur σ = 25
      res = appelImage(3, 'bilateral (bonus)', s3.bilateral, img, Math.min(r, Math.round(4 * K)), 25);
    } else if (conv === 'bd') {
      res = appelImage(3, 'effetBD (bonus)', s3.effetBD, img);
    }
    const dt = performance.now() - debut;
    tempsConv = tempsConv ? tempsConv * 0.9 + dt * 0.1 : dt;
    $('convInfo').textContent = lent ? 'noyau trop lent à cette résolution : cochez « filtre séparable »'
      : res ? `temps du filtre : ${tempsConv.toFixed(1)} ms par image` : '';
    if (res) img = res;
  } else {
    $('convInfo').textContent = '';
  }
  return img;
}

// --- Étape 3 : le masque (S2, S4) ---------------------------------------------
function calculerMasque(src) {
  const mode = choix('masque');
  if (mode !== 'vert') $('masqueInfo').textContent = '';
  if (mode === 'aucun') return null;
  let m = null;
  const tol = val('tolerance');

  if (mode === 'vert') {
    let teinte = 120;
    if (coche('teinteAuto')) {
      const t = appel(2, 'teinteDuFond (bonus)', s2.teinteDuFond, src);
      if (t !== null) teinte = t;
    }
    $('masqueInfo').textContent = `teinte du fond : ${Math.round(teinte)}°`;
    m = appelMasque(2, 'masqueFondVert', s2.masqueFondVert, src, { teinte, tolerance: tol, satMin: 0.25, valMin: 0.15 });
  } else if (mode === 'difference') {
    if (!etat.fond) { message('Cliquez sur « Capturer le fond » quand personne n\'est dans l\'image.', 'info', 'fond'); return null; }
    effacer('fond');
    // le curseur donne un écart moyen par canal : seuil = 3 x curseur (TD4)
    m = appelMasque(4, 'masqueDifference', s4.masqueDifference, src, etat.fond, tol * 3);
    if (m && coche('fondAdaptatif')) {
      const f = appelImage(4, 'majFond (bonus)', s4.majFond, etat.fond, src, m, 0.05);
      if (f) etat.fond = f;
    }
  } else if (mode === 'mouvement') {
    const prec = etat.precedente;
    etat.precedente = outils.copier(src);
    if (!prec) return null;
    m = appelMasque(4, 'masqueDifference', s4.masqueDifference, src, prec, tol * 3);
  } else if (mode === 'ia') {
    if (!etat.segmenteur?.pret()) { chargerIA(); return null; }
    let conf;
    try { conf = etat.segmenteur.segmenter(travail); }
    catch (e) { message(`Modèle d'IA : ${e.message}`, 'erreur', 'ia'); return null; }
    m = appelMasque(4, 'masqueModele', s4.masqueModele, conf, W, H);
  }
  if (!m) return null;

  const r = px('ouverture');
  if (r > 0) {                    // Nettoyage = ouverture : éroder puis dilater (enlève les points isolés)
    const e = appelMasque(4, 'eroder', s4.eroder, m, W, H, r);
    const d = e && appelMasque(4, 'dilater', s4.dilater, e, W, H, r);
    if (d) m = d;
  }
  const f = px('fermeture');
  if (f > 0) {                    // Boucher les trous = fermeture : dilater puis éroder
    const d = appelMasque(4, 'dilater', s4.dilater, m, W, H, f);
    const e = d && appelMasque(4, 'eroder', s4.eroder, d, W, H, f);
    if (e) m = e;
  }
  if (coche('plusGrand')) m = appelMasque(4, 'garderPlusGrand (bonus)', s4.garderPlusGrand, m, W, H) ?? m;
  const a = px('adoucir');
  if (a > 0) m = appelMasque(3, 'flouMasque', s3.flouMasque, m, W, H, a) ?? m;
  return m;
}

let chargementIA = false;
async function chargerIA() {
  if (chargementIA) return;
  chargementIA = true;
  message('Chargement du modèle d\'IA (connexion Internet nécessaire)…', 'info', 'ia');
  try {
    etat.segmenteur = await import('./segmenteur.js');
    await etat.segmenteur.charger();
    effacer('ia');
  } catch (e) {
    message(`Modèle d'IA indisponible : ${e.message}`, 'erreur', 'ia');
  }
}

// --- Étape 4 : le décor (S3, S5, S6) -------------------------------------------
let decorUni = null, couleurUnie = '';   // décor uni gardé tant que la couleur ne change pas

function couleurChoisie() {
  const h = $('couleur').value;
  return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
}

// Copie un canvas (shader, scène 3D) dans une ImageData W x H
function lireToile(toile) {
  ctxD.clearRect(0, 0, W, H);
  ctxD.drawImage(toile, 0, 0, W, H);
  return ctxD.getImageData(0, 0, W, H);
}

function calculerDecor(src, t) {
  switch (choix('decor')) {
    case 'source': return null;
    // on donne une copie : composer ou sepia ne doivent pas abîmer le décor gardé
    case 'image': if (etat.imageDecor) return outils.copier(etat.imageDecor); // sinon : couleur
    // falls through
    case 'couleur': {
      if (couleurUnie !== $('couleur').value) { decorUni = outils.imageUnie(W, H, couleurChoisie()); couleurUnie = $('couleur').value; }
      return outils.copier(decorUni);
    }
    case 'portrait': {
      const k = appelForme('noyau1D', 3, 'noyauGaussien1D', s3.noyauGaussien1D, 5 * K);
      return k ? appelImage(3, 'convoluerSeparable', s3.convoluerSeparable, src, k) : null;
    }
    case 'ciel':
    case 'tp': {
      const fichier = fichierShaderChoisi();
      if (!etat.shader || etat.fichierShader !== fichier) { chargerShader(); return null; }
      return lireToile(etat.shader.rendre(t, travail, etat.souris));
    }
    case 'scene3d': {
      if (!etat.scene3d) { if (!echec3D) chargerScene3D(); return null; }
      // rendre est écrite par les étudiants (TD6) : on la protège comme leurs autres fonctions
      const toile = appel(6, 'rendre (scène 3D)', () => etat.scene3d.rendre(t, travail));
      return toile instanceof HTMLCanvasElement ? lireToile(toile) : null;
    }
  }
  return null;
}

const fichierShaderChoisi = () => choix('decor') === 'tp' ? 'shaders/tp.frag' : 'shaders/ciel.frag';
let chargementShader = false;
async function chargerShader() {
  if (chargementShader) return;
  chargementShader = true;
  const fichier = fichierShaderChoisi();
  try {
    if (!etat.shader) etat.shader = new ShaderCanvas(W, H);
    const rep = await fetch(fichier, { cache: 'no-store' });
    if (!rep.ok) throw new Error(`fichier introuvable (${rep.status})`);
    const code = await rep.text();
    if (etat.fichierShader !== fichier) etat.shader.oublier();   // sinon l'ancien shader resterait affiché
    etat.fichierShader = fichier;
    etat.shader.compiler(code);
    effacer('shader');
  } catch (e) {
    message(`${fichier} :\n${e.message}`, 'erreur', 'shader');
  }
  chargementShader = false;
}

// --- TP noté (S7) : tp.js est vide pendant les TD, remplacé le jour du TP --------
import('./tp.js').then(m => {
  if (!m.sepia) return;
  etat.tp = m;
  document.querySelector('fieldset.tp').hidden = false;
  document.querySelector('#decor option[value="tp"]').hidden = false;
  document.querySelector('#seances [data-seance="7"]').hidden = false;
  choisirSeance('7');
}).catch(e => message(`js/tp.js ne se charge pas : ${e.message} (erreur de syntaxe ? voir la console, F12)`, 'erreur', 'tp'));

function appliquerTP(img, masque) {
  const tp = etat.tp;
  if (coche('tpSepia')) img = appelImage(7, 'sepia', tp.sepia, img) ?? img;
  if (coche('tpFlou')) {
    const k = appelForme('noyau', 7, 'noyauFlouMouvement', tp.noyauFlouMouvement, 6);
    if (k) img = appelImage(3, 'convoluer', s3.convoluer, img, k) ?? img;
  }
  if (coche('tpContour') && masque) {
    const c = appelMasque(7, 'contour', tp.contour, masque, W, H);
    if (c) img = outils.peindre(img, c, [255, 200, 40]);
  }
  return img;
}

// echec3D : creerScene a échoué ; on ne la rappelle pas à chaque image (chaque essai crée
// un contexte WebGL), seulement quand on rechoisit le décor.
let chargement3D = false, echec3D = false;
async function chargerScene3D() {
  if (chargement3D) return;
  chargement3D = true;
  try {
    const mod = await import('./s6_scene3d.js');
    etat.scene3d = appel(6, 'creerScene', mod.creerScene, W, H);
    echec3D = !etat.scene3d;
    effacer('3d');
  } catch (e) {
    echec3D = true;
    message(`Scène 3D indisponible : ${e.message}`, 'erreur', '3d');
  }
  chargement3D = false;
}

// --- La boucle ------------------------------------------------------------------
let derniereSource = null, derniereSortie = null, dernierMasque = null, dernierResultat = null;
let fps = 0, tPrec = performance.now(), tTraitement = 0, compteur = 0;
const NOIR = outils.imageUnie(W, H, [0, 0, 0]);

// Filet de sécurité : une erreur imprévue s'affiche sous l'image au lieu de figer l'appli.
function boucle(maintenant) {
  requestAnimationFrame(boucle);
  try { uneImage(maintenant); effacer('boucle'); }
  catch (e) { console.error(e); message(`Erreur pendant l'affichage : ${e.message} (détails dans la console, F12)`, 'erreur', 'boucle'); }
}

function uneImage(maintenant) {
  const t = maintenant / 1000;
  const debut = performance.now();

  const src = sources.lire(ctxT, t);
  if (!src) return;
  outils.eclairer(src, choix('eclairage'));     // éclairage simulé (S2)

  let img = traiter(outils.copier(src));
  const masque = calculerMasque(src);
  const decor = calculerDecor(src, t);

  let resultat = img;
  if (masque && decor) {
    resultat = appelImage(4, 'composer', s4.composer, img, masque, decor) ?? img;
  } else if (!masque && decor && choix('masque') === 'aucun') {
    resultat = decor;     // sans masque, on montre le décor seul (utile en S5 et S6)
  }

  if (etat.tp) resultat = appliquerTP(resultat, masque);

  let affiche = resultat;
  switch (choix('vue')) {
    case 'source': affiche = src; break;
    case 'masque': affiche = masque ? outils.masqueVersImage(masque, W, H) : NOIR; break;
    case 'diff': affiche = etat.diffJpeg ?? NOIR; break;
  }
  ctx.putImageData(affiche, 0, 0);

  derniereSource = src; derniereSortie = affiche; dernierMasque = masque; dernierResultat = resultat;

  if (++compteur % 4 === 0) {
    outils.dessinerHistogramme($('histo'), appel(2, 'histogramme', s2.histogramme, outils.copier(img)));
    afficherACoder();
  }
  const dt = maintenant - tPrec; tPrec = maintenant;
  if (dt > 0) fps = fps ? fps * 0.95 + (1000 / dt) * 0.05 : 1000 / dt;   // 1re image : dt peut être négatif
  tTraitement = tTraitement * 0.9 + (performance.now() - debut) * 0.1;
  if (compteur % 10 === 0) $('stats').textContent = `${fps.toFixed(0)} i/s · traitement ${tTraitement.toFixed(1)} ms`;
}

// --- S1 : mesurer la compression JPEG ----------------------------------------
async function mesurerJpeg() {
  // on mesure l'image calculée, pas la vue affichée (qui passe ensuite aux différences)
  if (!dernierResultat) return;
  const img = outils.copier(dernierResultat);
  const q = val('jpegQ') / 100;
  const png = await outils.encoder(img, 'image/png');
  const jpg = await outils.encoder(img, 'image/jpeg', q);
  const relu = await outils.decoder(jpg);
  const brut = W * H * 3;
  let texte = `brut ${outils.octets(brut)} · PNG ${outils.octets(png.size)} · JPEG ${val('jpegQ')} : ${outils.octets(jpg.size)}`;
  const diff = appelImage(1, 'difference', s1.difference, img, relu, 8);
  if (diff) { etat.diffJpeg = diff; $('vue').value = 'diff'; }
  const p = appel(1, 'psnr (bonus)', s1.psnr, img, relu);
  if (p !== null) texte += ` · PSNR ${p === Infinity ? '∞' : Number.isFinite(p) ? p.toFixed(1) + ' dB' : p}`;
  $('jpegInfo').textContent = texte;
}

// --- Inspecteur de pixels ------------------------------------------------------
function positionImage(e) {
  const r = sortie.getBoundingClientRect();
  return [Math.floor(((e.clientX - r.left) / r.width) * W), Math.floor(((e.clientY - r.top) / r.height) * H)];
}

sortie.addEventListener('mousemove', e => {
  const [x, y] = positionImage(e);
  if (x < 0 || y < 0 || x >= W || y >= H || !derniereSource) return;
  const i = (y * W + x) * 4;
  const s = derniereSource.data, o = derniereSortie.data;
  let texte = `(${x}, ${y})  source ${s[i]}, ${s[i + 1]}, ${s[i + 2]}  ·  affiché ${o[i]}, ${o[i + 1]}, ${o[i + 2]}`;
  if (dernierMasque) texte += `  ·  masque ${dernierMasque[y * W + x]}`;
  $('inspecteur').textContent = texte;
  // iMouse comme sur ShaderToy (et dans l'atelier) : xy suit la souris bouton enfoncé,
  // zw garde le point du clic, rendu négatif quand on relâche
  if (e.buttons) { etat.souris[0] = x; etat.souris[1] = H - 1 - y; }
});
sortie.addEventListener('mousedown', e => {
  const [x, y] = positionImage(e);
  etat.souris = [x, H - 1 - y, x, H - 1 - y];
});
addEventListener('mouseup', () => {
  etat.souris[2] = -Math.abs(etat.souris[2]); etat.souris[3] = -Math.abs(etat.souris[3]);
});

// --- Commandes -------------------------------------------------------------------
let typeDemande = 'mire';    // source demandée dans le menu, en attente du fichier (image, vidéo)
let sourceActive = 'mire';   // source vraiment affichée
// La résolution de travail est fixée au chargement : en changer recharge la page.
// Les réglages du panneau sont gardés le temps du rechargement (sauf les fichiers choisis).
$('resolution').value = String(W);
$('resolution').addEventListener('change', () => {
  const r = {};
  for (const e of $('panneau').querySelectorAll('input:not([type=file]), select')) {
    if (e.id && e.id !== 'resolution') r[e.id] = e.type === 'checkbox' ? e.checked : e.value;
  }
  if (r.source === 'image' || r.source === 'video') { r.fichierPerdu = true; r.source = 'mire'; }
  if (r.decor === 'image') { r.fichierPerdu = true; r.decor = 'source'; }
  if (r.vue === 'diff') r.vue = 'resultat';           // la carte des différences est perdue
  sessionStorage.setItem('r506-reglages', JSON.stringify(r));
  const p = new URLSearchParams(location.search);
  if (choix('resolution') === '480') p.delete('res'); else p.set('res', choix('resolution'));
  location.search = p.toString();
});

$('source').addEventListener('change', async () => {
  typeDemande = choix('source');
  if (typeDemande === 'image' || typeDemande === 'video') {
    $('source').value = sourceActive;              // le menu ne change qu'une fois le fichier lu
    $('fichier').accept = typeDemande === 'image' ? 'image/*' : 'video/*';
    $('fichier').click();
    return;
  }
  const demande = typeDemande;
  try { if (await sources.utiliser(demande)) changerDeSource(demande); }
  catch (e) { $('source').value = sourceActive; message(`Source indisponible : ${e.message}`, 'erreur', 'source'); }
});
$('fichier').addEventListener('change', async () => {
  const f = $('fichier').files[0];
  if (!f) return;
  const demande = typeDemande;
  try { if (await sources.utiliser(demande, f)) changerDeSource(demande); }
  catch (e) { message(`Fichier illisible : ${e.message}`, 'erreur', 'source'); }
  $('fichier').value = '';
});
function changerDeSource(type) {
  sourceActive = type; $('source').value = type; effacer('source');
  etat.fond = null; etat.precedente = null;        // le fond capturé ne vaut que pour l'ancienne source
}

$('decor').addEventListener('change', () => {
  echec3D = false;                                  // rechoisir le décor relance un essai de la scène 3D
  if (choix('decor') === 'image') $('fichierDecor').click();
});
$('fichierDecor').addEventListener('change', async () => {
  const f = $('fichierDecor').files[0];
  $('fichierDecor').value = '';                     // pour pouvoir rechoisir le même fichier
  if (!f) return;
  try { etat.imageDecor = await imageDepuisFichier(f); effacer('decor'); }
  catch (e) { message(`Image de décor illisible : ${e.message}`, 'erreur', 'decor'); }
});
$('rechargerShader').addEventListener('click', chargerShader);

// Valeur par défaut d'une commande du panneau (celle écrite dans index.html)
const parDefaut = e => e.type === 'checkbox' ? e.defaultChecked
  : e.tagName === 'SELECT' ? ([...e.options].find(o => o.defaultSelected) ?? e.options[0]).value : e.defaultValue;

// Remet tous les réglages par défaut, sauf la source, la résolution et le fond capturé.
$('reinitialiser').addEventListener('click', () => {
  for (const e of $('panneau').querySelectorAll('input, select')) {
    if (e.id === 'source' || e.id === 'resolution' || e.type === 'file') continue;
    if (e.type === 'checkbox') e.checked = parDefaut(e); else e.value = parDefaut(e);
    e.dispatchEvent(new Event('input'));               // met à jour les valeurs affichées
  }
  $('masque').dispatchEvent(new Event('change'));      // libellé Seuil / Tolérance
  signalerHorsSeance();
});
$('capturer').addEventListener('click', () => { if (derniereSource) etat.fond = outils.copier(derniereSource); });
$('mesurerJpeg').addEventListener('click', mesurerJpeg);
for (const id of ['conv', 'rayon', 'separable']) $(id).addEventListener('input', () => { tempsConv = 0; });
$('masque').addEventListener('change', () => {
  $('tolLabel').textContent = choix('masque') === 'difference' ? 'Seuil' : 'Tolérance';
  if (choix('masque') === 'ia' && !etat.segmenteur?.pret()) chargementIA = false;   // nouvel essai après un échec
});

// --- Onglets de séance : on ne montre que les commandes de la séance choisie -------
// Chaque commande porte data-s="2 3 4" : les séances où elle sert. Sans data-s, elle est toujours là.
// Une commande cachée garde son réglage et continue d'agir : on le signale sous les onglets.
let seance = localStorage.getItem('r506-seance') || '1';
function choisirSeance(s) {
  seance = s;
  localStorage.setItem('r506-seance', s);
  for (const b of document.querySelectorAll('#seances button')) b.setAttribute('aria-pressed', b.dataset.seance === s);
  for (const e of $('panneau').querySelectorAll('[data-s]')) {
    e.classList.toggle('hors-seance', s !== 'tout' && !e.dataset.s.split(' ').includes(s));
  }
  // un groupe dont toutes les commandes sont cachées disparaît
  for (const f of $('panneau').querySelectorAll('fieldset')) {
    const c = [...f.children].filter(e => e.dataset.s);
    f.classList.toggle('vide', c.length > 0 && c.every(e => e.classList.contains('hors-seance')));
  }
  listePrecedente = '';
  afficherACoder();
  signalerHorsSeance();
}
// Réglages modifiés mais cachés dans cet onglet (ils agissent toujours sur l'image)
function signalerHorsSeance() {
  const noms = [];
  for (const e of $('panneau').querySelectorAll('input:not([type=file]), select')) {
    if (['source', 'resolution', 'vue'].includes(e.id)) continue;
    const ligne = e.closest('[data-s]');
    if (!ligne || !ligne.classList.contains('hors-seance')) continue;
    const modifie = (e.type === 'checkbox' ? e.checked : e.value) !== parDefaut(e);
    if (!modifie) continue;
    const p = ligne.firstChild;
    const libelle = (p.nodeType === 3 ? p.textContent : p.tagName === 'SPAN' ? p.textContent : ligne.textContent).trim().split('\n')[0].trim();
    const leg = ligne.closest('fieldset')?.querySelector('legend')?.textContent.split(' ·')[0];
    noms.push(`${libelle} (${leg})`);
  }
  $('horsSeance').textContent = noms.length ? 'Réglages actifs dans d’autres onglets : ' + noms.join(', ') + '.' : '';
}
for (const b of document.querySelectorAll('#seances button')) b.addEventListener('click', () => choisirSeance(b.dataset.seance));
// Un réglage change : on efface les erreurs des fonctions (celles encore utilisées reviennent à l'image suivante)
function oublierErreursFonctions() { for (const c of clesFonctions) effacer(c); clesFonctions.clear(); }
$('panneau').addEventListener('input', oublierErreursFonctions);
$('panneau').addEventListener('input', signalerHorsSeance);
$('panneau').addEventListener('change', signalerHorsSeance);
if (!document.querySelector(`#seances [data-seance="${seance}"]:not([hidden])`)) seance = '1';

// --- Au démarrage : quelles fonctions du socle restent à coder ? --------------------
// On appelle chaque fonction sur une image de 2 × 2 pixels : si elle renvoie null, elle est « à coder ».
// Une fonction écrite mais qui lève une erreur n'est pas « à coder » : l'appli affichera l'erreur quand
// elle servira. Une fonction qui ne finit jamais (boucle infinie) fige la page : on la note avant
// l'appel, pour l'écarter au chargement suivant. Les bonus n'apparaissent qu'une fois activés.
function sonder() {
  const im = () => new ImageData(new Uint8ClampedArray([200, 100, 50, 255, 10, 200, 30, 255, 90, 90, 90, 255, 255, 0, 0, 255]), 2, 2);
  const m = () => new Uint8ClampedArray([0, 255, 255, 0]);
  const essai = f => { try { return f(); } catch { return null; } };
  const k2 = () => essai(() => s3.noyauMoyen(1)) ?? { taille: 3, valeurs: new Float32Array(9).fill(1 / 9) };
  const k1 = () => essai(() => s3.noyauMoyen1D(1)) ?? { taille: 3, valeurs: new Float32Array(3).fill(1 / 3) };
  const conf = () => ({ data: new Float32Array([0, 1, 0.5, 0]), width: 2, height: 2 });
  const S = [
    [1, 'indice', s1.indice, () => [1, 1, 2]], [1, 'lirePixel', s1.lirePixel, () => [im(), 1, 0]],
    [1, 'negatif', s1.negatif, () => [im()]], [1, 'grisMoyenne', s1.grisMoyenne, () => [im()]],
    [1, 'seuil', s1.seuil, () => [im(), 128]], [1, 'miroir', s1.miroir, () => [im()]],
    [1, 'pixeliser', s1.pixeliser, () => [im(), 2]], [1, 'niveau', s1.niveau, () => [200, 2]],
    [1, 'posteriser', s1.posteriser, () => [im(), 2]], [1, 'difference', s1.difference, () => [im(), im(), 8]],
    [2, 'luminance', s2.luminance, () => [10, 20, 30]], [2, 'grisLuminance', s2.grisLuminance, () => [im()]],
    [2, 'histogramme', s2.histogramme, () => [im()]], [2, 'etirerContraste', s2.etirerContraste, () => [im()]],
    [2, 'rgbVersHsv', s2.rgbVersHsv, () => [255, 0, 0]], [2, 'ecartTeinte', s2.ecartTeinte, () => [10, 350]],
    [2, 'garderTeinte', s2.garderTeinte, () => [im(), 0, 20]],
    [2, 'masqueFondVert', s2.masqueFondVert, () => [im(), { teinte: 120, tolerance: 30, satMin: 0.25, valMin: 0.15 }]],
    [3, 'noyauMoyen', s3.noyauMoyen, () => [1]], [3, 'convoluer', s3.convoluer, () => [im(), k2()]],
    [3, 'noyauGaussien', s3.noyauGaussien, () => [1]], [3, 'noyauNettete', s3.noyauNettete, () => []],
    [3, 'sobel', s3.sobel, () => [im()]], [3, 'bruiter', s3.bruiter, () => [im(), 20, 0.5]],
    [3, 'median', s3.median, () => [im(), 1]], [3, 'noyauMoyen1D', s3.noyauMoyen1D, () => [1]],
    [3, 'noyauGaussien1D', s3.noyauGaussien1D, () => [1]], [3, 'convoluerSeparable', s3.convoluerSeparable, () => [im(), k1()]],
    [3, 'flouMasque', s3.flouMasque, () => [m(), 2, 2, 1]],
    [4, 'masqueDifference', s4.masqueDifference, () => [im(), im(), 30]], [4, 'eroder', s4.eroder, () => [m(), 2, 2, 1]],
    [4, 'dilater', s4.dilater, () => [m(), 2, 2, 1]], [4, 'masqueModele', s4.masqueModele, () => [conf(), 2, 2]],
    [4, 'composer', s4.composer, () => [im(), m(), im()]],
  ];
  const bloquee = localStorage.getItem('r506-sonde');   // fonction qui n'avait pas fini au dernier chargement
  if (bloquee) message(`Au dernier chargement, ${bloquee} n'a jamais fini (boucle infinie ?) : elle n'est pas testée au démarrage cette fois.`, 'erreur', 'sonde');
  for (const [seance, nom, fn, args] of S) {
    if (typeof fn !== 'function' || nom === bloquee) continue;
    localStorage.setItem('r506-sonde', nom);
    try { const r = fn(...args()); if (r === null || r === undefined) aCoder.set(nom, seance); }
    catch { /* écrite mais en erreur : signalée quand l'appli s'en servira */ }
  }
  localStorage.removeItem('r506-sonde');
}
sonder();
choisirSeance(seance);
$('masque').dispatchEvent(new Event('change'));     // libellé Seuil / Tolérance (Firefox garde les menus au rechargement)

// Affiche la valeur de chaque curseur à côté de lui
for (const r of document.querySelectorAll('input[type=range]')) {
  const o = r.parentElement.querySelector('output');
  const maj = () => { o.textContent = r.value; };
  r.addEventListener('input', maj); maj();
}

// Après un changement de résolution : on remet les réglages d'avant le rechargement
const gardes = JSON.parse(sessionStorage.getItem('r506-reglages') || 'null');
sessionStorage.removeItem('r506-reglages');
if (gardes) {
  for (const [id, v] of Object.entries(gardes)) {
    const e = $(id);
    if (!e) continue;
    if (e.type === 'checkbox') e.checked = v; else e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (gardes.fichierPerdu) message('Changement de résolution : rechoisissez votre image ou votre vidéo.', 'info', 'fichierPerdu');
  if (gardes.masque === 'difference') message('Changement de résolution : cliquez de nouveau sur « Capturer le fond ».', 'info', 'fond');
}

requestAnimationFrame(boucle);
