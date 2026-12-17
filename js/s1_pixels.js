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
    return 4 * (y * largeur + x);
}
// 1.2 Couleur du pixel (x, y), sous la forme [r, v, b]
export function lirePixel(img, x, y) {
    const pixelPos = indice(x, y, img.width);
    return [img.data[pixelPos], img.data[pixelPos + 1], img.data[pixelPos + 2]];
}
// 1.3 Négatif : chaque canal c devient 255 - c (l'alpha ne change pas)
export function negatif(img) {
    const newImg = new ImageData(img.width, img.height);
    for (let px = 0; px < img.data.length; px += 4) {
        newImg.data[px] = 255 - img.data[px];
        newImg.data[px + 1] = 255 - img.data[px + 1];
        newImg.data[px + 2] = 255 - img.data[px + 2];
        newImg.data[px + 3] = img.data[px + 3];
    }
    return newImg; // À coder : parcourez img.data de 4 en 4
}
// 1.4 Gris « naïf » : les trois canaux prennent la moyenne (r + v + b) / 3
export function grisMoyenne(img) {
    const newImg = new ImageData(img.width, img.height);
    for (let px = 0; px < img.data.length; px += 4) {
        const moy = (img.data[px] + img.data[px + 1] + img.data[px + 2]) / 3;
        newImg.data[px] = moy;
        newImg.data[px + 1] = moy;
        newImg.data[px + 2] = moy;
        newImg.data[px + 3] = img.data[px + 3];
    }
    return newImg;
}
// 1.4 Seuil : blanc (255) si la moyenne est supérieure ou égale à s, noir (0) sinon
export function seuil(img, s) {
    const newImg = new ImageData(img.width, img.height);
    for (let px = 0; px < img.data.length; px += 4) {
        const newVal = ((img.data[px] + img.data[px + 1] + img.data[px + 2]) / 3) < s ? 0 : 255;
        newImg.data[px] = newVal;
        newImg.data[px + 1] = newVal;
        newImg.data[px + 2] = newVal;
        newImg.data[px + 3] = img.data[px + 3];
    }
    return newImg;
}
// 1.5 Miroir horizontal : on échange les pixels gauche et droite de chaque ligne
export function miroir(img) {
    const newImg = new ImageData(img.width, img.height);
    for (let row = 0; row < img.height; row++) {
        for (let col = 0; col < img.width / 2; col++) {
            const g = indice(col, row, img.width);
            const d = indice(img.width - 1 - col, row, img.width);
            for (let c = 0; c < 4; c++) {
                newImg.data[d + c] = img.data[g + c];
                newImg.data[g + c] = img.data[d + c];
            }
        }
    }
    return newImg;
}
// 2.1 Pixeliser : chaque bloc de taille x taille prend la couleur moyenne du bloc
export function pixeliser(img, size) {
    const newImg = new ImageData(img.width, img.height);
    for (let row = 0; row < img.height; row += size) {
        for (let col = 0; col < img.width; col += size) {
            let redSum = 0;
            let greenSum = 0;
            let blueSum = 0;
            let alphaSum = 0;
            const rowEnd = Math.min(row + size, img.height);
            const colEnd = Math.min(col + size, img.width);
            const count = (rowEnd - row) * (colEnd - col);
            for (let subRow = row; subRow < rowEnd; subRow++) {
                for (let subCol = col; subCol < colEnd; subCol++) {
                    const index = indice(subCol, subRow, img.width);
                    redSum += img.data[index];
                    greenSum += img.data[index + 1];
                    blueSum += img.data[index + 2];
                    alphaSum += img.data[index + 3];
                }
            }
            const pixel = [redSum, greenSum, blueSum, alphaSum].map((canal) => canal / count);
            for (let subRow = row; subRow < rowEnd; subRow++) {
                for (let subCol = col; subCol < colEnd; subCol++) {
                    const index = indice(subCol, subRow, img.width);
                    newImg.data[index] = pixel[0];
                    newImg.data[index + 1] = pixel[1];
                    newImg.data[index + 2] = pixel[2];
                    newImg.data[index + 3] = pixel[3];
                }
            }
        }
    }
    return newImg; // À coder : deux boucles sur les blocs, puis deux boucles dans chaque bloc
}
// 2.2 Postériser : ne garder que 2^bits niveaux par canal, répartis de 0 à 255
//     ex. 1 bit -> 0 ou 255 ; 2 bits -> 0, 85, 170, 255
export function niveau(c, bits) {
    let k = Math.floor(c * 2 ** bits / 256);
    return Math.round(k * 255 / (2 ** bits - 1)); // À coder : numéro k = Math.floor(c * 2**bits / 256), puis Math.round(k * 255 / (2**bits - 1))
}
export function posteriser(img, bits) {
    const newImg = new ImageData(img.width, img.height);
    for (let px = 0; px < img.data.length; px += 4) {
        newImg.data[px] = niveau(img.data[px], bits);
        newImg.data[px + 1] = niveau(img.data[px + 1], bits);
        newImg.data[px + 2] = niveau(img.data[px + 2], bits);
        newImg.data[px + 3] = img.data[px + 3];
    }
    return newImg; // À coder : parcourez img.data de 4 en 4
}
// 3.2 Image des différences : |a - b| multiplié par gain, canal par canal
//     a et b ont la même taille ; renvoyez une NOUVELLE image : new ImageData(largeur, hauteur)
//     (pensez à mettre l'alpha à 255, sinon l'image est transparente)
export function difference(a, b, gain) {
    const newImg = new ImageData(a.width, a.height);
    for (let px = 0; px < a.data.length; px += 4) {
        newImg.data[px] = Math.abs(a.data[px] - b.data[px]) * gain;
        newImg.data[px + 1] = Math.abs(a.data[px + 1] - b.data[px + 1]) * gain;
        newImg.data[px + 2] = Math.abs(a.data[px + 2] - b.data[px + 2]) * gain;
        newImg.data[px + 3] = 255;
    }
    return newImg;
}
// ---------------------------------------------------------------------------
// Pour les plus rapides
// ---------------------------------------------------------------------------
// B1 Tramage de Floyd-Steinberg : on postérise, et l'erreur commise sur chaque
//    pixel est répartie sur les voisins pas encore traités :
//    7/16 à droite, 3/16 en bas à gauche, 5/16 en bas, 1/16 en bas à droite.
//    Astuce : travaillez dans un Float32Array, car l'erreur peut être négative.
export function tramer(img, bits) {
    const { width, height } = img;
    const work = Float32Array.from(img.data);
    const newImage = new ImageData(width, height);
    const spread = (x, y, error, weight) => {
        if (x < 0 || x >= width || y >= height)
            return;
        const i = indice(x, y, width);
        for (let c = 0; c < 3; c++)
            work[i + c] += error[c] * weight / 16;
    };
    for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
            const px = indice(col, row, width);
            const error = [0, 0, 0];
            for (let c = 0; c < 3; c++) {
                const value = Math.min(255, Math.max(0, work[px + c]));
                const posterized = niveau(value, bits);
                newImage.data[px + c] = posterized;
                error[c] = work[px + c] - posterized;
            }
            newImage.data[px + 3] = img.data[px + 3];
            spread(col + 1, row, error, 7);
            spread(col - 1, row + 1, error, 3);
            spread(col, row + 1, error, 5);
            spread(col + 1, row + 1, error, 1);
        }
    }
    return newImage; // Bonus
}
// B2 PSNR (en dB) entre deux images : 10 log10(255² / EQM),
//    EQM = moyenne des carrés des écarts sur R, V, B.
//    Renvoie Infinity si les images sont identiques.
export function psnr(a, b) {
    let sum = 0;
    for (let px = 0; px < a.data.length; px += 4) {
        for (let c = 0; c < 3; c++) {
            const diff = a.data[px + c] - b.data[px + c];
            sum += diff * diff;
        }
    }
    const mse = sum / (a.width * a.height * 3);
    if (mse === 0)
        return Infinity;
    return 10 * Math.log10(255 ** 2 / mse);
}
//# sourceMappingURL=s1_pixels.js.map