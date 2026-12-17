// Exercice 3 · Une loupe sur l'image (iChannel0 = la source choisie)
// texture(iChannel0, uv) lit la couleur de l'image à la position uv (0 à 1).

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec3 col = texture(iChannel0, uv).rgb;

    // TODO 1 : afficher l'image en niveaux de gris (luminance, comme en S2)
    // TODO 2 : dans un disque autour de la souris, lire l'image plus près du centre
    //          (uv = centre + (uv - centre) * 0.5) pour la grossir 2 fois
    // Bonus  : un grossissement qui varie avec la distance (effet de lentille), un bord sombre

    fragColor = vec4(col, 1.0);
}
