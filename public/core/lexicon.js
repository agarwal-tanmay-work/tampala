// Closed vocabulary. Code (not the model) decides what words mean for the ledger.
const S = {
  person: 'person people man men woman women boy girl kid child children guy lady gentleman someone somebody figure friend uncle aunty auntie stranger adult teenager',
  cyclist: 'cyclist biker rider', umbrella: 'umbrella parasol', dog: 'dog puppy', cat: 'cat kitten',
  bicycle: 'bicycle bike cycle pushbike', car: 'car taxi cab', bus: 'bus', auto: 'rickshaw auto-rickshaw autorickshaw',
  tree: 'tree', bench: 'bench', chair: 'chair stool', table: 'table desk', lamp: 'lamp lamppost streetlight streetlamp',
  bag: 'bag backpack suitcase satchel handbag', balloon: 'balloon', kite: 'kite', ball: 'ball football', cake: 'cake',
  bird: 'bird pigeon crow', hat: 'hat cap', flower: 'flower bouquet rose', guitar: 'guitar', box: 'box parcel package carton',
  cup: 'cup mug', book: 'book notebook', phone: 'phone smartphone mobile', banner: 'banner sign poster',
  door: 'door', window: 'window', cart: 'cart stall', stage: 'stage', candle: 'candle', fountain: 'fountain', mic: 'mic microphone',
};
const C = { red: 'red crimson scarlet maroon', orange: 'orange', yellow: 'yellow golden', green: 'green', blue: 'blue navy turquoise',
  purple: 'purple violet lilac', pink: 'pink', black: 'black', white: 'white', brown: 'brown tan', grey: 'grey gray silver' };
const A = {
  run: 'run runs running ran chase chases chasing chased', walk: 'walk walks walking walked stroll strolled', sit: 'sit sits sitting sat',
  stand: 'stand stands standing stood', ride: 'ride rides riding rode cycled pedalled', fall: 'fall falls falling fell drop drops dropped dropping',
  fly: 'fly flies flying flew float floats floating floated', jump: 'jump jumps jumping jumped', dance: 'dance dances dancing danced',
  sing: 'sing sings singing sang', wave: 'wave waves waving waved', bark: 'bark barks barking barked',
  carry: 'carry carries carrying carried hold holds holding held', give: 'give gives giving gave',
  throw: 'throw throws throwing threw', blow: 'blow blows blowing blew', cut: 'cut cuts cutting', laugh: 'laugh laughs laughing laughed',
  clap: 'clap claps clapping clapped', sleep: 'sleep sleeps sleeping slept', play: 'play plays playing played', roll: 'roll rolls rolling rolled',
  pass: 'pass passes passing passed',
};
const N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const table = o => { const m = new Map(); for (const [k, v] of Object.entries(o)) for (const w of v.split(' ')) m.set(w, k); return m; };
export const SUBJECT = table(S), COLOUR = table(C), ACTION = table(A);
export const SUBJECTS = Object.keys(S), COLOURS = Object.keys(C), ACTIONS = Object.keys(A);
export const words = t => String(t || '').toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+(?:-[a-z]+)*/g) || [];
const PL = w => w.endsWith('ies') ? w.slice(0, -3) + 'y' : /(ss|us|is)$/.test(w) ? w : /(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : w.endsWith('s') ? w.slice(0, -1) : w;
export const singular = w => PL(w);
export const stem = w => { w = PL(w.replace(/'s$/, '')); if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3); else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2); return w.replace(/e$/, ''); };
export const subjectOf = w => SUBJECT.get(w) || SUBJECT.get(PL(w)) || null;
export const colourOf = w => COLOUR.get(w) || null;
export const actionOf = w => ACTION.get(w) || null;
export const numberOf = w => N[w] || (/^\d{1,3}$/.test(w) ? +w : null);
export const placeOf = t => {
  const s = ' ' + String(t).toLowerCase() + ' ';
  const m = s.match(/\b(?:on|at|in) (?:the |my |our )?(?:far |very |extreme )?(left|right|middle|centre|center)\b/) ||
            s.match(/\b(left|right)[- ](?:hand|side|corner|edge)\b/);
  return m ? (m[1].startsWith('cent') ? 'middle' : m[1]) : null;
};
export const HEDGE = /\b(maybe|perhaps|i think|i guess|not sure|unsure|a bit unsure|might|may have|could have|probably|possibly|kind of|sort of|i believe|seemed|looked like|not certain)\b/i;
const NEG_RE = /\b(no|not|never|none|without|didn't|wasn't|weren't|isn't|don't|doesn't|couldn't|can't|nobody|nothing)\b/i;
// "not sure" is a doubt, not a denial
export const negated = t => NEG_RE.test(String(t).replace(/[’‘]/g, "'").replace(/\b(not|wasn't|weren't|isn't) (sure|certain)\b/gi, ''));
export const DONT_KNOW = /^\W*(i )?(really )?(do not|don't|dont|can't|cannot|didn't) (know|remember|recall|see|notice)[^.]*\W*$|^\W*(no idea|nothing( else)?|no|nope|not sure|that's (it|all))\W*$/i;
// split into clauses, keeping the exact source text so quotes stay verifiable
export const sentences = t => String(t || '').split(/(?<=[.!?;])\s+|\n+/).map(s => s.trim()).filter(Boolean);
export const clauses = t => sentences(t).flatMap(s => s.split(/,\s+(?:and\s+|but\s+)?|\s+(?=(?:and then|then|but|while|before|after)\s)/i)).map(s => s.trim()).filter(Boolean);
