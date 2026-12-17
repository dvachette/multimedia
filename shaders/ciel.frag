// Séance 5 · Le décor calculé : un ciel au coucher du soleil
// Ce code est exécuté pour chaque pixel, en parallèle, par la carte graphique.
// Après chaque modification : bouton « Recharger le shader » dans l'appli.

// Fourni : un nombre pseudo-aléatoire entre 0 et 1 qui dépend de la position
float hasard(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Fourni : bruit lissé (on interpole le hasard des 4 coins de la case)
float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hasard(i), hasard(i + vec2(1, 0)), u.x),
               mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), u.x), u.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;              // 0 à 1 sur les deux axes

    // 1. TODO : dégradé de ciel, de l'orangé à l'horizon (uv.y = 0) au bleu nuit en haut (mix)
    vec3 col = vec3(uv, 0.5);

    // 2. TODO : un soleil (disque) dont le bord est doux (distance, smoothstep), qui descend avec iTime

    // 3. TODO : des collines (une sinusoïde : le pixel est sous la courbe ou au-dessus)

    // Bonus : des nuages qui dérivent (somme de bruit(p) à plusieurs échelles), un halo autour du soleil

    fragColor = vec4(col, 1.0);
}
