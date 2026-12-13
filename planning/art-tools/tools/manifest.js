// prints the generated part of art-manifest.md from the live registry
global.preact = { h: (t, p, ...c) => ({ t, p, c }) };
global.htm = { bind: (h) => (strings, ...vals) => ({ strings, vals }) };
const src = require('fs').readFileSync('src/art.js', 'utf8');
const ART = new Function(src + '; return ART;')();
const TITLE = { food: 'Food', animal: 'Animals (same figures as critters, framed in the 100 box)', toy: 'Toys', shape: 'Shape objects (Shape Shelf; silhouettes match the Shape outlines)', clothes: 'Clothes', home: 'Household', container: 'Containers', room: 'Room items', nature: 'Nature', pond: 'Pond clean-up', game: 'Game props' };
const order = ['food', 'animal', 'toy', 'shape', 'clothes', 'home', 'container', 'room', 'pond', 'nature', 'game'];
let out = `## Objects: ART.obj (${ART.list.length})\n\nEvery object: \`ART.obj.NAME(props)\` returns \`<svg class="art art-NAME" viewBox="0 0 100 100">\`. Common props on all of them: \`size: 'big' | 'little' | number\` (little = 0.62, standing on the ground line), \`shadow: true\` (solid dark silhouette), \`ghost: true\` (faint spot or hollow), \`grey: true\` (no colour), \`cls\`. \`ART.g(NAME, props)\` returns the same drawing as an svg \`<g>\` for composing.\n\n`;
for (const c of order) {
  const names = ART.cats[c] || [];
  out += `### ${TITLE[c] || c} (${names.length})\n\n| name | props |\n|---|---|\n`;
  for (const n of names) { const pr = ART.meta[n].props || {}; const ks = Object.keys(pr); out += `| \`${n}\` | ${ks.length ? ks.map((k) => `\`${k}\`: ${pr[k]}`).join('; ') : 'none'} |\n`; }
  out += '\n';
}
out += `### Aliases (older names, not in ART.list)\n\n${Object.entries(ART.alias).map(([a, b]) => `\`${a}\` -> \`${b}\``).join(', ')}\n\n`;
out += `## Critters: ART.critter(kind, opts)\n\nKinds (${ART.kinds.length}): ${ART.kinds.map((k) => '`' + k + '`').join(', ')}. Also accepted: \`dog\` = puppy, \`cat\` = kitty.\n\nMoods: ${ART.moods.map((m) => '`' + m + '`').join(', ')}.\n\n`;
out += `## Build It: ART.vehicles\n\n| build | viewBox | parts (draw order) and boxes [x, y, w, h] |\n|---|---|---|\n`;
for (const v of Object.keys(ART.vehicles)) { const V = ART.vehicles[v]; out += `| \`${v}\` | \`${V.viewBox}\` | ${V.parts.map((p) => '`' + p.id + '` [' + p.box.join(', ') + ']').join(', ')} |\n`; }
out += `\n## Scenes: ART.scene(kind)\n\n${ART.scenes.map((s) => '`' + s + '`').join(', ')}\n`;
console.log(out);
