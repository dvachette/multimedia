// Séance 2 · La couleur
//
// Même règle qu'en S1 : chaque fonction renvoie son résultat, null = pas encore codée.

// Paramètres du masque fond vert (voir 4.1)
export type ParamsFondVert = { teinte: number; tolerance: number; satMin: number; valMin: number };

// 1.1 Luminance perçue (recommandation UIT-R BT.601) : 0,299 R + 0,587 V + 0,114 B
export function luminance(r: number, v: number, b: number) {
  return null; // À coder
}

// 1.1 Gris par la luminance
export function grisLuminance(img: ImageData) {
  return null; // À coder
}

// 2.1 Histogramme : un Uint32Array(256) qui compte les pixels de chaque niveau de luminance
//     (arrondissez la luminance à l'entier le plus proche)
export function histogramme(img: ImageData) {
  return null; // À coder
}

// 2.3 Étirement de contraste : la plage [min, max] des luminances devient [0, 255]
//     (cherchez min et max dans l'histogramme, puis appliquez la même formule aux trois canaux) :
//     chaque canal c devient (c - min) x 255 / (max - min) ; si max = min, renvoyez l'image telle quelle
export function etirerContraste(img: ImageData) {
  return null; // À coder
}

// 3.1 RVB (0 à 255) vers TSV : renvoie [teinte en degrés (0 à 360), saturation (0 à 1), valeur (0 à 1)]
//     max = plus grand des trois canaux, min = plus petit, delta = max - min (canaux ramenés entre 0 et 1)
//     valeur = max ; saturation = delta / max (0 si max = 0)
//     teinte : si max = r : 60 x ((v - b) / delta mod 6) ; si max = v : 60 x ((b - r) / delta + 2) ;
//              si max = b : 60 x ((r - v) / delta + 4) ; ajoutez 360 si le résultat est négatif.
export function rgbVersHsv(r: number, v: number, b: number) {
  return null; // À coder
}

// 3.2 Écart entre deux teintes, de 0 à 180°, en tenant compte du tour complet
//     (350° et 10° sont à 20° l'une de l'autre) : e = |a - b| ; si e > 180, l'écart est 360 - e
export function ecartTeinte(a: number, b: number) {
  return null; // À coder
}

// 3.3 Garder une seule teinte : les pixels trop loin de la teinte voulue (ou peu saturés, s < 0,25)
//     passent en gris par la luminance (comme grisLuminance)
export function garderTeinte(img: ImageData, teinte: number, tolerance: number) {
  return null; // À coder
}

// 4.1 Masque du fond vert : un Uint8ClampedArray d'un octet par pixel,
//     0 pour le fond vert, 255 pour le reste.
//     Un pixel est du fond si sa saturation >= p.satMin, sa valeur >= p.valMin,
//     et ecartTeinte(sa teinte, p.teinte) <= p.tolerance.
export function masqueFondVert(img: ImageData, p: ParamsFondVert) {
  return null; // À coder
}

// ---------------------------------------------------------------------------
// Pour les plus rapides
// ---------------------------------------------------------------------------

// B1 Égalisation d'histogramme : chaque niveau v est envoyé vers 255 x (cumul des effectifs jusqu'à v) / total
export function egaliser(img: ImageData) {
  return null; // Bonus
}

// B2 Balance des blancs « monde gris » : en moyenne, une scène est grise.
//    Calculez la moyenne de chaque canal, puis multipliez chaque canal par
//    (moyenne des trois moyennes) / (moyenne du canal).
export function balanceBlancs(img: ImageData) {
  return null; // Bonus
}

// B3 Teinte du fond (en degrés) : moyenne des teintes des pixels saturés du bord haut
//    et des bords gauche et droit. Attention : une teinte est un angle, la moyenne
//    de 350° et 10° doit donner 0°, pas 180°.
export function teinteDuFond(img: ImageData) {
  return null; // Bonus
}
