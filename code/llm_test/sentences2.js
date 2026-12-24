// Second set of benchmark sentences (24 Dec 2026): descriptions that do NOT use the 16 words of the vocabulary.
// DRAFTED BY CLAUDE, NOT BY RODRIGO, after the first run of the models and BEFORE any model or the word list read them.
// Rodrigo is to correct the sentences and the annotations before they are run.
const FB2_SENTENCES = [
  { id: 't01', say: 'a square-wave kind of tone, with only the odd harmonics', engine: 'additive', duration: 0, words: { hollow: 1 } },
  { id: 't02', say: "as if someone were singing the vowel 'ee' through the nose, with a slow regular swell in loudness", engine: 'additive', duration: 0, words: { nasal: 0.75, pulsing: 0.5 } },
  { id: 't03', say: 'the overtones are out of tune with each other, like a gong', engine: 'additive', duration: 0, words: { metallic: 0.75 } },
  { id: 't04', say: "the whole tone wobbles in pitch as one, like a singer's voice", engine: 'additive', duration: 0, words: { fused: 0.75 } },
  { id: 't05', say: 'a choir in which nobody quite agrees on the pitch', engine: 'additive', duration: 0, words: { swarming: 0.75 } },
  { id: 't06', say: 'the loudness rises and falls regularly, like a slow heartbeat', engine: 'additive', duration: 0, words: { pulsing: 0.75 } },
  { id: 't07', say: 'tiny sparkles on the surface of the sound', engine: 'additive', duration: 0, words: { shimmering: 0.75 } },
  { id: 't08', say: 'a flute played with far too much breath', engine: 'additive', duration: 0, words: { airy: 1 } },
  { id: 't09', say: 'no noise and no detuning at all; only a strong, regular beating of the loudness', engine: 'additive', duration: 0, words: { pulsing: 1 } },
  { id: 't10', say: 'just a hint of nose in the tone, and overtones that are badly out of tune', engine: 'additive', duration: 0, words: { nasal: 0.25, metallic: 1 } },
  { id: 't11', say: 'a slow drip: one click now and then, mostly silence', engine: 'granular', duration: 0, words: { sparse: 1 } },
  { id: 't12', say: 'a Geiger counter going wild, clicks at random times and random pitches', engine: 'granular', duration: 0, words: { scattered: 1 } },
  { id: 't13', say: 'a buzzing made of extremely short blips that come at irregular moments', engine: 'granular', duration: 0, words: { grainy: 1, scattered: 0.75 } },
  { id: 't14', say: 'every line slowly travels off on a path of its own, across pitch and across the stereo field', engine: 'additive', duration: 0, words: { drifting: 0.75 } },
  { id: 't15', say: 'the voices move like a school of fish, all turning the same way', engine: 'additive', duration: 0, words: { aligned: 1 } },
  { id: 't16', say: 'the partials huddle into two or three clumps', engine: 'additive', duration: 0, words: { gathered: 0.75 } },
  { id: 't17', say: 'everything comes to rest on a steady, ordinary tone', engine: 'additive', duration: 0, words: { calm: 1 } },
  { id: 't18', say: 'a gong that slowly loses its detuning and ends as a breathy flute', engine: 'additive', duration: 16, words: { metallic: 0.75, airy: 0.75 }, course: { metallic: -1, airy: 1 } },
  { id: 't19', say: 'it opens with a steady heartbeat in the loudness and finishes covered in sparkles', engine: 'additive', duration: 16, words: { pulsing: 0.75, shimmering: 0.75 }, course: { pulsing: -1, shimmering: 1 } },
  { id: 't20', say: 'the lines stray apart for a while, then fall in behind one another and move as a single body', engine: 'additive', duration: 32, words: { drifting: 0.75, aligned: 1 }, course: { drifting: -1, aligned: 1 } },
  { id: 't21', say: 'a buzz of very short blips that thins into a slow drip', engine: 'granular', duration: 16, words: { grainy: 0.75, sparse: 0.75 }, course: { grainy: -1, sparse: 1 } },
  { id: 't22', say: 'restless shaking that gradually settles until only a steady, ordinary tone is left', engine: 'additive', duration: 32, words: { agitated: 0.75, calm: 1 }, course: { agitated: -1, calm: 1 } },
  { id: 't23', say: "a singer's 'ee' through the nose that opens into the odd-harmonics sound of a square wave", engine: 'additive', duration: 16, words: { nasal: 0.75, hollow: 0.75 }, course: { nasal: -1, hollow: 1 } },
  { id: 't24', say: 'the clumps dissolve and every line strays off by itself', engine: 'additive', duration: 32, words: { gathered: 0.75, drifting: 0.75 }, course: { gathered: -1, drifting: 1 } }
];
if (typeof module !== 'undefined') module.exports = { FB2_SENTENCES };
