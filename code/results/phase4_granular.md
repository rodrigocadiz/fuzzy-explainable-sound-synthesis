# Granular engine: the same particles as grain streams

Written by `web/run_phase4.js granular` on 2026-12-02. Offline, 48 kHz, 110 Hz, 24 particles, grain length 40 ms, 25 grains per second per particle. **Measurements only; nobody has listened to this.**

## 1. Every rule alone, particles as grain streams

Same test as section 2 of `phase4.md`: only that rule on, its word at 1, against the plain grain texture, three seeds.

| Rule | Sentence | Claimed | Tuning measure | Check measure |
| --- | --- | --- | --- | --- |
| H1 | IF you want hollow AND my slot is even THEN it fades | oddEvenDb rises | pass (13.3) | oddSharePeaks rises: pass (0.668) |
| H2 | IF you want hollow AND my slot is odd THEN it grows a little | oddEvenDb rises | pass (2.696) | oddSharePeaks rises: pass (0.165) |
| N1 | IF you want nasal AND a formant is near THEN it grows | formantShare rises | pass (0.208) | formantContrastDb rises: pass (6.617) |
| N2 | IF you want nasal AND a formant is far THEN it fades | formantShare rises | pass (0.208) | formantContrastDb rises: pass (6.620) |
| M1 | IF you want metallic AND my register is high THEN it moves well above its harmonic | inharmCents rises | pass (4.953) | periodicity falls: pass (-0.042) |
| M2 | IF you want metallic AND my register is middle THEN it moves slightly above its harmonic | inharmCents rises | pass (19.6) | periodicity falls: pass (-0.008) |
| F1 | IF you want fused AND the shared clock is high THEN it bends up | fusedState rises | pass (10.6) | fusedAudio rises: pass (6.267) |
| F2 | IF you want fused AND the shared clock is low THEN it bends down | fusedState rises | pass (10.6) | fusedAudio rises: pass (6.525) |
| F3 | IF you want fused AND the influence of the cloud on me is low THEN its charge moves toward the cloud | chargeSpread falls | pass (-0.547) | stereoWidth falls: pass (-0.158) |
| S1 | IF you want swarming AND the own clock is high THEN it bends up | swarmState rises | pass (14.4) | swarmAudio rises: pass (10.5) |
| S2 | IF you want swarming AND the own clock is low THEN it bends down | swarmState rises | pass (14.4) | swarmAudio rises: pass (11.2) |
| S3 | IF you want swarming AND the influence of the cloud on me is high THEN its charge moves away from the cloud | chargeSpread rises | pass (0.192) | stereoWidth rises: pass (0.158) |
| P1 | IF you want pulsing AND the pulse clock is low THEN it fades | slowMod rises | pass (1.515) | envAutocorr rises: pass (1.238) |
| Z1 | IF you want shimmering AND the own fast clock is low THEN it fades | shimmer rises | pass (0.835) | flux rises: pass (0.110) |
| A1 | IF you want airy AND my register is high THEN it becomes restless | noiseShare rises | pass (0.017) | flatnessDb rises: pass (27.7) |
| A2 | IF you want airy AND my register is middle THEN it becomes somewhat restless | noiseShare rises | pass (0.027) | flatnessDb rises: pass (23.6) |
| A3 | IF you want airy AND my register is high THEN it spreads into a band of noise | noiseShare rises | pass (0.019) | flatnessDb rises: pass (53.9) |
| A4 | IF you want airy AND my register is middle THEN it spreads somewhat into noise | noiseShare rises | pass (0.054) | flatnessDb rises: pass (56.4) |
| G1 | IF you want grainy THEN its grains get short | fastMod rises | pass (0.496) | envCrest rises: pass (0.969) |
| Q1 | IF you want sparse THEN it gives fewer grains | silenceShare rises | pass (0.198) | eventRate falls: **FAIL** (-2.676) |
| X1 | IF you want scattered THEN its grains come at irregular times | scatterState rises | pass (71.4) | noiseShare rises: pass (0.113) |
| X2 | IF you want scattered AND my register is middle THEN its grains scatter a little in pitch | scatterState rises | pass (71.4) | noiseShare rises: pass (0.113) |
| X3 | IF you want scattered AND my register is high THEN its grains scatter in pitch | scatterState rises | pass (71.4) | noiseShare rises: pass (0.113) |
| D1 | IF you want drifting AND I move slowly THEN it speeds up | speedState rises | pass (0.784) | noiseShare rises: pass (0.472) |
| D2 | IF you want drifting AND I move fast THEN it slows down | speedState rises | pass (0.784) | noiseShare rises: pass (0.472) |
| D3 | IF you want drifting AND my charge is extreme (far left or far right) THEN it turns back toward the centre | speedState rises | pass (0.784) | noiseShare rises: pass (0.472) |
| L2 | IF you want aligned AND I move slowly THEN it speeds up | orderState rises | pass (0.591) | glideGain rises: pass (0.092) |
| L1 | IF you want aligned AND a neighbour is near THEN it takes the direction of its neighbours | orderState rises | pass (0.591) | glideGain rises: pass (0.092) |
| L3 | IF you want aligned AND my charge is extreme (far left or far right) THEN it turns back toward the centre | orderState rises | pass (0.591) | glideGain rises: pass (0.092) |
| C1 | IF you want gathered THEN it moves toward the particles around it | gatherState rises | pass (5.147) | specOccupancy falls: **FAIL** (0.009) |
| C2 | IF you want gathered AND a neighbour is very close THEN it moves away from them | gatherState rises | pass (5.147) | specOccupancy falls: **FAIL** (0.009) |
| T1 | IF you want agitated THEN it is pushed at random | kickState rises | pass (4.893) | flux rises: pass (0.042) |

Passed, out of 32: tuning measure 32, check measure 29.

## 2. Tuning, one word at a time, tested on seeds 11 to 13

| Word | Degree | Error untuned | Error tuned | Strengths | Renders | Seconds | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| hollow | 0.5 | 12 % | 10 % | H1 x4.00, H2 x4.00 | 25 | 3.0 |  |
| hollow | 1 | 61 % | 60 % | H1 x2.25, H2 x4.00 | 29 | 3.5 | target not reached |
| nasal | 0.5 | 23 % | 1 % | N1 x1.66, N2 x0.95 | 25 | 3.0 |  |
| nasal | 1 | 4 % | 2 % | N1 x0.90, N2 x1.00 | 13 | 1.6 |  |
| metallic | 0.5 | 136 % | 71 % | M1 x0.25, M2 x0.25 | 25 | 3.0 | target not reached |
| metallic | 1 | 209 % | 151 % | M1 x0.25, M2 x0.25 | 25 | 3.0 | target not reached |
| fused | 0.5 | 3 % | 1 % | F1 x0.90, F2 x1.00, F3 x1.00 | 25 | 3.0 |  |
| fused | 1 | 6 % | 1 % | F1 x0.90, F2 x1.00, F3 x1.00 | 37 | 4.5 |  |
| swarming | 0.5 | 2 % | 1 % | S1 x1.05, S2 x1.00, S3 x1.00 | 31 | 3.8 |  |
| swarming | 1 | 4 % | 2 % | S1 x1.05, S2 x1.00, S3 x1.00 | 31 | 3.8 |  |
| pulsing | 0.5 | 41 % | 1 % | P1 x0.52 | 15 | 1.8 |  |
| pulsing | 1 | 54 % | 2 % | P1 x0.54 | 13 | 1.6 |  |
| shimmering | 0.5 | 15 % | 3 % | Z1 x0.82 | 7 | 0.9 |  |
| shimmering | 1 | 16 % | 8 % | Z1 x0.90 | 9 | 1.1 |  |
| airy | 0.5 | 76 % | 57 % | A1 x0.25, A2 x0.25, A3 x0.25, A4 x0.25 | 54 | 6.6 | target not reached |
| airy | 1 | 141 % | 118 % | A1 x1.58, A2 x0.25, A3 x0.25, A4 x0.25 | 60 | 7.2 | target not reached |
| grainy | 0.5 | 11 % | 22 % | G1 x0.67 | 3 | 0.4 |  |
| grainy | 1 | 41 % | 38 % | G1 x1.11 | 9 | 0.8 |  |
| sparse | 0.5 | 46 % | 43 % | Q1 x1.05 | 9 | 0.9 |  |
| sparse | 1 | 28 % | 24 % | Q1 x0.90 | 7 | 0.6 |  |
| scattered | 0.5 | 1 % | 2 % | X1 x0.82, X2 x0.82, X3 x1.00 | 19 | 2.5 |  |
| scattered | 1 | 2 % | 3 % | X1 x0.36, X2 x0.82, X3 x1.00 | 31 | 4.1 |  |

## 3. Reading these numbers

- The meaning of each word at degree 1 was defined on the additive engine. A plain grain texture already has more energy between the harmonics than a fully airy additive sound, and more distance to the harmonics than a fully metallic one. For those two words the scale has no meaning here and the errors above only show that. They need their own definition for grain streams, or a definition relative to the plain sound.
- Hollow is limited: 40 ms grains widen every partial, so the even harmonics cannot fall as far as with sines.
- Grainy and sparse are tuned on one seed and tested on others, and the onset times of the grains differ per seed; the strengths do not carry.
