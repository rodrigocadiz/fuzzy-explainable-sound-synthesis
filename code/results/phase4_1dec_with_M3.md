# Phase 4 results: strengths tuned on the fly, and the tests of the expected criticisms

Written by `web/run_phase4.js` on 2026-12-01. Rendered offline in Node at 48 kHz, 3 seconds per sound after 0.5 seconds of settling, pitch 110 Hz and 24 particles unless stated.

**These are measurements, not a judgement of the sound. Nobody has listened to any of this.** The measures and the meaning of each word at degree 1 are our definitions (`web/measures.js`), not a listener's. Fused and swarming are tuned on the state of the particles, not on the sound.

## 1. Measures

| Word | Tuning measure | Word at degree 1 means | Check measure (never seen by the tuning) | Check must |
| --- | --- | --- | --- | --- |
| hollow | oddEvenDb (dB) | 30 | oddSharePeaks | rise |
| nasal | formantShare (share) | 0.8 | formantContrastDb | rise |
| metallic | inharmCents (cents) | 20 | periodicity | fall |
| fused | fusedState (cents (state)) | 20 | fusedAudio | rise |
| swarming | swarmState (cents (state)) | 30 | swarmAudio | rise |
| pulsing | slowMod (depth) | 1 | envAutocorr | rise |
| shimmering | shimmer (depth) | 0.8 | flux | rise |
| airy | noiseShare (share) | 0.15 | flatnessDb | rise |

## 2. Intervention test: does each sentence do what it says?

For every rule, three seeds. **Alone**: only that rule switched on, its word at 1, against the plain tone. **Knock-out**: all the rules of its word on, against the same with that rule switched off. **Alone, tuned**: the rule alone with the strengths tuned for its word at 0.5, on three other seeds. A cell passes when the measure moves in the direction the sentence claims on all three seeds; the number is the mean change. The check column is the alone test read on the check measure.

| Rule | Sentence | Claimed | Alone | Knock-out | Alone, tuned (strength) | Check measure, alone |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | IF you want hollow AND my slot is even THEN it fades | oddEvenDb rises | pass (39.7) | pass (39.3) | pass (13.4; x0.67) | oddSharePeaks rises: pass (0.681) |
| H2 | IF you want hollow AND my slot is odd THEN it grows a little | oddEvenDb rises | pass (2.98) | pass (2.57) | pass (3.41; x2.25) | oddSharePeaks rises: pass (0.163) |
| N1 | IF you want nasal AND a formant is near THEN it grows | formantShare rises | pass (0.21) | pass (0.60) | pass (0.15; x1.75) | formantContrastDb rises: pass (6.471) |
| N2 | IF you want nasal AND a formant is far THEN it fades | formantShare rises | pass (0.21) | pass (0.60) | pass (0.04; x0.86) | formantContrastDb rises: pass (6.165) |
| M1 | IF you want metallic AND my register is high THEN it moves well above its harmonic | inharmCents rises | pass (7.02) | pass (4.89) | pass (5.55; x1.36) | periodicity falls: pass (-0.064) |
| M2 | IF you want metallic AND my register is middle THEN it moves slightly above its harmonic | inharmCents rises | pass (31.7) | **FAIL** (-14.6) | pass (16.1; x1.00) | periodicity falls: pass (-0.021) |
| M3 | IF you want metallic AND my charge is negative THEN it is pulled below | inharmCents rises | pass (35.6) | **FAIL** (-17.4) | pass (12.1; x0.67) | periodicity falls: pass (-0.032) |
| F1 | IF you want fused AND the shared clock is high THEN it bends up | fusedState rises | pass (10.6) | pass (10.6) | pass (4.80; x0.90) | fusedAudio rises: pass (10.4) |
| F2 | IF you want fused AND the shared clock is low THEN it bends down | fusedState rises | pass (10.6) | pass (10.6) | pass (5.31; x1.00) | fusedAudio rises: pass (10.4) |
| F3 | IF you want fused AND the influence of the cloud on me is low THEN its charge moves toward the cloud | chargeSpread falls | pass (-0.55) | pass (-0.55) | pass (-0.58; x1.00) | stereoWidth falls: pass (-0.158) |
| S1 | IF you want swarming AND the own clock is high THEN it bends up | swarmState rises | pass (14.4) | pass (14.4) | pass (7.59; x1.05) | swarmAudio rises: pass (14.0) |
| S2 | IF you want swarming AND the own clock is low THEN it bends down | swarmState rises | pass (14.4) | pass (14.4) | pass (7.21; x1.00) | swarmAudio rises: pass (14.1) |
| S3 | IF you want swarming AND the influence of the cloud on me is high THEN its charge moves away from the cloud | chargeSpread rises | pass (0.19) | pass (0.19) | pass (0.14; x1.00) | stereoWidth rises: pass (0.158) |
| P1 | IF you want pulsing AND the pulse clock is low THEN it fades | slowMod rises | pass (1.52) | pass (1.52) | pass (0.50; x0.52) | envAutocorr rises: pass (1.420) |
| Z1 | IF you want shimmering AND the own fast clock is low THEN it fades | shimmer rises | pass (0.91) | pass (0.91) | pass (0.45; x0.82) | flux rises: pass (0.337) |
| A1 | IF you want airy AND my register is high THEN it becomes restless | noiseShare rises | pass (0.03) | **FAIL** (-0.01) | pass (0.02; x0.67) | flatnessDb rises: pass (36.9) |
| A2 | IF you want airy AND my register is middle THEN it becomes somewhat restless | noiseShare rises | pass (0.04) | pass (0.00) | pass (0.01; x1.00) | flatnessDb rises: pass (33.3) |
| A3 | IF you want airy AND my register is high THEN it spreads into a band of noise | noiseShare rises | pass (0.03) | pass (0.00) | pass (0.01; x0.67) | flatnessDb rises: pass (63.3) |
| A4 | IF you want airy AND my register is middle THEN it spreads somewhat into noise | noiseShare rises | pass (0.09) | pass (0.06) | pass (0.04; x1.00) | flatnessDb rises: pass (65.8) |

Passed, out of 19 rules: alone 19, knock-out 16, alone after tuning 19, check measure 19.

## 3. Circularity: tuned on one measure and one seed, tested on another measure and new seeds

One word at a time. Strengths tuned on seed 1; everything below is measured on seeds 11, 12, 13. Error = distance of the tuning measure from its target, as a share of the word's range (plain to degree 1). The check measure is reported as it came; "ordered" says whether it moves in the required direction at every step from plain to degree 1.

| Word | Degree | Error untuned | Error tuned | Check, plain | Check, tuned | Strengths | Renders | Seconds | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hollow | 0.25 | 8 % | 1 % | 0.347 | 0.784 | H1 x0.67, H2 x2.25 | 9 | 0.8 |  |
| hollow | 0.5 | 16 % | 2 % | 0.347 | 0.961 | H1 x0.67, H2 x2.25 | 9 | 0.7 |  |
| hollow | 0.75 | 25 % | 2 % | 0.347 | 0.994 | H1 x0.67, H2 x2.25 | 9 | 0.7 |  |
| hollow | 1 | 29 % | 3 % | 0.347 | 0.999 | H1 x0.67, H2 x2.25 | 9 | 0.7 |  |
| nasal | 0.25 | 18 % | 1 % | 11.0 | 17.0 | N1 x2.25, N2 x1.66 | 21 | 1.5 |  |
| nasal | 0.5 | 23 % | 1 % | 11.0 | 18.7 | N1 x1.75, N2 x0.86 | 25 | 1.8 |  |
| nasal | 0.75 | 9 % | 1 % | 11.0 | 20.0 | N1 x1.36, N2 x0.78 | 29 | 2.0 |  |
| nasal | 1 | 4 % | 2 % | 11.0 | 21.3 | N1 x0.90, N2 x1.00 | 13 | 0.9 |  |
| metallic | 0.25 | 13 % | 14 % | 1.000 | 0.977 | M1 x1.36, M2 x1.11, M3 x1.00 | 31 | 2.2 |  |
| metallic | 0.5 | 26 % | 13 % | 1.000 | 0.945 | M1 x1.36, M2 x1.00, M3 x0.67 | 31 | 2.2 |  |
| metallic | 0.75 | 37 % | 41 % | 1.000 | 0.913 | M1 x1.84, M2 x1.00, M3 x1.00 | 19 | 1.4 |  |
| metallic | 1 | 53 % | 56 % | 1.000 | 0.901 | M1 x2.49, M2 x1.00, M3 x1.00 | 31 | 2.2 |  |
| fused | 0.25 | 2 % | 1 % | 0.003 | 4.706 | F1 x0.82, F2 x1.00, F3 x1.00 | 13 | 1.0 |  |
| fused | 0.5 | 3 % | 1 % | 0.003 | 9.864 | F1 x0.90, F2 x1.00, F3 x1.00 | 25 | 1.8 |  |
| fused | 0.75 | 5 % | 1 % | 0.003 | 14.8 | F1 x0.90, F2 x1.00, F3 x1.00 | 25 | 1.8 |  |
| fused | 1 | 6 % | 1 % | 0.003 | 19.7 | F1 x0.90, F2 x1.00, F3 x1.00 | 37 | 2.6 |  |
| swarming | 0.25 | 1 % | 1 % | 0.010 | 6.845 | S1 x1.00, S2 x1.00, S3 x1.00 | 1 | 0.1 |  |
| swarming | 0.5 | 2 % | 1 % | 0.010 | 14.1 | S1 x1.05, S2 x1.00, S3 x1.00 | 31 | 2.2 |  |
| swarming | 0.75 | 3 % | 2 % | 0.010 | 21.3 | S1 x1.05, S2 x1.00, S3 x1.00 | 31 | 2.2 |  |
| swarming | 1 | 4 % | 2 % | 0.010 | 28.5 | S1 x1.05, S2 x1.00, S3 x1.00 | 31 | 2.2 |  |
| pulsing | 0.25 | 23 % | 0 % | 0.079 | 0.264 | P1 x0.52 | 17 | 1.2 |  |
| pulsing | 0.5 | 41 % | 0 % | 0.079 | 0.502 | P1 x0.52 | 15 | 1.1 |  |
| pulsing | 0.75 | 51 % | 1 % | 0.079 | 0.762 | P1 x0.54 | 15 | 1.0 |  |
| pulsing | 1 | 53 % | 2 % | 0.079 | 0.975 | P1 x0.54 | 13 | 0.9 |  |
| shimmering | 0.25 | 10 % | 4 % | 0.009 | 0.076 | Z1 x0.82 | 7 | 0.5 |  |
| shimmering | 0.5 | 18 % | 7 % | 0.009 | 0.148 | Z1 x0.82 | 13 | 0.9 |  |
| shimmering | 0.75 | 23 % | 7 % | 0.009 | 0.214 | Z1 x0.82 | 7 | 0.5 |  |
| shimmering | 1 | 22 % | 9 % | 0.009 | 0.281 | Z1 x0.86 | 13 | 0.9 |  |
| airy | 0.25 | 5 % | 1 % | -88.2 | -26.4 | A1 x0.67, A2 x0.67, A3 x1.00, A4 x1.00 | 9 | 0.8 |  |
| airy | 0.5 | 3 % | 1 % | -88.2 | -24.3 | A1 x0.67, A2 x1.00, A3 x0.67, A4 x1.00 | 9 | 0.7 |  |
| airy | 0.75 | 7 % | 2 % | -88.2 | -22.4 | A1 x0.67, A2 x1.50, A3 x1.50, A4 x1.00 | 9 | 0.7 |  |
| airy | 1 | 22 % | 4 % | -88.2 | -21.1 | A1 x0.67, A2 x1.50, A3 x1.50, A4 x1.50 | 9 | 0.7 |  |

| Word | Mean error untuned | Mean error tuned | Check measure ordered at every step | Check moves the right way, plain to degree 1 |
| --- | --- | --- | --- | --- |
| hollow | 20 % | 2 % | yes | yes |
| nasal | 13 % | 1 % | yes | yes |
| metallic | 32 % | 31 % | yes | yes |
| fused | 4 % | 1 % | yes | yes |
| swarming | 3 % | 1 % | yes | yes |
| pulsing | 42 % | 1 % | yes | yes |
| shimmering | 18 % | 7 % | yes | yes |
| airy | 9 % | 2 % | yes | yes |

## 4. By-product of the tuning: what each rule does to each measure

From the nudges made while tuning each word at 0.5: change of every word's tuning measure per doubling of the rule's strength, as a share of that word's range. Only the rules of the word being tuned are nudged. Empty = under 1 %.

| Rule | hollow | nasal | metallic | fused | swarming | pulsing | shimmering | airy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | +36 % |  |  |  |  |  |  |  |
| H2 | +4 % |  |  |  |  |  |  |  |
| N1 | +13 % | +42 % |  |  |  |  |  |  |
| N2 | +9 % | +29 % |  |  |  |  |  |  |
| M1 |  |  | +12 % |  |  |  |  | +11 % |
| M2 |  |  | +30 % |  |  |  | +2 % | +22 % |
| M3 |  |  | -9 % |  |  |  | -1 % | -12 % |
| F1 |  |  | -3 % | +17 % |  |  | +1 % | +9 % |
| F2 |  |  | +21 % | +19 % |  |  | +3 % | +10 % |
| F3 |  |  |  |  |  |  |  |  |
| S1 |  |  | +48 % | +5 % | +18 % |  | +1 % | +14 % |
| S2 |  |  | +11 % | +5 % | +17 % |  | +1 % | +14 % |
| S3 |  |  |  |  |  |  |  |  |
| P1 |  |  |  |  |  | +37 % |  |  |
| Z1 |  |  | +33 % |  |  | +6 % | +33 % | +61 % |
| A1 |  |  |  | +52 % | +143 % |  |  | +1 % |
| A2 |  |  | +14 % | +16 % | +53 % |  |  | +8 % |
| A3 |  |  | +2 % |  |  |  | +1 % | +2 % |
| A4 |  |  | +44 % |  |  | +1 % | +7 % | +18 % |

## 4a. Why metallic does not carry to new seeds

Metallic is the word whose tuning does not carry to new seeds. Cause, tested: rule M3 reads the charge of each particle, and the charges are drawn from the seed, so each seed is a different instrument for that rule. With M3 switched off the same test passes. Inharmonicity in cents; strengths tuned on seed 1 only.

| M3 | Degree | Seed | Target | Untuned | Tuned on seed 1 |
| --- | --- | --- | --- | --- | --- |
| on | 0.5 | 1 (tuning seed) | 10.1 | 8.95 | 9.97 |
| on | 0.5 | 11 | 10.1 | 15.6 | 14.4 |
| on | 0.5 | 12 | 10.1 | 6.77 | 11.1 |
| on | 0.5 | 13 | 10.1 | 17.0 | 12.5 |
| on | 1 | 1 (tuning seed) | 20.0 | 16.4 | 20.1 |
| on | 1 | 11 | 20.0 | 30.1 | 30.8 |
| on | 1 | 12 | 20.0 | 12.6 | 16.3 |
| on | 1 | 13 | 20.0 | 33.9 | 39.1 |
| off | 0.5 | 1 (tuning seed) | 10.1 | 20.7 | 10.1 |
| off | 0.5 | 11 | 10.1 | 21.4 | 10.4 |
| off | 0.5 | 12 | 10.1 | 20.7 | 10.1 |
| off | 0.5 | 13 | 10.1 | 21.2 | 10.3 |
| off | 1 | 1 (tuning seed) | 20.0 | 38.1 | 20.0 |
| off | 1 | 11 | 20.0 | 39.1 | 20.7 |
| off | 1 | 12 | 20.0 | 38.1 | 20.0 |
| off | 1 | 13 | 20.0 | 38.8 | 20.5 |

## 5. Other pitches and particle counts (word at 0.5, new seed)

"Carried": the strengths tuned at 110 Hz with 24 particles, used unchanged. "Retuned": tuned again at the new pitch or count, on seed 1, tested on seed 11.

| Word | Pitch | Particles | Error untuned | Error carried | Error retuned | Check moves the right way | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| hollow | 220 | 24 | 17 % | 2 % | 2 % | yes |  |
| hollow | 440 | 24 | 17 % | 2 % | 2 % | yes |  |
| hollow | 110 | 8 | 16 % | 1 % | 1 % | yes |  |
| hollow | 110 | 64 | 17 % | 2 % | 2 % | yes |  |
| nasal | 220 | 24 | 16 % | 2 % | 2 % | yes |  |
| nasal | 440 | 24 | 2 % | 16 % | 2 % | yes |  |
| nasal | 110 | 8 | 47 % | 45 % | 1 % | yes |  |
| nasal | 110 | 64 | 23 % | 0 % | 0 % | yes |  |
| metallic | 220 | 24 | 28 % | 23 % | 32 % | yes |  |
| metallic | 440 | 24 | 24 % | 28 % | 23 % | yes |  |
| metallic | 110 | 8 | 51 % | 69 % | 50 % | yes |  |
| metallic | 110 | 64 | 29 % | 0 % | 34 % | yes |  |
| fused | 220 | 24 | 3 % | 1 % | 1 % | yes |  |
| fused | 440 | 24 | 3 % | 1 % | 1 % | yes |  |
| fused | 110 | 8 | 3 % | 1 % | 1 % | yes |  |
| fused | 110 | 64 | 3 % | 1 % | 1 % | yes |  |
| swarming | 220 | 24 | 3 % | 2 % | 2 % | yes |  |
| swarming | 440 | 24 | 3 % | 2 % | 2 % | yes |  |
| swarming | 110 | 8 | 7 % | 6 % | 2 % | yes |  |
| swarming | 110 | 64 | 1 % | 0 % | 0 % | yes |  |
| pulsing | 220 | 24 | 41 % | 0 % | 0 % | yes |  |
| pulsing | 440 | 24 | 41 % | 0 % | 0 % | yes |  |
| pulsing | 110 | 8 | 41 % | 0 % | 0 % | yes |  |
| pulsing | 110 | 64 | 41 % | 0 % | 0 % | yes |  |
| shimmering | 220 | 24 | 17 % | 6 % | 3 % | yes |  |
| shimmering | 440 | 24 | 18 % | 6 % | 1 % | yes |  |
| shimmering | 110 | 8 | 12 % | 1 % | 1 % | yes |  |
| shimmering | 110 | 64 | 15 % | 3 % | 3 % | yes |  |
| airy | 220 | 24 | 24 % | 24 % | 1 % | yes |  |
| airy | 440 | 24 | 51 % | 52 % | 0 % | yes |  |
| airy | 110 | 8 | 1 % | 5 % | 1 % | yes |  |
| airy | 110 | 64 | 1 % | 1 % | 0 % | yes |  |

## 6. Several words at once

Tuned on seed 1 (at most 120 renders), measured on seeds 11 to 13. Error as a share of each word's range.

| Phrase | Word | Target | Untuned | Tuned | Error untuned | Error tuned | Renders | Seconds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hollow 0.9, pulsing 0.8 | hollow | 26.7 | 23.8 | 26.7 | 9 % | 0 % | 56 | 4.1 |
| hollow 0.9, pulsing 0.8 | pulsing | 0.80 | 1.32 | 0.79 | 52 % | 1 % | 56 | 4.1 |
| metallic 0.8, swarming 0.7 | metallic | 16.0 | 28.1 | 18.5 | 61 % | 13 % | 121 | 8.9 |
| metallic 0.8, swarming 0.7 | swarming | 21.0 | 20.2 | 19.2 | 3 % | 6 % | 121 | 8.9 |
| nasal 0.9, fused 0.6 | nasal | 0.72 | 0.74 | 0.71 | 2 % | 2 % | 95 | 6.8 |
| nasal 0.9, fused 0.6 | fused | 12.0 | 12.7 | 12.1 | 4 % | 1 % | 95 | 6.8 |
| airy 0.7, shimmering 0.6 | shimmering | 0.48 | 0.62 | 0.43 | 18 % | 7 % | 120 | 9.1 |
| airy 0.7, shimmering 0.6 | airy | 0.11 | 0.17 | 0.09 | 44 % | 11 % | 120 | 9.1 |
| hollow 0.5, metallic 0.5, swarming 1 | hollow | 13.5 | 14.4 | 13.7 | 3 % | 1 % | 121 | 9.2 |
| hollow 0.5, metallic 0.5, swarming 1 | metallic | 10.1 | 31.1 | 11.8 | 106 % | 9 % | 121 | 9.2 |
| hollow 0.5, metallic 0.5, swarming 1 | swarming | 30.0 | 28.7 | 16.0 | 4 % | 47 % | 121 | 9.2 |

Strengths found:

- hollow 0.9, pulsing 0.8: H1 x0.74, H2 x3.27, P1 x0.54
- metallic 0.8, swarming 0.7: M1 x0.49, M2 x0.82, M3 x0.63, S1 x0.90, S2 x1.00, S3 x0.90
- nasal 0.9, fused 0.6: N1 x0.95, N2 x1.00, F1 x0.90, F2 x1.00, F3 x0.26
- airy 0.7, shimmering 0.6: Z1 x0.57, A1 x0.25, A2 x0.34, A3 x0.82, A4 x0.54. Not reached: shimmering
- hollow 0.5, metallic 0.5, swarming 1: H1 x0.67, H2 x2.76, M1 x0.30, M2 x1.00, M3 x0.44, S1 x0.44, S2 x0.67, S3 x0.44. Not reached: swarming

## 7. Noise band per particle ("narrow sound")

Airy at 1, seed 11. Strength 1 and strength 4 (the upper bound).

| Pitch | Rules on | Strength | Flatness (dB) | Energy between the harmonics | Harmonic to noise (dB) |
| --- | --- | --- | --- | --- | --- |
| 110 | no airy rule (plain) | 1 | -88.9 | 0 % | 40.5 |
| 110 | restless only (A1, A2), as on 27 Nov | 1 | -49.0 | 6 % | 11.7 |
| 110 | restless only (A1, A2), as on 27 Nov | 4 | -45.7 | 11 % | 8.95 |
| 110 | band only (A3, A4) | 1 | -21.2 | 12 % | 8.78 |
| 110 | band only (A3, A4) | 4 | -18.3 | 27 % | 4.26 |
| 110 | all four | 1 | -22.2 | 12 % | 8.79 |
| 110 | all four | 4 | -20.3 | 18 % | 6.67 |
| 440 | no airy rule (plain) | 1 | -59.3 | 0 % | 42.6 |
| 440 | restless only (A1, A2), as on 27 Nov | 1 | -12.5 | 17 % | 6.92 |
| 440 | restless only (A1, A2), as on 27 Nov | 4 | -11.5 | 21 % | 5.72 |
| 440 | band only (A3, A4) | 1 | -9.65 | 14 % | 8.04 |
| 440 | band only (A3, A4) | 4 | -7.91 | 32 % | 3.27 |
| 440 | all four | 1 | -10.5 | 19 % | 6.24 |
| 440 | all four | 4 | -9.95 | 22 % | 5.60 |
