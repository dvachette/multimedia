// Séance 3 · Le voisinage : filtres et contours
//
// Un noyau est un objet { taille, valeurs } : taille impaire (3, 5, 7…),
// valeurs = tableau de taille x taille coefficients, rangés ligne par ligne.
// Un noyau 1D (pour les filtres séparables) a simplement taille valeurs.

// Noyau de convolution (2D : taille x taille valeurs ; 1D : taille valeurs)
export type Noyau = { taille: number; valeurs: ArrayLike<number> };

// Fourni : lit la valeur du canal c du pixel (x, y), en recopiant le bord si (x, y) sort de l'image
export function lire(d: Uint8ClampedArray, w: number, h: number, x: number, y: number, c: number) {
  x = x < 0 ? 0 : x >= w ? w - 1 : x;
  y = y < 0 ? 0 : y >= h ? h - 1 : y;
  return d[(y * w + x) * 4 + c];
}

// 1.1 Noyau moyen de rayon r : (2r+1)² coefficients égaux, de somme 1
export function noyauMoyen(r: number) {
  return null; // À coder : { taille, valeurs: new Float32Array(...) }
}

// 1.2 Convolution : chaque pixel devient la somme pondérée de ses voisins.
//     Renvoyez une NOUVELLE image (alpha à 255) : on ne doit jamais lire un pixel déjà modifié.
//     Lisez les voisins avec lire (il gère le bord).
export function convoluer(img: ImageData, noyau: Noyau) {
  return null; // À coder
}

// 1.3 Noyau gaussien : coef(i, j) = exp(-(i² + j²) / (2σ²)), pour i et j de -r à r avec r = ceil(3σ),
//     puis chaque coefficient divisé par la somme (sinon l'image s'éclaircit ou s'assombrit)
export function noyauGaussien(sigma: number) {
  return null; // À coder
}

// 1.4 Netteté : 5 au centre, -1 en haut, en bas, à gauche et à droite, 0 dans les coins
export function noyauNettete() {
  return null; // À coder
}

// 2.1 Contours de Sobel : norme du gradient de la luminance, en gris
//     gx = noyau [-1 0 1 ; -2 0 2 ; -1 0 1], gy = sa transposée, valeur = sqrt(gx² + gy²)
//     (au-delà de 255, le tableau de l'image plafonne tout seul). Nouvelle image, alpha à 255.
export function sobel(img: ImageData) {
  return null; // À coder
}

// 3.1 Bruit : chaque pixel, avec la probabilité proportion (Math.random() < proportion), reçoit
//     sur ses trois canaux un MÊME écart tiré entre -amplitude et +amplitude
export function bruiter(img: ImageData, amplitude: number, proportion: number) {
  return null; // À coder (Math.random())
}

// 3.2 Médian : chaque canal prend la valeur médiane de son voisinage (2r+1)²
//     Triez avec t.sort((a, b) => a - b) : sans fonction, sort range 10 avant 9. Nouvelle image, alpha à 255.
export function median(img: ImageData, r: number) {
  return null; // À coder
}

// 4.1 Noyaux 1D, pour les filtres séparables
export function noyauMoyen1D(r: number) {
  return null; // À coder
}

// coef(i) = exp(-i² / (2σ²)), pour i de -r à r avec r = ceil(3σ), puis divisé par la somme
export function noyauGaussien1D(sigma: number) {
  return null; // À coder
}

// 4.1 Convolution séparable : une passe horizontale (dans un Float32Array), puis une passe verticale.
//     Nouvelle image, alpha à 255. Mesurez le temps affiché par l'appli avec et sans séparable.
export function convoluerSeparable(img: ImageData, noyau1D: Noyau) {
  return null; // À coder
}

// 5.1 Fil rouge : adoucir les bords d'un masque (un octet par pixel) par un flou moyen séparable de rayon r.
//     Renvoyez un nouveau masque (new Uint8ClampedArray(w * h)) ; hors du masque, prenez la valeur du bord, comme lire.
export function flouMasque(m: Uint8ClampedArray, w: number, h: number, r: number) {
  return null; // À coder
}

// ---------------------------------------------------------------------------
// Pour les plus rapides
// ---------------------------------------------------------------------------

// B1 Flou moyen dont le coût ne dépend pas du rayon : faites glisser une somme le long
//    de chaque ligne (on ajoute le pixel qui entre, on retire celui qui sort), puis des colonnes.
export function flouRapide(img: ImageData, r: number) {
  return null; // Bonus
}

// B2 Filtre bilatéral : comme un flou gaussien, mais le poids d'un voisin est aussi multiplié
//    par exp(-e² / (2 (3 sigmaCouleur)²)), où e = |Δr| + |Δv| + |Δb| avec le pixel du centre.
//    Poids de distance : exp(-(i² + j²) / (2σ²)) avec σ = r / 2 (au moins 1).
//    Divisez par la somme des poids.
export function bilateral(img: ImageData, r: number, sigmaCouleur: number) {
  return null; // Bonus
}

// B3 Effet bande dessinée : chaque canal ramené à 4 niveaux (32, 96, 160, 224 : floor(c / 64) x 64 + 32),
//    et noir là où votre sobel dépasse 160
export function effetBD(img: ImageData) {
  return null; // Bonus
}
