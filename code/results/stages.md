# A course in time asked with a sentence: results

Written by `node run_stages.js report`. 10 sentences. The plan is read from the sentence with no language model (`flPlanRead`), the rules are the hand-written rules of each word with the stage as one more condition (`flPlanRules`), and the sound is measured against the plan (`ftStages`). Strengths tuned on seed 1; everything below is on seeds 11, 12 and 13.

**These are measurements of the sound against the plan. Whether each plan says what its sentence says is for a person to read; the plans are printed below. Nobody has listened. The sentences were written by the implementing agent, except r1 and r2, which are Rodrigo's.**

- **Flat**: the same words with the hand-written rules and no plan (what the system did before).
- **Error**: distance of each word from what the plan asks in each stage, as a share of the word's range, mean over stages and words.
- **Order**: where the plan changes a word by a quarter or more from one stage to the next, the tuning measure moves the same way by a tenth of the range or more.
- **Check**: the same direction on the check measure, which the tuning never sees.
- **Level**: silent stages at least 30 dB under the loudest stage.

| Sentence | Stages | Error flat | Error plan | Error plan, tuned | Order flat | Order plan | Order tuned | Check tuned | Level tuned |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s07 "a hollow tone that slowly becomes metallic" | 2 | 93 % | 25 % | 2 % | 0 of 6 | 6 of 6 | 6 of 6 | 6 of 6 | none asked |
| s08 "it begins pulsing and ends airy" | 2 | 83 % | 16 % | 2 % | 0 of 6 | 6 of 6 | 6 of 6 | 6 of 6 | none asked |
| s12 "a smooth texture of grains that slowly thins out until it is sparse" | 2 | 129 % | 22 % | 22 % | 3 of 6 | 6 of 6 | 5 of 6 | 3 of 6 | none asked |
| s16 "it starts as an ordered flock and gradually falls apart into disorder" | 2 | 33 % | 3 % | 3 % | 0 of 6 | 6 of 6 | 6 of 6 | 6 of 6 | none asked |
| s17 "chaos at first; little by little the partials agree on a direction" | 2 | 41 % | 10 % | 11 % | 3 of 9 | 9 of 9 | 9 of 9 | 9 of 9 | none asked |
| s20 "a flock of grains that scatters when it is disturbed near the end" | 2 | 28 % | 10 % | 10 % | 3 of 9 | 9 of 9 | 9 of 9 | 3 of 9 | none asked |
| r1 "I want a sound that starts chaotic, then calms down and then simply disappears" | 3 | 49 % | 8 % | 8 % | 0 of 9 | 9 of 9 | 9 of 9 | 9 of 9 | 3 of 3 |
| r2 "quiero un sonido que comience caótico, después se calme y después simplemente desaparezca" | 3 | 49 % | 8 % | 8 % | 0 of 9 | 9 of 9 | 9 of 9 | 9 of 9 | 3 of 3 |
| r3 "a calm flock that suddenly becomes chaotic" | 2 | 44 % | 6 % | 8 % | 0 of 12 | 12 of 12 | 11 of 12 | 9 of 12 | none asked |
| r4 "hollow at first, then metallic, then a turbulent cloud, then the partials settle into a flock, and finally it fades out" | 5 | 63 % | 36 % | 33 % | 4 of 21 | 16 of 21 | 15 of 21 | 14 of 21 | 3 of 3 |
| **all** | | 61 % | 14 % | 11 % | 13 of 93 | 88 of 93 | 85 of 93 | 74 of 93 | |

## The plans, and where the sound missed them

### s07: "a hollow tone that slowly becomes metallic"

additive, 8 s. Tuning: 25 renders, 4 s; strengths hollow@1 x0.79, metallic@2 x0.49.

```
1. hollow: 50 % (4.0 s), hollow 0.75
2. becomes metallic: 50 % (4.0 s), metallic 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 hollow | hollow | 0.75 | 21.94 | 23.24, 22.64, 23.03 | 3 % |
| 1 hollow | metallic | 0 | 0.16 | 0.16, 0.16, 0.16 | 0 % |
| 2 becomes metallic | hollow | 0 | -2.25 | -2.47, -2.86, -2.57 | 1 % |
| 2 becomes metallic | metallic | 0.75 | 15.04 | 16.44, 15.93, 16.31 | 6 % |

### s08: "it begins pulsing and ends airy"

additive, 8 s. Tuning: 25 renders, 5 s; strengths pulsing@1 x0.56, airy@2 x1.26.

```
1. pulsing: 50 % (4.0 s), pulsing 0.75
2. airy: 50 % (4.0 s), airy 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 pulsing | pulsing | 0.75 | 0.75 | 0.79, 0.79, 0.79 | 4 % |
| 1 pulsing | airy | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 airy | pulsing | 0 | 0.00 | 0.04, 0.05, 0.04 | 4 % |
| 2 airy | airy | 0.75 | 0.11 | 0.11, 0.11, 0.11 | 1 % |

### s12: "a smooth texture of grains that slowly thins out until it is sparse"

granular, 8 s. Tuning: 21 renders, 4 s; strengths grainy@1 x0.70, sparse@2 x1.00.

```
1. smooth texture grains: 50 % (4.0 s), grainy 0.75
2. thins until sparse: 50 % (4.0 s), sparse 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 smooth texture grains | grainy | 0.75 | 1.17 | 0.90, 0.89, 0.86 | 34 % |
| 1 smooth texture grains | sparse | 0 | 0.00 | 0.01, 0.01, 0.01 | 3 % |
| 2 thins until sparse | grainy | 0 | 0.49 | 0.65, 0.73, 0.80 | 24 % |
| 2 thins until sparse | sparse | 0.75 | 0.22 | 0.19, 0.14, 0.10 | 27 % |

Order not met: seed 13: grainy from stage 1 to 2 was asked to fall and moved -7 % of its range.

### s16: "it starts as an ordered flock and gradually falls apart into disorder"

additive, 32 s. Tuning: 21 renders, 22 s; strengths aligned@1 x0.56, agitated@2 x1.00.

```
1. ordered flock: 50 % (16.0 s), aligned 0.75
2. falls apart disorder: 50 % (16.0 s), agitated 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 ordered flock | aligned | 0.75 | 0.76 | 0.78, 0.62, 0.80 | 7 % |
| 1 ordered flock | agitated | 0 | 0.00 | 0.03, 0.03, 0.03 | 1 % |
| 2 falls apart disorder | aligned | 0 | 0.20 | 0.18, 0.28, 0.20 | 4 % |
| 2 falls apart disorder | agitated | 0.75 | 3.75 | 3.73, 3.65, 3.67 | 1 % |

### s17: "chaos at first; little by little the partials agree on a direction"

additive, 32 s. Tuning: 31 renders, 41 s; strengths swarming@1 x0.39, shimmering@1 x1.00, agitated@1 x1.00, aligned@2 x1.60.

```
1. chaos: 50 % (16.0 s), swarming 1, shimmering 1, agitated 1
2. partials agree direction: 50 % (16.0 s), aligned 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 chaos | shimmering | 1 | 0.80 | 0.77, 0.84, 0.85 | 5 % |
| 1 chaos | aligned | 0 | 0.20 | 0.22, 0.19, 0.28 | 4 % |
| 1 chaos | agitated | 1 | 5.00 | 4.92, 5.02, 5.04 | 1 % |
| 2 partials agree direction | shimmering | 0 | 0.00 | 0.34, 0.38, 0.23 | 39 % |
| 2 partials agree direction | aligned | 0.75 | 0.76 | 0.85, 0.96, 0.89 | 14 % |
| 2 partials agree direction | agitated | 0 | 0.00 | 0.02, 0.00, 0.03 | 0 % |

### s20: "a flock of grains that scatters when it is disturbed near the end"

granular, 32 s. Tuning: 31 renders, 36 s; strengths grainy@1 x0.89, aligned@1 x0.56, agitated@2 x1.00.

```
1. flock grains: 50 % (16.0 s), grainy 0.75, aligned 0.75
2. scatters disturbed: 50 % (16.0 s), agitated 0.75, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 flock grains | grainy | 0.75 | 1.17 | 0.97, 0.90, 0.85 | 31 % |
| 1 flock grains | aligned | 0.75 | 0.76 | 0.78, 0.62, 0.80 | 7 % |
| 1 flock grains | agitated | 0 | 0.00 | 0.03, 0.03, 0.03 | 1 % |
| 2 scatters disturbed | grainy | 0 | 0.49 | 0.36, 0.41, 0.32 | 17 % |
| 2 scatters disturbed | aligned | 0 | 0.20 | 0.18, 0.28, 0.20 | 4 % |
| 2 scatters disturbed | agitated | 0.75 | 3.75 | 3.73, 3.65, 3.67 | 1 % |

### r1: "I want a sound that starts chaotic, then calms down and then simply disappears"

additive, 32 s. Tuning: 31 renders, 41 s; strengths swarming@1 x1.00, shimmering@1 x1.00, agitated@1 x1.00, calm@2 x0.63, calm@3 x1.00.

```
1. chaotic: 40 % (12.8 s), swarming 1, shimmering 1, agitated 1
2. calms: 40 % (12.8 s), calm 0.75, reached gradually
3. disappears: 20 % (6.4 s), calm 0.75, silent, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 chaotic | shimmering | 1 | 0.80 | 0.79, 0.86, 0.87 | 6 % |
| 1 chaotic | agitated | 1 | 5.00 | 4.96, 5.06, 4.91 | 1 % |
| 1 chaotic | calm | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 calms | shimmering | 0 | 0.00 | 0.26, 0.23, 0.37 | 36 % |
| 2 calms | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 calms | calm | 0.75 | 0.75 | 0.84, 0.82, 0.81 | 7 % |
| 3 disappears (silent, 59, 61, 61 dB under) | shimmering | 0 | 0.00 | 0.09, 0.10, 0.09 | not counted |
| 3 disappears (silent, 59, 61, 61 dB under) | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | not counted |
| 3 disappears (silent, 59, 61, 61 dB under) | calm | 0.75 | 0.75 | 0.96, 0.97, 0.93 | not counted |

### r2: "quiero un sonido que comience caótico, después se calme y después simplemente desaparezca"

additive, 32 s. Tuning: 31 renders, 42 s; strengths swarming@1 x1.00, shimmering@1 x1.00, agitated@1 x1.00, calm@2 x0.63, calm@3 x1.00.

```
1. caotico: 40 % (12.8 s), swarming 1, shimmering 1, agitated 1
2. calme: 40 % (12.8 s), calm 0.75, reached gradually
3. desaparezca: 20 % (6.4 s), calm 0.75, silent, reached gradually
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 caotico | shimmering | 1 | 0.80 | 0.79, 0.86, 0.87 | 6 % |
| 1 caotico | agitated | 1 | 5.00 | 4.96, 5.06, 4.91 | 1 % |
| 1 caotico | calm | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 calme | shimmering | 0 | 0.00 | 0.26, 0.23, 0.37 | 36 % |
| 2 calme | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 calme | calm | 0.75 | 0.75 | 0.84, 0.82, 0.81 | 7 % |
| 3 desaparezca (silent, 59, 61, 61 dB under) | shimmering | 0 | 0.00 | 0.09, 0.10, 0.09 | not counted |
| 3 desaparezca (silent, 59, 61, 61 dB under) | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | not counted |
| 3 desaparezca (silent, 59, 61, 61 dB under) | calm | 0.75 | 0.75 | 0.96, 0.97, 0.93 | not counted |

### r3: "a calm flock that suddenly becomes chaotic"

additive, 32 s. Tuning: 31 renders, 51 s; strengths aligned@1 x0.63, calm@1 x0.63, swarming@2 x0.63, shimmering@2 x1.60, agitated@2 x1.00.

```
1. calm flock: 50 % (16.0 s), aligned 0.75, calm 0.75
2. suddenly becomes chaotic: 50 % (16.0 s), swarming 1, shimmering 1, agitated 1, reached abruptly
```

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 calm flock | shimmering | 0 | 0.00 | 0.10, 0.12, 0.09 | 13 % |
| 1 calm flock | aligned | 0.75 | 0.76 | 0.75, 0.32, 0.76 | 16 % |
| 1 calm flock | agitated | 0 | 0.00 | 0.04, 0.04, 0.03 | 1 % |
| 1 calm flock | calm | 0.75 | 0.75 | 0.65, 0.65, 0.64 | 10 % |
| 2 suddenly becomes chaotic | shimmering | 1 | 0.80 | 0.90, 0.96, 1.01 | 19 % |
| 2 suddenly becomes chaotic | aligned | 0 | 0.20 | 0.23, 0.25, 0.21 | 3 % |
| 2 suddenly becomes chaotic | agitated | 1 | 5.00 | 4.99, 5.02, 5.02 | 0 % |
| 2 suddenly becomes chaotic | calm | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |

Order not met: seed 12: aligned from stage 1 to 2 was asked to fall and moved -7 % of its range.

### r4: "hollow at first, then metallic, then a turbulent cloud, then the partials settle into a flock, and finally it fades out"

granular, 32 s. Tuning: 31 renders, 55 s; strengths hollow@1 x1.00, metallic@2 x0.39, scattered@3 x1.60, agitated@3 x0.63, aligned@4 x0.39, calm@4 x2.56, aligned@5 x1.00, calm@5 x1.00.

```
1. hollow: 20 % (6.4 s), hollow 0.75
2. metallic: 20 % (6.4 s), metallic 0.75, reached gradually
3. turbulent cloud: 20 % (6.4 s), scattered 0.75, agitated 0.75, reached gradually
4. partials settle flock: 20 % (6.4 s), aligned 0.75, calm 0.75, reached gradually
5. fades: 20 % (6.4 s), aligned 0.75, calm 0.75, silent, reached gradually
```

Warnings given by the system: Stage 4 (partials settle flock) asks for order among the particles and lasts 6.4 s. Order takes up to 10 s to form: make the sound longer or give this stage a larger share.

| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |
| --- | --- | --- | --- | --- | --- |
| 1 hollow | hollow | 0.75 | 21.91 | 9.63, 9.90, 9.47 | 38 % |
| 1 hollow | metallic | 0 | 41.94 | 35.24, 35.69, 35.52 | 31 % |
| 1 hollow | aligned | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 1 hollow | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 1 hollow | calm | 0 | 1.00 | 1.00, 1.00, 1.00 | 0 % |
| 2 metallic | hollow | 0 | -2.35 | -2.50, -2.73, -2.50 | 1 % |
| 2 metallic | metallic | 0.75 | 25.49 | 56.94, 58.44, 57.47 | 142 % |
| 2 metallic | aligned | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 metallic | agitated | 0 | 0.00 | 0.00, 0.00, 0.00 | 0 % |
| 2 metallic | calm | 0 | 1.00 | 1.00, 1.00, 1.00 | 0 % |
| 3 turbulent cloud | hollow | 0 | -2.35 | -2.26, -1.92, -0.07 | 3 % |
| 3 turbulent cloud | metallic | 0 | 41.94 | 134.54, 151.13, 110.63 | 200 % |
| 3 turbulent cloud | aligned | 0 | 0.20 | 0.18, 0.20, 0.25 | 2 % |
| 3 turbulent cloud | agitated | 0.75 | 3.75 | 2.29, 2.36, 2.31 | 29 % |
| 3 turbulent cloud | calm | 0 | 0.00 | 0.03, 0.00, 0.00 | 1 % |
| 4 partials settle flock | hollow | 0 | -2.35 | -2.47, -4.35, 1.37 | 5 % |
| 4 partials settle flock | metallic | 0 | 41.94 | 62.81, 68.88, 116.07 | 135 % |
| 4 partials settle flock | aligned | 0.75 | 0.76 | 0.12, 0.27, 0.25 | 58 % |
| 4 partials settle flock | agitated | 0 | 0.00 | 0.01, 0.01, 0.01 | 0 % |
| 4 partials settle flock | calm | 0.75 | 0.75 | 0.84, 0.80, 0.81 | 7 % |
| 5 fades (silent, 61, 62, 61 dB under) | hollow | 0 | -2.35 | -2.88, -5.56, -2.80 | not counted |
| 5 fades (silent, 61, 62, 61 dB under) | metallic | 0 | 41.94 | 67.41, 116.82, 54.50 | not counted |
| 5 fades (silent, 61, 62, 61 dB under) | aligned | 0.75 | 0.76 | 0.61, 0.38, 0.81 | not counted |
| 5 fades (silent, 61, 62, 61 dB under) | agitated | 0 | 0.00 | 0.04, 0.04, 0.03 | not counted |
| 5 fades (silent, 61, 62, 61 dB under) | calm | 0.75 | 0.75 | 0.60, 0.61, 0.60 | not counted |

Order not met: seed 11: metallic from stage 2 to 3 was asked to fall and moved 354 % of its range; seed 11: aligned from stage 3 to 4 was asked to rise and moved -7 % of its range; seed 12: metallic from stage 2 to 3 was asked to fall and moved 399 % of its range; seed 12: aligned from stage 3 to 4 was asked to rise and moved 7 % of its range; seed 13: metallic from stage 2 to 3 was asked to fall and moved 237 % of its range; seed 13: aligned from stage 3 to 4 was asked to rise and moved -0 % of its range.
