// Checks every inline `code` span of art-manifest.md against the live ART registry. Prints unknown names.
global.preact = { h: (t, p, ...c) => ({ t, p, c }) };
global.htm = { bind: (h) => (strings, ...vals) => ({ strings, vals }) };
const fs = require('fs');
const ART = new Function(fs.readFileSync('src/art.js', 'utf8') + '; return ART;')();
const md = fs.readFileSync('planning/art-manifest.md', 'utf8').replace(/```[\s\S]*?```/g, '');
const spans = [...md.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const objNames = new Set([...ART.list, ...Object.keys(ART.alias)]);
const parts = new Set(Object.values(ART.vehicles).flatMap((V) => V.parts.map((p) => p.id)));
const named = new Set([...objNames, ...ART.kinds, 'dog', 'cat', ...ART.moods, ...ART.scenes, ...Object.keys(ART.vehicles), ...parts]);
const COMMON = ['size', 'shadow', 'ghost', 'grey', 'cls'];
const WORDS = new Set(['c', 'c2', 'pat', 'size', 'fit', 'ghost', 'shadow', 'grey', 'cls', 'grow', 'fill', 'open', 'lid', 'weather', 'n', 'eggs', 'hollows', 'rider', 'ears',
  'tail', 'view', 'face', 'fruit', 'fish', 'dark', 'type', 'mood', 'worn', 'look', 'ground', 'glow', 'night', 'inner', 'plain', 'dots', 'stripes', 'sunglasses',
  'head', 'eyes', 'neck', 'body', 'legs', 'feet', 'hands', 'hand', 'circle', 'square', 'triangle', 'heart', 'big', 'little', 'Shape', 'Critter', 'SCENES', 'SceneBg',
  'shapePiece', 'none', 'left', 'right', 'sun', 'snow', 'apples', 'strawberries', 'side', 'true']);
for (const n of Object.keys(ART.meta)) for (const k of Object.keys(ART.meta[n].props || {})) WORDS.add(k);   // documented prop keys
const API = new Set(['ART', 'art', 'hasArt', 'build', 'part', 'whole', 'critter', 'view', 'kind', 'shapeBox', 'shelf', 'NAME']);
const bad = [];
const checkCall = (name, args, span) => {
  if (!objNames.has(name)) { bad.push('unknown object in call: ' + span); return; }
  const real = ART.alias[name] && !ART.meta[name] ? ART.alias[name] : name;
  const props = Object.keys((ART.meta[real] && ART.meta[real].props) || {});
  for (const m of args.matchAll(/([A-Za-z]\w*)\s*:/g)) if (!props.includes(m[1]) && !COMMON.includes(m[1])) bad.push(`prop "${m[1]}" not documented for ${name}: ${span}`);
  for (const m of args.matchAll(/fill:\s*'([^']+)'/g)) if (!['apples', 'strawberries'].includes(m[1]) && !objNames.has(m[1])) bad.push('fill object unknown: ' + span);
};
for (const s of spans) {
  const t = s.trim();
  if (/^\//.test(t)) { const p = t.split(/[ ?*]/)[0]; if (!p.includes('*') && !fs.existsSync(p.replace(/\/\*\.js$/, ''))) bad.push('missing file: ' + t); continue; }
  if (/^#[0-9a-f]{3,6}$/i.test(t) || /^[\d\[\], .()-]+$/.test(t) || /^node -e/.test(t) || /^\?sec=/.test(t)) continue;
  let m;
  if ((m = t.match(/^ART\.(\w+)(?:\.(\w+))?/)) && m[2] !== 'NAME') {
    if (!(m[1] in ART)) bad.push('ART has no ' + m[1] + ': ' + t);
    else if (m[2] && m[1] === 'obj' && !objNames.has(m[2])) bad.push('no object ' + m[2]);
    else if (m[2] && m[1] === 'vehicles' && !ART.vehicles[m[2]]) bad.push('no build ' + m[2]);
    continue;
  }
  if ((m = t.match(/^([a-z]\w*)\((.*)\)$/s))) { if (!API.has(m[1])) checkCall(m[1], m[2], t); continue; }
  if (/^ART\.\w+\.NAME$/.test(t)) continue;
  if (/^[A-Za-z]\w*$/.test(t)) { if (!named.has(t) && !WORDS.has(t) && !API.has(t)) bad.push('unknown name: ' + t); continue; }
  if ((m = t.match(/^'(\w+)'$/))) { if (!named.has(m[1]) && !WORDS.has(m[1])) bad.push('unknown quoted name: ' + t); continue; }
}
// every object, kind, scene and build must be listed in the manifest
for (const n of ART.list) if (!spans.includes(n)) bad.push('object not listed: ' + n);
for (const k of ART.kinds) if (!md.includes('`' + k + '`')) bad.push('kind not listed: ' + k);
for (const sc of ART.scenes) if (!md.includes('`' + sc + '`')) bad.push('scene not listed: ' + sc);
console.log(spans.length + ' code spans checked; ' + (bad.length ? bad.length + ' problems:\n' + bad.join('\n') : 'no problems'));
