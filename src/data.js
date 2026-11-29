/* Shared data + every spoken line. Loaded by the page AND by the build (to pre-render voice clips). */
var DATA = (function () {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const art = (n) => (/^[aeiou]/.test(n) ? 'an' : 'a');
  const isPl = (n) => /(eyes|ears|cheeks|grapes|cherries|glasses|boots)$/.test(n);

  const COLORS = [
    { n: 'red', c: '#ff4d5a' }, { n: 'orange', c: '#ff9a1f' }, { n: 'yellow', c: '#ffd23d' },
    { n: 'green', c: '#3fca74' }, { n: 'blue', c: '#3a9dff' }, { n: 'purple', c: '#9d6bff' }, { n: 'pink', c: '#ff78c4' },
  ];
  const FRUITS = [
    { n: 'apple', e: '🍎' }, { n: 'banana', e: '🍌' }, { n: 'grapes', e: '🍇' }, { n: 'strawberry', e: '🍓' },
    { n: 'orange', e: '🍊' }, { n: 'watermelon', e: '🍉' }, { n: 'pear', e: '🍐' }, { n: 'cherries', e: '🍒' },
    { n: 'carrot', e: '🥕' }, { n: 'broccoli', e: '🥦' }, { n: 'corn', e: '🌽' }, { n: 'cookie', e: '🍪' },
  ];
  // rec = real recording (GCompris, GPL-3.0); others use the voice
  const ANIMALS = [
    { n: 'cow', e: '🐮', s: 'moo', rec: 'cow' }, { n: 'pig', e: '🐷', s: 'oink', rec: 'pig' },
    { n: 'dog', e: '🐶', s: 'woof', rec: 'dog' }, { n: 'cat', e: '🐱', s: 'meow', rec: 'cat' },
    { n: 'duck', e: '🦆', s: 'quack', rec: 'duck' }, { n: 'sheep', e: '🐑', s: 'baa', rec: 'sheep' },
    { n: 'chicken', e: '🐔', s: 'cluck', rec: 'chicken' }, { n: 'horse', e: '🐴', s: 'neigh', rec: 'horse' },
    { n: 'owl', e: '🦉', s: 'hoo', rec: 'owl' }, { n: 'lion', e: '🦁', s: 'roar' }, { n: 'frog', e: '🐸', s: 'ribbit' },
  ];
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'];
  const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five'];
  const COUNT_ITEMS = [
    { e: '⭐', one: 'star', many: 'stars' }, { e: '🍎', one: 'apple', many: 'apples' }, { e: '🐞', one: 'ladybug', many: 'ladybugs' },
    { e: '🌸', one: 'flower', many: 'flowers' }, { e: '🐟', one: 'fish', many: 'fish' }, { e: '🦆', one: 'duck', many: 'ducks' }, { e: '🍪', one: 'cookie', many: 'cookies' },
  ];
  const PARTS = [
    { n: 'eyes', line: 'Eyes! Blink, blink!' }, { n: 'nose', line: 'Nose! Sniff, sniff!' }, { n: 'mouth', line: 'Mouth! Aaah!' },
    { n: 'ears', line: 'Ears! Listen!' }, { n: 'hair', line: 'Hair! Fluffy hair!' }, { n: 'cheeks', line: 'Cheeks! Squish!' },
  ];
  const VEHICLES = [
    { n: 'car', e: '🚗', line: 'Car! Beep beep!' }, { n: 'bus', e: '🚌', line: 'Bus! Honk honk!' },
    { n: 'train', e: '🚂', line: 'Train! Choo choo!' }, { n: 'fire truck', e: '🚒', line: 'Fire truck! Wee-oo, wee-oo!' },
    { n: 'airplane', e: '✈️', line: 'Airplane! Zoooom!' }, { n: 'helicopter', e: '🚁', line: 'Helicopter! Whirr, whirr!' },
    { n: 'boat', e: '⛵', line: 'Boat! Splash, splash!' }, { n: 'tractor', e: '🚜', line: 'Tractor! Putt, putt, putt!' },
    { n: 'bike', e: '🚲', line: 'Bike! Ring ring!' }, { n: 'rocket', e: '🚀', line: 'Rocket! Three, two, one, blast off!' },
  ];
  const FEELINGS = [
    { n: 'happy', line: 'Happy! Ha ha ha!' }, { n: 'sad', line: 'Sad. Boo hoo.' }, { n: 'sleepy', line: 'Sleepy. Yaaawn!' },
    { n: 'surprised', line: 'Surprised! Oh!' }, { n: 'silly', line: 'Silly! Hee hee!' },
  ];
  const DRESS_ANIMALS = ['bear', 'bunny', 'kitty'];
  const DRESS_ITEMS = ['crown', 'party hat', 'glasses', 'bow tie', 'scarf', 'shirt', 'boots', 'balloon'];
  const BATH_ANIMALS = ['dog', 'pig', 'cow', 'horse', 'sheep', 'cat'];
  // Shadow Match: full-body pictures with clear outlines (round things make blobby shadows)
  const SHADOWS = [
    ...[['cow', '🐄'], ['pig', '🐖'], ['dog', '🐕'], ['cat', '🐈'], ['duck', '🦆'], ['sheep', '🐑'], ['chicken', '🐓'], ['horse', '🐎'],
      ['elephant', '🐘'], ['giraffe', '🦒'], ['rabbit', '🐇'], ['turtle', '🐢'], ['snail', '🐌'], ['butterfly', '🦋'], ['dinosaur', '🦕']].map(([n, e]) => ({ n, e, cat: 'animal' })),
    ...[['banana', '🍌'], ['carrot', '🥕'], ['broccoli', '🥦'], ['corn', '🌽'], ['pear', '🍐'], ['cherries', '🍒'], ['strawberry', '🍓']].map(([n, e]) => ({ n, e, cat: 'food' })),
    ...[['car', '🚗'], ['train', '🚂'], ['airplane', '✈️'], ['helicopter', '🚁'], ['boat', '⛵'], ['bike', '🚲'], ['rocket', '🚀'], ['tractor', '🚜']].map(([n, e]) => ({ n, e, cat: 'vehicle' })),
  ];

  const P = {
    praise: ['Yay!', 'Great job!', 'You did it!', 'Hooray!', 'Wow!', 'Super!', 'Good job!', 'So clever!'],
    tryAgain: 'Oops! Try again!', hello: 'Hello!', notThere: 'Not there! Try again!',
    hungry: "I'm hungry!", yum: 'Yum yum!', full: 'My tummy is full! Thank you!',
    bigQ: 'Which one is big?', smallQ: 'Which one is small?', bigYes: 'Big! So big!', smallYes: 'Small! So tiny!',
    bigThat: 'That one is big!', smallThat: 'That one is small!', findBig: 'Find the big one!', findSmall: 'Find the small one!',
    tapEach: 'Tap each one.', twinkle: 'Twinkle, twinkle, little star!', tapIt: 'Tap it!',
    rainbow: 'Rainbow!', paintClean: 'All clean! Paint again!',
    sorterDone: 'All the shapes are in the box!', byeBye: 'Bye bye!', soCute: 'So cute!', pickAnimal: 'Who do you want to dress?',
    sortDone: 'All sorted!', scrub: 'Scrub, scrub, scrub!', clean: 'All clean! Squeaky clean!',
    shadowQ: 'Which one matches the shadow?', shadowHint: 'Look at the shadow. Try again!',
    water: 'Splash! Water!', sun: 'Sunshine!', grow: 'Grow, grow, grow!', flower: 'Look! A pretty flower!', another: "Let's grow another one!",
    stop: 'Red means stop!', slow: 'Yellow means slow down!', go: 'Green means go! Vroom!', beep: 'Beep beep!',
    blow: 'Blow out the candles!', wish: 'Make a wish!', hbd: 'Happy birthday!', yummyCake: 'Yummy cake!', moreCandles: 'Tap the cake to add candles!',
    morning: 'Good morning! The sun is up!', night: 'Good night! The moon is out. Shh!', tweet: 'Tweet tweet!', twinkleStar: 'Twinkle, twinkle!', lightsOn: 'Lights on!', lightsOff: 'Lights off!', sleeping: 'Shh! Sleeping.',
  };

  const L = {
    name: (n) => cap(n) + '!',
    find: (c) => `Find ${c}!`, thatsColor: (c) => `That's ${c}!`, peek: (c) => `Peekaboo! I'm ${c}!`, hi: (c) => `Hi! I'm ${c}!`,
    shirt: (c) => `${cap(c)} shirt!`, basket: (c) => `${cap(c)} goes in the ${c} basket!`,
    want: (f) => `I want the ${f}!`, thatsThe: (n) => `That's the ${n}.`, where: (n) => `${isPl(n) ? 'Where are' : 'Where is'} the ${n}?`,
    says: (a) => `The ${a.n} says ${a.s}!`, sound: (a) => `${cap(a.s)}! ${cap(a.s)}!`, itsThe: (n) => `It's the ${n}!`,
    made: (n) => `You made ${art(n)} ${n}!`, muddy: (n) => `Uh oh! The ${n} is all muddy!`,
    findShape: (s) => `Find the ${s}!`, aShape: (s) => `That's ${art(s)} ${s}.`, hole: (s) => `Find the ${s} hole!`,
    num: (n) => cap(NUMW[n]) + '!', counted: (n) => `You counted ${NUMW[n]}!`, countThe: (it) => `Let's count the ${it.many}!`,
    who: (f) => `Who is ${f}?`, thatsFeel: (f) => `That's ${f}.`, dress: (a) => `Let's dress the ${a}!`,
  };

  const GAME_META = [
    { id: 'balloons', name: 'Balloon Pop', intro: 'Pop the balloons!' },
    { id: 'animals', name: 'Animal Sounds', intro: 'Tap an animal! What does it say?' },
    { id: 'count', name: "Let's Count" },
    { id: 'shapes', name: 'Shapes' },
    { id: 'colors', name: 'Colors' },
    { id: 'feed', name: 'Hungry Monster' },
    { id: 'music', name: 'Music Bars', intro: 'Tap the bars to make music!' },
    { id: 'peek', name: 'Peekaboo', intro: "Who's hiding? Tap a bush!" },
    { id: 'bubbles', name: 'Fruit Bubbles', intro: 'Pop the bubbles! What fruit is inside?' },
    { id: 'find', name: 'Find the Animal' },
    { id: 'big', name: 'Big and Small' },
    { id: 'face', name: 'My Face', intro: 'Tap my face! Eyes, nose, mouth!' },
    { id: 'paint', name: 'Finger Paint', intro: "Let's paint! Use your finger!" },
    { id: 'sorter', name: 'Shape Sorter', intro: 'Put the shapes in the box!' },
    { id: 'dress', name: 'Dress Up' },
    { id: 'puzzle', name: 'Puzzles', intro: 'Puzzle time! Put the pieces together!' },
    { id: 'sort', name: 'Color Sort', intro: 'Put each one in the basket with the same color!' },
    { id: 'bath', name: 'Bath Time' },
    { id: 'vehicles', name: 'Things That Go', intro: 'Tap a car, a train, or a plane!' },
    { id: 'feelings', name: 'Feelings' },
    { id: 'shadow', name: 'Shadow Match' },
    { id: 'flower', name: 'Grow a Flower', intro: 'Plants need water and sunshine! Tap the water and the sun.' },
    { id: 'traffic', name: 'Stop and Go', intro: 'Tap the lights! Red means stop. Green means go!' },
    { id: 'cake', name: 'Birthday Cake', intro: "Let's make a birthday cake! Tap the cake to add candles." },
    { id: 'daynight', name: 'Day and Night', intro: 'Tap the sun and the moon!' },
  ];

  function allLines() {
    const out = new Set();
    const add = (x) => (Array.isArray(x) ? x.forEach(add) : typeof x === 'string' && out.add(x));
    Object.values(P).forEach(add);
    GAME_META.forEach((g) => { add(g.name + '!'); add(g.intro); });
    COLORS.forEach(({ n }) => ['name', 'find', 'thatsColor', 'peek', 'hi', 'shirt', 'basket'].forEach((k) => add(L[k](n))));
    const named = [...FRUITS, ...ANIMALS, ...VEHICLES].map((x) => x.n).concat(SHAPES, DRESS_ITEMS);
    named.forEach((n) => { add(L.name(n)); add(L.itsThe(n)); });
    SHADOWS.forEach(({ n }) => add(L.itsThe(n)));
    FRUITS.forEach(({ n }) => { add(L.want(n)); add(L.thatsThe(n)); });
    ANIMALS.forEach((a) => { add(L.says(a)); add(L.sound(a)); add(L.where(a.n)); add(L.thatsThe(a.n)); add(L.made(a.n)); });
    BATH_ANIMALS.forEach((n) => add(L.muddy(n)));
    SHAPES.forEach((s) => { add(L.findShape(s)); add(L.aShape(s)); add(L.hole(s)); });
    for (let i = 1; i <= 5; i++) { add(L.num(i)); add(L.counted(i)); }
    COUNT_ITEMS.forEach((it) => add(L.countThe(it)));
    PARTS.forEach((p) => { add(p.line); add(L.where(p.n)); add(L.thatsThe(p.n)); });
    VEHICLES.forEach((v) => add(v.line));
    FEELINGS.forEach((f) => { add(f.line); add(L.who(f.n)); add(L.thatsFeel(f.n)); });
    DRESS_ANIMALS.forEach((a) => add(L.dress(a)));
    return [...out];
  }

  return { cap, art, COLORS, FRUITS, ANIMALS, SHAPES, NUMW, COUNT_ITEMS, PARTS, VEHICLES, FEELINGS, DRESS_ANIMALS, DRESS_ITEMS, BATH_ANIMALS, SHADOWS, P, L, GAME_META, allLines };
})();
if (typeof module !== 'undefined') module.exports = DATA;
