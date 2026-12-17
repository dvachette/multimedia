// segmenteur.js : modèle d'IA pré-entraîné de segmentation de personne (fourni)
//
// Utilise MediaPipe (Google), chargé depuis Internet au premier appel.
// Le modèle renvoie, pour chaque pixel, une confiance entre 0 et 1
// que le pixel appartient à une personne.

const VERSION = '0.10.14';
const BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODELE = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

let segmenteur = null;
let dernierTemps = 0;

export async function charger() {
  if (segmenteur) return;
  const vision = await import(`${BASE}/vision_bundle.mjs`);
  const fichiers = await vision.FilesetResolver.forVisionTasks(`${BASE}/wasm`);
  segmenteur = await vision.ImageSegmenter.createFromOptions(fichiers, {
    baseOptions: { modelAssetPath: MODELE, delegate: 'GPU' },
    runningMode: 'VIDEO',
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
}

export function pret() { return segmenteur !== null; }

// source : canvas ou vidéo ; renvoie { data: Float32Array, width, height }
export function segmenter(source) {
  const t = Math.max(performance.now(), dernierTemps + 1);   // le temps doit toujours croître
  dernierTemps = t;
  const res = segmenteur.segmentForVideo(source, t);
  const masques = res.confidenceMasks;
  const m = masques[masques.length === 1 ? 0 : masques.length - 1];
  const data = new Float32Array(m.getAsFloat32Array());
  const sortie = { data, width: m.width, height: m.height };
  res.close?.();

  // Selon la version du modèle, la confiance porte sur la personne ou sur le fond.
  // Le haut et les côtés d'une image de visio sont surtout du fond (le bas est souvent
  // occupé par le buste) : s'ils sont « sûrs », c'est que le masque est inversé.
  let bord = 0, n = 0;
  for (let x = 0; x < m.width; x++) { bord += data[x]; n++; }
  for (let y = 0; y < m.height; y++) { bord += data[y * m.width] + data[y * m.width + m.width - 1]; n += 2; }
  if (bord / n > 0.5) for (let i = 0; i < data.length; i++) data[i] = 1 - data[i];
  return sortie;
}
