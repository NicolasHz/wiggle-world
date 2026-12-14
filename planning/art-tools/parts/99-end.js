
  /* ---------- export ---------- */
  // shadow / ghost / grey are drawn into the SVG by paintMode (no CSS filter); ghost only needs the 15% opacity here
  function styleFor(p) { return p && p.ghost ? 'opacity:.15' : null; }
  // the drawing as an svg <g> in a 100 box (for composing inside other art); size 'little' or a number shrinks it onto the ground line
  function gFor(name, p = {}) {
    if (!D[name]) return null;
    let g = paintMode(D[name](p), p);
    const k = p.size === 'little' ? 0.62 : typeof p.size === 'number' ? p.size : 1;
    if (k !== 1) g = html`<g transform=${about(50, 97, k)}>${g}</g>`;
    return g;
  }
  const obj = {};
  Object.keys(D).forEach((name) => {
    obj[name] = (p = {}) => html`<svg class=${'art art-' + name + (p.shadow ? ' sil' : '') + (p.ghost ? ' ghost' : '') + (p.grey ? ' grey' : '') + (p.cls ? ' ' + p.cls : '')} viewBox="0 0 100 100" style=${styleFor(p)}>${gFor(name, p)}</svg>`;
  });
  // older or alternative names (not listed in ART.list)
  const OBJ_ALIAS = { hat: 'beanie', sunhat: 'sunHat', partyhat: 'partyHat', bowtie: 'bowTie', toybox: 'toyBox', fishbowl: 'fishBowl', can: 'tinCan', paint: 'paintPot', wardrobe: 'closet', boot: 'oldBoot', car: 'toyCar', truck: 'toyTruck', train: 'toyTrain', honeyPot: 'honey', watermelonSlice: 'watermelon', pizzaSlice: 'pizza', bowlFood: 'bowl', kitty: 'cat', puppy: 'dog' };
  Object.keys(OBJ_ALIAS).forEach((a) => { if (!obj[a] && obj[OBJ_ALIAS[a]]) Object.defineProperty(obj, a, { value: obj[OBJ_ALIAS[a]], enumerable: false }); });
  const cats = {};
  Object.keys(META).forEach((n) => (cats[META[n].cat] = cats[META[n].cat] || []).push(n));
  return {
    obj, g: (name, p) => gFor(OBJ_ALIAS[name] && !D[name] ? OBJ_ALIAS[name] : name, p), list: Object.keys(obj), cats, meta: META, PAL, INK, alias: OBJ_ALIAS,
    critter: typeof critter !== 'undefined' ? critter : () => null,
    critterG: typeof critterG !== 'undefined' ? critterG : () => null,
    kinds: typeof KINDS !== 'undefined' ? KINDS : [],
    moods: typeof MOODS !== 'undefined' ? MOODS : [],
    vehicles: typeof VEH !== 'undefined' ? VEH : {},
    scene: typeof scene !== 'undefined' ? scene : () => null,
    scenes: typeof SCENE_LIST !== 'undefined' ? SCENE_LIST : [],
    wiggle: typeof wiggle !== 'undefined' ? wiggle : () => null,
    wiggleG: typeof wiggleG !== 'undefined' ? wiggleG : () => null,
    kidFace: typeof kidFaceG !== 'undefined' ? kidFaceG : null,
    shelf: typeof shelf !== 'undefined' ? shelf : null,
    shapeBox: typeof shapeBox !== 'undefined' ? shapeBox : null,
    styleFor,
  };
})();
