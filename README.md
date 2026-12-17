# Fond virtuel · R5.A.06

![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-0.170-000000?logo=threedotjs&logoColor=white)

## Où coder

Dans `src/` : un fichier TypeScript par séance (`s1_pixels.ts`, `s2_couleur.ts`, …).

Ne modifiez pas les `js/s*_*.js` : ils sont générés par la compilation et écrasés à chaque build.

## Build

```sh
npm install
npm run build       # compile src/ vers js/ une fois
npm run dev         # recompile à chaque modification
npm run typecheck   # vérifie les types sans compiler
npm test            # lance verifier.js dans Node, échoue si un test est en échec
```

`npm run build` lance aussi les tests de `verifier.js` à la fin (rapport seul, le build n'échoue pas). Les tests « à coder » ne comptent jamais comme des échecs.

`npm install` active un hook `pre-commit` (`.githooks/`) : il recompile et refuse le commit si le build échoue ou si les `.js` générés ne sont pas à jour dans l'index.

## Lancer

1. `npm run dev` dans un terminal.
2. Ouvrir `index.html` avec **Live Server** (VS Code). Le double-clic (`file://`) ne fonctionne pas.

La page se recharge toute seule à chaque recompilation.
