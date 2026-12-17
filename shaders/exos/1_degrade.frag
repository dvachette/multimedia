// Exercice 1 · Dégradés
// fragCoord : position du pixel, en pixels ; iResolution.xy : taille de l'image.

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;   // coordonnées entre 0 et 1

    // a) une couleur unie
    vec3 col = vec3(0.2, 0.4, 0.8);

    // b) TODO : dégradé de gauche à droite entre deux couleurs (mix avec uv.x)

    // c) TODO : assombrir en s'éloignant du centre (distance(uv, vec2(0.5)))

    fragColor = vec4(col, 1.0);
}
