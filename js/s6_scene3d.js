// Séance 6 · Synthèse 3D avec Three.js : le décor devient une scène
//
// Documentation : https://threejs.org/docs/
// La bibliothèque est chargée par l'importmap de index.html (connexion Internet nécessaire).
import * as THREE from 'three';
export function creerScene(largeur, hauteur) {
    // --- Fourni : le moteur de rendu, la scène et la caméra ------------------
    const rendu = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    rendu.setSize(largeur, hauteur, false);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa8cce8);
    const camera = new THREE.PerspectiveCamera(50, largeur / hauteur, 0.1, 100);
    camera.position.set(0, 2, 8);
    camera.lookAt(0, 1, 0);
    // --- Fourni : une lumière et un cube --------------------------------------
    const soleil = new THREE.DirectionalLight(0xffffff, 2.5);
    soleil.position.set(5, 10, 5);
    scene.add(soleil);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xd9541f }));
    cube.position.y = 0.5; // la moitié de sa hauteur : posé sur le sol (y = 0)
    scene.add(cube);
    // TODO 1 : une lumière d'ambiance (HemisphereLight) : sans elle, les faces à l'ombre sont noires
    // TODO 2 : un sol (PlaneGeometry tourné de -90° autour de x)
    // TODO 3 : des collines (ConeGeometry), des arbres (un Group = un tronc + un feuillage)
    // TODO 4 : une planète et sa lune : la lune est attachée à un pivot (Object3D) qui tourne
    // Bonus  : ombres (rendu.shadowMap.enabled, castShadow, receiveShadow), brouillard (scene.fog),
    //          un écran qui affiche la source vidéo (CanvasTexture du paramètre canal)
    return {
        // t : temps en secondes ; canal : canvas de la source vidéo
        // Appelée à chaque image : c'est ici qu'on anime.
        rendre(t, canal) {
            cube.rotation.y = t;
            rendu.render(scene, camera);
            return rendu.domElement;
        },
    };
}
//# sourceMappingURL=s6_scene3d.js.map