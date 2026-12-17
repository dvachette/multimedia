// Exercice 2 · Un disque qui suit la souris
// iMouse.xy : position de la souris en pixels (bouton enfoncé), origine en bas à gauche.
// iMouse.z > 0 tant que le bouton est enfoncé.

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 centre = iResolution.xy * 0.5;      // TODO : utiliser iMouse.xy quand on clique
    float d = distance(fragCoord, centre);

    vec3 fond = vec3(0.12, 0.13, 0.20);
    vec3 disque = vec3(0.95, 0.65, 0.25);

    // TODO : bord en escalier avec step, puis bord doux avec smoothstep
    vec3 col = d < 60.0 ? disque : fond;
    fragColor = vec4(col, 1.0);
}
