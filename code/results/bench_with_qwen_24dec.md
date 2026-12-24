# Head-to-head of controllers on one engine

Written by `web/run_bench.js report` on 2026-12-24. 20 sentences; every answer rendered offline and measured on seed 11 against the word degrees annotated for the sentence. Error = distance of each asked word's tuning measure from its target, as a share of the word's range, capped at 200 %. Side effect = the same distance for the words that were NOT asked. Random controllers: mean of 2 draws.

**Measurements, not a judgement of the sound. The sentences and their annotations were written by the implementing agent and are to be replaced by Rodrigo's.**

| Controller | Error, untuned | Error, tuned | Side effect, untuned | Side effect, tuned | Asked words with no measurable effect | Course in time as the sentence says |
| --- | --- | --- | --- | --- | --- | --- |
| hand | 33 % | 12 % | 47 % | 47 % | 0 of 35 | 0 of 10 |
| lexicon | 45 % | 25 % | 40 % | 40 % | 1 of 32 | 0 of 10 |
| retrieval | 50 % | 51 % | 43 % | 44 % | 4 of 43 | 3 of 10 |
| random | 98 % | 98 % | 62 % | 61 % | 20 of 40 | 0 of 20 |
| randomRules | 61 % | 70 % | 36 % | 37 % | 37 of 70 | 0 of 20 |
| model: Qwen2.5-1.5B-Instruct-q4f16_1-MLC | 74 % | 68 % | 17 % | 14 % | 30 of 51 | 1 of 10 |

## Per sentence: error untuned, then tuned

| Sentence | hand | lexicon | retrieval | random | randomRules | model: Qwen2.5-1.5B-Instruct-q4f16_1-MLC |
| --- | --- | --- | --- | --- | --- | --- |
| s01 "a very hollow tone" (additive) | 32 %, 4 % | 32 %, 4 % | 32 %, 4 % | 104 %, 103 % | 97 %, 100 % | 200 %, 133 % |
| s02 "somewhat nasal, clearly pulsing" (additive) | 37 %, 3 % | 42 %, 5 % | 38 %, 10 % | 53 %, 53 % | 54 %, 54 % | 55 %, 50 % |
| s03 "a metallic sound, like a bell" (additive) | 78 %, 2 % | 78 %, 2 % | 76 %, 80 % | 200 %, 200 % | 12 %, 143 % | 108 %, 34 % |
| s04 "airy and shimmering" (additive) | 66 %, 15 % | 66 %, 15 % | 37 %, 20 % | 114 %, 115 % | 38 %, 38 % | 42 %, 48 % |
| s05 "one fused voice with vibrato, slightly hollow" (additive) | 5 %, 3 % | 15 %, 9 % | 91 %, 77 % | 51 %, 51 % | 35 %, 82 % | 51 %, 50 % |
| s06 "a very unstable crowd of partials, each going its own way" (additive) | 6 %, 4 % | 6 %, 4 % | 100 %, 100 % | 109 %, 113 % | 150 %, 150 % | 100 %, 100 % |
| s07 "a hollow tone that slowly becomes metallic" (additive) | 68 %, 3 % | 68 %, 3 % | 11 %, 6 % | 139 %, 139 % | 42 %, 117 % | 46 %, 63 % |
| s08 "it begins pulsing and ends airy" (additive) | 27 %, 6 % | 27 %, 6 % | 51 %, 36 % | 128 %, 128 % | 44 %, 40 % | 50 %, 61 % |
| s09 "not hollow at all, but very airy" (additive) | 22 %, 5 % | 22 %, 5 % | 100 %, 100 % | 200 %, 200 % | 40 %, 12 % | 100 %, 100 % |
| s10 "a cloud of tiny grains, sparse and scattered" (granular) | 22 %, 8 % | 22 %, 8 % | 28 %, 66 % | 65 %, 65 % | 78 %, 69 % | 41 %, 16 % |
| s11 "grainy and nasal" (granular) | 23 %, 40 % | 23 %, 40 % | 66 %, 66 % | 70 %, 70 % | 83 %, 74 % | 46 %, 54 % |
| s12 "a smooth texture of grains that slowly thins out until it is sparse" (granular) | 19 %, 24 % | 89 %, 6 % | 44 %, 101 % | 71 %, 71 % | 75 %, 75 % | 75 %, 74 % |
| s13 "the partials glide together as one flock" (additive) | 5 %, 5 % | 5 %, 5 % | 5 %, 5 % | 100 %, 100 % | 89 %, 89 % | 100 %, 100 % |
| s14 "every partial wanders off in its own direction, with no order at all" (additive) | 5 %, 2 % | 75 %, 75 % | 0 %, 28 % | 75 %, 75 % | 40 %, 38 % | 75 %, 75 % |
| s15 "a turbulent, disordered cloud" (additive) | 54 %, 27 % | 61 %, 41 % | 63 %, 63 % | 63 %, 63 % | 44 %, 43 % | 63 %, 63 % |
| s16 "it starts as an ordered flock and gradually falls apart into disorder" (additive) | 43 %, 17 % | 40 %, 40 % | 51 %, 47 % | 88 %, 88 % | 68 %, 65 % | 39 %, 53 % |
| s17 "chaos at first; little by little the partials agree on a direction" (additive) | 43 %, 17 % | 88 %, 88 % | 40 %, 40 % | 88 %, 88 % | 68 %, 65 % | 88 %, 88 % |
| s18 "the partials bunch up into a few knots and travel as one" (additive) | 28 %, 15 % | 75 %, 75 % | 46 %, 43 % | 58 %, 58 % | 57 %, 51 % | 75 %, 75 % |
| s19 "like a clarinet heard through a breathing wind" (additive) | 24 %, 16 % | 23 %, 23 % | 44 %, 35 % | 95 %, 94 % | 38 %, 33 % | 43 %, 44 % |
| s20 "a flock of grains that scatters when it is disturbed near the end" (granular) | 43 %, 17 % | 40 %, 40 % | 88 %, 88 % | 88 %, 88 % | 68 %, 65 % | 88 %, 88 % |

## Retrieval: which worked example answered

- s01 "a very hollow tone": "very hollow"
- s02 "somewhat nasal, clearly pulsing": "nasal and pulsing as one voice, then it comes apart into a crowd"
- s03 "a metallic sound, like a bell": "a short struck bell"
- s04 "airy and shimmering": "airy, and the top glitters"
- s05 "one fused voice with vibrato, slightly hollow": "very hollow"
- s06 "a very unstable crowd of partials, each going its own way": "very hollow"
- s07 "a hollow tone that slowly becomes metallic": "a hollow tone that slowly turns metallic and unstable"
- s08 "it begins pulsing and ends airy": "airy, and the top glitters"
- s09 "not hollow at all, but very airy": "very hollow"
- s10 "a cloud of tiny grains, sparse and scattered": "a sparse cloud of tiny grains, scattered, a little metallic"
- s11 "grainy and nasal": "nasal and pulsing as one voice, then it comes apart into a crowd"
- s12 "a smooth texture of grains that slowly thins out until it is sparse": "a sparse cloud of tiny grains, scattered, a little metallic"
- s13 "the partials glide together as one flock": "a flock: the partials glide together as one body"
- s14 "every partial wanders off in its own direction, with no order at all": "a flock: the partials glide together as one body"
- s15 "a turbulent, disordered cloud": "a sparse cloud of tiny grains, scattered, a little metallic"
- s16 "it starts as an ordered flock and gradually falls apart into disorder": "it begins as an ordered flock and slowly falls apart into disorder"
- s17 "chaos at first; little by little the partials agree on a direction": "a flock: the partials glide together as one body"
- s18 "the partials bunch up into a few knots and travel as one": "a flock: the partials glide together as one body"
- s19 "like a clarinet heard through a breathing wind": "very hollow"
- s20 "a flock of grains that scatters when it is disturbed near the end": "a sparse cloud of tiny grains, scattered, a little metallic"

## Reliability of the language model

| Model | Mode | Answers | Valid JSON | Usable (at least one rule in the menus) | Rules written | Rules dropped by the reader | Seconds per answer, median |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Qwen2.5-1.5B-Instruct-q4f16_1-MLC | with the schema | 20 | 20 | 20 | 87 | 0 | 26.3 |
| Qwen2.5-1.5B-Instruct-q4f16_1-MLC | without the schema | 20 | 0 | 0 | 0 | 0 | 9.3 |

## Second reading of the same answers (24 December 2026)

The word degrees written by the model, played by the hand-written rules (the model's own rules ignored): error 61 % untuned, 44 % tuned, side effect 47 %.

| Reader | Asked words found | Words wrongly added | Sentences with exactly the right words |
| --- | --- | --- | --- |
| Language model (Qwen2.5-1.5B) | 26 of 35 | 19 | 7 of 20 |
| Fixed word list | 32 of 35 | 8 | 13 of 20 |

The model wrote a plan of stages for 1 of 20 sentences. The runs without the schema are not valid: the library rejected that request (an error of the page, not of the model). The sentences and annotations were drafted by Claude, and many name the words of the vocabulary, which favours the word list.
