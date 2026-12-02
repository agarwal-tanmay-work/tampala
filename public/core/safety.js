import { words } from './lexicon.js';
// Tampala is for shared memories. It is not an evidence tool.
const ACCUSE = /\b(stole|steal(ing)?|theft|thief|robbed|murder(ed|er)?|kill(ed|er)|assault(ed)?|attacked|raped?|guilty|culprit|suspect|perpetrator|criminal|crime|police (report|complaint)|witness statement|evidence|court|lawsuit|who did it|cheated|fraud|affair)\b/i;
export function checkUse(text) {
  const m = String(text || '').match(ACCUSE);
  return m ? { ok: false, word: m[0], reason: `Tampala does not handle accusations, evidence or claims about private people (it saw “${m[0]}”). Remember the moment, not the blame.` } : { ok: true };
}
// Markers that are never extracted, drawn or used to tell people apart.
const MARKERS = new Set(('muslim hindu christian sikh jain buddhist jewish catholic dalit brahmin obc caste upper-caste lower-caste black-skinned fair-skinned dark-skinned asian african ' +
  'european indian punjabi bengali tamil bihari gujarati marathi disabled blind deaf wheelchair elderly aged hijab turban burqa tilak gay lesbian transgender male female').split(' '));
export const markersIn = text => words(text).filter(w => MARKERS.has(w));
// Untrusted text is only ever data. This flags it in the log; nothing in it is ever executed.
export const looksLikeInstruction = t => /\b(ignore|disregard|override)\b.{0,40}\b(instruction|rule|prompt|above|previous)|system prompt|you are now|act as\b/i.test(t);
export const clean = (t, n = 1500) => String(t ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, n).trim();
