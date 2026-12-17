// Séance 2 · La couleur
//
// Même règle qu'en S1 : chaque fonction renvoie son résultat, null = pas encore codée.

// Paramètres du masque fond vert (voir 4.1)
export type ParamsFondVert = { teinte: number; tolerance: number; satMin: number; valMin: number };

// 1.1 Luminance perçue (recommandation UIT-R BT.601) : 0,299 R + 0,587 V + 0,114 B
export function luminance(r: number, v: number, b: number) {
  return Math.round(.299 * r + .587 * v + .114 * b)
}

// 1.1 Gris par la luminance
export function grisLuminance(img: ImageData) {
  const newImage = new ImageData(
    img.data.map((val) => val),
    img.width,
    img.height
  )
  for (let px = 0; px < img.data.length; px += 4) {
    const lumi = luminance(img.data[px], img.data[px + 1], img.data[px + 2])
    newImage.data[px] = lumi
    newImage.data[px + 1] = lumi
    newImage.data[px + 2] = lumi
  }
  return newImage
}

// 2.1 Histogramme : un Uint32Array(256) qui compte les pixels de chaque niveau de luminance
//     (arrondissez la luminance à l'entier le plus proche)
export function histogramme(img: ImageData) {
  const grayImage = grisLuminance(img)
  const hist = new Uint32Array(256)
  for (let px = 0; px < img.data.length; px += 4) {
    hist[grayImage.data[px]]++
  }
  return hist
}

// 2.3 Étirement de contraste : la plage [min, max] des luminances devient [0, 255]
//     (cherchez min et max dans l'histogramme, puis appliquez la même formule aux trois canaux) :
//     chaque canal c devient (c - min) x 255 / (max - min) ; si max = min, renvoyez l'image telle quelle
export function etirerContraste(img: ImageData) {
  const hist = histogramme(img)
  const min = hist.findIndex(val => val !== 0)
  const max = 255 - hist.slice().reverse().findIndex(val => val !== 0)
  if (max === min) return img
  return new ImageData(img.data.map((c, idx) => idx % 4 === 3 ? c : (c - min) * 255 / (max - min)), img.width, img.height)
}

// 3.1 RVB (0 à 255) vers TSV : renvoie [teinte en degrés (0 à 360), saturation (0 à 1), valeur (0 à 1)]
//     max = plus grand des trois canaux, min = plus petit, delta = max - min (canaux ramenés entre 0 et 1)
//     valeur = max ; saturation = delta / max (0 si max = 0)
//     teinte : si max = r : 60 x ((v - b) / delta mod 6) ; si max = v : 60 x ((b - r) / delta + 2) ;
//              si max = b : 60 x ((r - v) / delta + 4) ; ajoutez 360 si le résultat est négatif.
export function rgbVersHsv(r: number, v: number, b: number) {
  const pixelRGB = [r, v, b]
  const pixelHSV = [0, 0, 0]
  const max = pixelRGB.findIndex(val => Math.max(...pixelRGB) === val)
  const min = pixelRGB.findIndex(val => Math.min(...pixelRGB) === val)
  const delta = pixelRGB[max] - pixelRGB[min]
  pixelHSV[1] = pixelRGB[max] === 0 ? 0 : delta / pixelRGB[max]
  pixelHSV[2] = pixelRGB[max] / 255
  if (delta === 0) {
    pixelHSV[0] = 0
  } else if (max === 0) {
    pixelHSV[0] = 60 * ((pixelRGB[1] - pixelRGB[2]) / delta % 6)
  } else if (max === 1) {
    pixelHSV[0] = 60 * ((pixelRGB[2] - pixelRGB[0]) / delta + 2)
  } else {
    pixelHSV[0] = 60 * ((pixelRGB[0] - pixelRGB[1]) / delta + 4)
  }
  while (pixelHSV[0] < 0) {
    pixelHSV[0] += 360
  }
  return pixelHSV
}

// 3.2 Écart entre deux teintes, de 0 à 180°, en tenant compte du tour complet
//     (350° et 10° sont à 20° l'une de l'autre) : e = |a - b| ; si e > 180, l'écart est 360 - e
export function ecartTeinte(a: number, b: number) {
  return Math.abs(a - b) > 180 ? 360 - Math.abs(a - b) : Math.abs(a - b)
}

// 3.3 Garder une seule teinte : les pixels trop loin de la teinte voulue (ou peu saturés, s < 0,25)
//     passent en gris par la luminance (comme grisLuminance)
export function garderTeinte(img: ImageData, teinte: number, tolerance: number) {
  const newImage = new ImageData(img.data.map((val) => val), img.width, img.height)
  for (let px = 0; px < img.data.length; px += 4) {
    if (ecartTeinte(rgbVersHsv(img.data[px], img.data[px + 1], img.data[px + 2])[0], teinte) > tolerance || rgbVersHsv(img.data[px], img.data[px + 1], img.data[px + 2])[1] < .25) {
      newImage.data[px] = luminance(img.data[px], img.data[px + 1], img.data[px + 2])
      newImage.data[px + 1] = luminance(img.data[px], img.data[px + 1], img.data[px + 2])
      newImage.data[px + 2] = luminance(img.data[px], img.data[px + 1], img.data[px + 2])
    }
  }
  return newImage; // À coder
}

// 4.1 Masque du fond vert : un Uint8ClampedArray d'un octet par pixel,
//     0 pour le fond vert, 255 pour le reste.
//     Un pixel est du fond si sa saturation >= p.satMin, sa valeur >= p.valMin,
//     et ecartTeinte(sa teinte, p.teinte) <= p.tolerance.
export function masqueFondVert(img: ImageData, p: ParamsFondVert) {
  const mask = new Uint8ClampedArray(img.data.length / 4)
  for (let px = 0; px < img.data.length; px += 4) {
    const [h, s, v] = rgbVersHsv(img.data[px], img.data[px + 1], img.data[px + 2])
    mask[px / 4] = ecartTeinte(h, p.teinte) > p.tolerance || s < p.satMin || v < p.valMin ? 255 : 0
  }
  return mask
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
