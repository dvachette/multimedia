// Run js/verifier.js headlessly in Node: minimal ImageData and document shims.
// Usage: node scripts/verifier-node.mjs [--strict]
//   --strict: exit with code 1 if any test fails ("à coder" tests never fail).

class ImageData {
  constructor(a, b, c) {
    if (typeof a === 'number') {
      this.width = a; this.height = b;
      this.data = new Uint8ClampedArray(a * b * 4);
    } else {
      this.data = a instanceof Uint8ClampedArray ? a : new Uint8ClampedArray(a);
      this.width = b; this.height = c ?? this.data.length / 4 / b;
      if (this.data.length !== this.width * this.height * 4) throw new RangeError('ImageData: bad data length');
    }
    this.colorSpace = 'srgb';
  }
}

const element = () => ({ textContent: '', className: '', children: [], append(...c) { this.children.push(...c); } });
const nodes = new Map();
globalThis.ImageData = ImageData;
globalThis.document = {
  createElement: element,
  getElementById: id => nodes.get(id) ?? (nodes.set(id, element()), nodes.get(id)),
};

await import(new URL('../js/verifier.js', import.meta.url));

const rows = document.getElementById('resultats').children.map(tr => tr.children.map(td => td.textContent));
const color = { 'réussi': '\x1b[32m', 'échec': '\x1b[31m', 'à coder': '\x1b[2m' };
const tty = process.stdout.isTTY;
let failed = 0;
for (const [s, nom, etat, obtenu, attendu] of rows) {
  if (etat === 'échec') failed++;
  const line = `${s}  ${etat.padEnd(7)}  ${nom}` + (etat === 'échec' ? `\n           obtenu ${obtenu} · attendu ${attendu}` : '');
  console.log(tty ? `${color[etat] ?? ''}${line}\x1b[0m` : line);
}
console.log(`\n${document.getElementById('bilan').textContent}`);
if (failed && process.argv.includes('--strict')) process.exit(1);
