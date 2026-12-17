// Séance 4 · Détourer sans fond vert, puis composer
//
// Un masque est un Uint8ClampedArray d'un octet par pixel (largeur x hauteur) :
// 0 = fond, 255 = personne, les valeurs entre les deux pour les bords adoucis.

// Sortie du modèle d'IA (voir 4.1)
export type ConfianceModele = { data: Float32Array; width: number; height: number };

// 1.1 Différence avec un fond capturé : 255 là où le pixel a assez changé
//     (|Δr| + |Δv| + |Δb| > seuil), 0 ailleurs
export function masqueDifference(img: ImageData, fond: ImageData, seuil: number) {
  return null; // À coder
}

// 2.1 Érosion : chaque pixel prend le minimum de son voisinage (2r+1)²
//     (les petits points isolés disparaissent, la silhouette maigrit)
//     Renvoyez un nouveau masque. Hors de l'image, prenez le pixel du bord le plus proche
//     (ou sautez ce voisin : pour un minimum, cela revient au même).
export function eroder(m: Uint8ClampedArray, w: number, h: number, r: number) {
  return null; // À coder
}

// 2.1 Dilatation : chaque pixel prend le maximum de son voisinage (2r+1)²
//     (les petits trous se bouchent, la silhouette grossit). Même règle de bord.
export function dilater(m: Uint8ClampedArray, w: number, h: number, r: number) {
  return null; // À coder
}

// 4.1 Masque à partir du modèle d'IA : conf = { data: Float32Array (0 à 1), width, height }
//     Le modèle ne travaille pas forcément à notre taille (w x h) : lisez le pixel le plus proche,
//     cx = Math.floor(x * conf.width / w), cy = Math.floor(y * conf.height / h) ; masque = confiance x 255.
export function masqueModele(conf: ConfianceModele, w: number, h: number) {
  return null; // À coder
}


// 5.1 Composer la personne devant le décor (la dernière brique de la chaîne) :
//   sortie = personne x a + décor x (1 - a), avec a = masque / 255
// personne et decor sont des ImageData de même taille, masque un octet par pixel.
// Renvoyez une nouvelle ImageData (alpha à 255), sans modifier personne ni decor.
export function composer(personne: ImageData, masque: Uint8ClampedArray, decor: ImageData) {
  return null; // À coder
}

// ---------------------------------------------------------------------------
// Pour les plus rapides
// ---------------------------------------------------------------------------

// B1 Un fond qui s'adapte aux changements de lumière : là où le masque vaut 0 (fond),
//    chaque canal du fond se rapproche de l'image : f = f x (1 - a) + image x a.
//    Renvoyez un NOUVEAU fond (ImageData), sans modifier l'ancien.
export function majFond(fond: ImageData, img: ImageData, masque: Uint8ClampedArray, a: number) {
  return null; // Bonus
}

// B2 Garder la plus grande tache du masque (pixels >= 128 qui se touchent par un côté) :
//    numérotez les taches par remplissage (une pile de pixels à visiter), comptez leurs
//    pixels, et renvoyez un masque qui ne garde que la plus grande, à 255.
export function garderPlusGrand(m: Uint8ClampedArray, w: number, h: number) {
  return null; // Bonus
}
