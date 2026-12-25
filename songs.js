/* songs.js: the album. For each song: its bird, what its feather is made of (nanometres), its sky, its words.
   LOCAL ONLY. Unreleased: never put this folder on a link.
   how: "read" the numbers are from a paper about this bird; "borrowed" from a relative; "chosen" by me until somebody finds them. */
window.SONGS = [
  { title: 'this is it', who: 'hummingbird', scan: 'hummingbird', bird: 'Anna\u2019s hummingbird', signs: 'sun eye horn spiral star', how: 'read', why: 'the clown: a red nose for a throat, and black until it turns to face you', cold: .4,
    // twelve layers of hollow pancakes in the throat, about 210 nm apart, red near 640 (Giraldo 2018, numbers rounded by me)
    nm: { kind: 'layers', skin: 8, rows: 12, each: [[28, 1, 0], [112, .35, .60], [28, 1, 0], [52, 0, 0]] }, words: ['mind', 'rind', 'sunshine', 'wing', 'life', 'ha ha ha ha'],
    sky: { top: [.07, .22, .56], mid: [.24, .58, .86], low: [.98, .74, .62], sun: [-.60, .30], glow: 1.15, moon: .15, stars: .10, water: .55, cloud: .45 } },
  { title: 'many mothers', who: 'duck', bird: 'Shelduck', signs: 'leaf heart egg sun spiral', scan: 'shelduck', how: 'borrowed', why: 'the ducklings of many share a few aunts',
    nm: { kind: 'stack', cortex: 295, radius: 60, vary: .03, across: 139, period: 139, rows: 6 }, words: ['made', 'bread', 'energy', 'many', 'mothers'],
    sky: { top: [.30, .52, .80], mid: [.72, .82, .86], low: [1, .88, .66], sun: [-.80, .30], glow: 1, moon: 0, stars: 0, water: .15, cloud: .8 } },
  { title: 'calving', who: 'diver', bird: 'Bufflehead', signs: 'snow wave drop', scan: 'gull', how: 'borrowed', why: 'a small bird of cold water',
    nm: { kind: 'stack', cortex: 336, radius: 125, vary: .04, across: 262, period: 260, rows: 1 }, words: ['heartbeat', 'real'], few: true, cold: .8,
    sky: { top: [.42, .50, .58], mid: [.66, .73, .78], low: [.82, .87, .89], sun: [-.55, .45], glow: .25, moon: 0, stars: 0, water: .35, cloud: 1 } },
  { title: 'like', who: 'fisher', bird: 'Kingfisher', signs: 'wave fish drop moon sun', scan: 'hummingbird', how: 'chosen', why: 'the sea',
    nm: { kind: 'sponge', apart: 226, radius: 48, vary: .08, grains: 124, index: 1.33 }, words: ['ocean', 'waving', 'breathing', 'treasure', 'ink', 'melting'],
    sky: { top: [.05, .30, .58], mid: [.16, .58, .72], low: [.70, .90, .82], sun: [-.40, .62], glow: 1, moon: 0, stars: 0, water: 1, cloud: .3 } },
  { title: 'canto', who: 'archer', bird: 'Bee-eater', signs: 'leaf wing flame eye sun', guests: [{ who: 'goldleaf', word: 'leaf' }, { who: 'macaw', word: 'wing' }], scan: 'macaw', how: 'chosen', why: 'a bird that eats what stings',
    nm: { kind: 'sponge', apart: 222, radius: 50, vary: .10, grains: 129, index: 1.33 }, words: ['leaf', 'spells', 'heat', 'wing', 'burning', 'sky', 'road'],
    sky: { top: [.26, .10, .12], mid: [.78, .26, .08], low: [1, .66, .18], sun: [-.10, .30], glow: 1.2, moon: 0, stars: 0, water: 0, cloud: .7 } },
  { title: 'so!', who: 'roller', bird: 'Roller', signs: 'star sun spiral wing leaf', scan: 'bullfinch', how: 'chosen', why: 'falls out of the sky for fun',
    nm: { kind: 'sponge', apart: 216, radius: 50, vary: .06, grains: 136, index: 1.33 }, words: ['edge', 'nothing', 'magic', 'life', 'so!'],
    sky: { top: [.10, .34, .74], mid: [.42, .70, .92], low: [.92, .94, .86], sun: [.12, .72], glow: 1.1, moon: .25, stars: 0, water: 0, cloud: .55 } },
  { title: 'if', who: 'raven', bird: 'Raven', signs: 'worm fish eye star flame', guests: [{ who: 'bunny', word: 'bunny' }, { who: 'bunny', at: .84 }], scan: 'crow', how: 'borrowed', why: 'brings presents, eats eyes',
    nm: { kind: 'film', cortex: 265, radius: 110, vary: .2, grains: 34, gain: .15 }, words: ['worm', 'kiss', 'bunny', 'cat', 'wild horse', 'whale', 'if'],
    sky: { top: [.24, .40, .44], mid: [.62, .68, .42], low: [.96, .82, .42], sun: [.45, .48], glow: 1, moon: 0, stars: 0, water: .1, cloud: .6 } },
  { title: 'space coo', who: 'pigeon', bird: 'Pigeon', signs: 'eye spiral sun moon wing', guests: [{ who: 'pigeon', at: .10 }, { who: 'woodpigeon', at: .50 }, { who: 'streetpigeon', word: 'feathers' }], scan: 'streetpigeon', how: 'read', why: 'the grand universal one', eye: true,
    nm: { kind: 'film', cortex: 595, radius: 115, vary: .22, grains: 24 }, words: ['submarine', 'gasoline', 'tangerine', 'disco', 'feathers', 'spirograph'],
    sky: { top: [.20, .10, .34], mid: [.72, .24, .44], low: [1, .58, .26], sun: [.72, .14], glow: 1.2, moon: .4, stars: .15, water: .3, cloud: .5 } },
  { title: 'darkling', who: 'owl', scan: 'snowyowl', bird: 'Barn owl', signs: 'moon wing flame sun wave', how: 'chosen', why: 'white, silent, after dusk', sheen: .15,
    nm: { kind: 'white' }, words: ['darkling', 'lungs', 'wings', 'moon', 'wick', 'sea'],
    sky: { top: [.015, .025, .07], mid: [.05, .09, .19], low: [.20, .20, .30], sun: [1.0, -.35], glow: .3, moon: 1, stars: .5, water: .4, cloud: .35 } },
  { title: 'and all the other stars', who: 'starling', bird: 'Starling', signs: 'sun bone slug flame star heart', scan: 'starling', flock: [34, 214, 402], how: 'read', why: 'it wears them', eye: true,
    nm: { kind: 'stack', cortex: 290, radius: 125, vary: .04, across: 262, period: 260, rows: 1 }, words: ['love', 'sun', 'bones', 'song', 'slug', 'flame', 'tongue', 'world'],
    sky: { top: [.006, .008, .03], mid: [.02, .025, .08], low: [.09, .06, .14], sun: [1.1, -.8], glow: 0, moon: .8, stars: 1, water: .1, cloud: .15 } }
];
