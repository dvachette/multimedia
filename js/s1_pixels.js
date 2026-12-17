// Séance 1 · L'image est un tableau de nombres
//
// Une ImageData contient :
//   img.width, img.height : la taille en pixels
//   img.data : un tableau d'octets (0 à 255), 4 par pixel (R, V, B, alpha),
//              rangés ligne par ligne, de gauche à droite.
//
// Règle : chaque fonction renvoie son résultat (l'image modifiée ou une nouvelle image).
// Une fonction qui renvoie null est considérée comme « pas encore codée » :
// l'appli l'affiche dans le cadre « Fonctions à coder ».

// 1.2 Position, dans img.data, du canal rouge du pixel (x, y)
export function indice(x, y, largeur) {
  return null; // À coder
}

// 1.2 Couleur du pixel (x, y), sous la forme [r, v, b]
export function lirePixel(img, x, y) {
  return null; // À coder (utilisez indice)
}

// 1.3 Négatif : chaque canal c devient 255 - c (l'alpha ne change pas)
export function negatif(img) {
  return null; // À coder : parcourez img.data de 4 en 4
}

// 1.4 Gris « naïf » : les trois canaux prennent la moyenne (r + v + b) / 3
export function grisMoyenne(img) {
  return null; // À coder
}

// 1.4 Seuil : blanc (255) si la moyenne est supérieure ou égale à s, noir (0) sinon
export function seuil(img, s) {
  return null; // À coder
}

// 1.5 Miroir horizontal : on échange les pixels gauche et droite de chaque ligne
export function miroir(img) {
  return null; // À coder : attention à ne parcourir que la moitié de chaque ligne
}

// 2.1 Pixeliser : chaque bloc de taille x taille prend la couleur moyenne du bloc
export function pixeliser(img, taille) {
  return null; // À coder : deux boucles sur les blocs, puis deux boucles dans chaque bloc
}

// 2.2 Postériser : ne garder que 2^bits niveaux par canal, répartis de 0 à 255
//     ex. 1 bit -> 0 ou 255 ; 2 bits -> 0, 85, 170, 255
export function niveau(c, bits) {
  return null; // À coder : numéro k = Math.floor(c * 2**bits / 256), puis Math.round(k * 255 / (2**bits - 1))
}

export function posteriser(img, bits) {
  return null; // À coder (utilisez niveau)
}

// 3.2 Image des différences : |a - b| multiplié par gain, canal par canal
//     a et b ont la même taille ; renvoyez une NOUVELLE image : new ImageData(largeur, hauteur)
//     (pensez à mettre l'alpha à 255, sinon l'image est transparente)
export function difference(a, b, gain) {
  return null; // À coder
}

// ---------------------------------------------------------------------------
// Pour les plus rapides
// ---------------------------------------------------------------------------

// B1 Tramage de Floyd-Steinberg : on postérise, et l'erreur commise sur chaque
//    pixel est répartie sur les voisins pas encore traités :
//    7/16 à droite, 3/16 en bas à gauche, 5/16 en bas, 1/16 en bas à droite.
//    Astuce : travaillez dans un Float32Array, car l'erreur peut être négative.
export function tramer(img, bits) {
  return null; // Bonus
}

// B2 PSNR (en dB) entre deux images : 10 log10(255² / EQM),
//    EQM = moyenne des carrés des écarts sur R, V, B.
//    Renvoie Infinity si les images sont identiques.
export function psnr(a, b) {
  return null; // Bonus
}
