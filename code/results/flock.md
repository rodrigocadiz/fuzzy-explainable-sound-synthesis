# Collective rules: results

Written by `node run_flock.js report` from the json files in this folder. The numbers describe the state of the particles and, where said, measures of the sound. None of them says how anything sounds.

## Order against agitation (aligned at 1)

Mean polarization over the second half of each run (60 s; 30 s for 96 particles). Last column: the same runs with rule L1 switched off.

| agitated | 24 particles | 48 particles | 96 particles | 24 particles, L1 off |
|---|---|---|---|---|
| 0.0 | 1.00 (5 seeds) | 1.00 (5 seeds) | 1.00 (5 seeds) | 0.18 |
| 0.1 | 0.99 (5 seeds) | 0.99 (5 seeds) | 0.99 (5 seeds) | 0.16 |
| 0.2 | 0.92 (5 seeds) | 0.94 (5 seeds) | 0.96 (5 seeds) | 0.19 |
| 0.3 | 0.84 (5 seeds) | 0.87 (5 seeds) | 0.88 (5 seeds) | 0.20 |
| 0.4 | 0.58 (5 seeds) | 0.63 (5 seeds) | 0.70 (5 seeds) | 0.20 |
| 0.5 | 0.45 (5 seeds) | 0.38 (5 seeds) | 0.38 (5 seeds) | 0.20 |
| 0.6 | 0.40 (5 seeds) | 0.31 (5 seeds) | 0.26 (5 seeds) | 0.20 |
| 0.7 | 0.38 (5 seeds) | 0.28 (5 seeds) | 0.22 (5 seeds) | 0.20 |
| 0.8 | 0.37 (5 seeds) | 0.27 (5 seeds) | 0.21 (5 seeds) | 0.20 |
| 0.9 | 0.36 (5 seeds) | 0.26 (5 seeds) | 0.20 (5 seeds) | 0.20 |
| 1.0 | 0.34 (5 seeds) | 0.25 (5 seeds) | 0.19 (5 seeds) | 0.20 |

## Radius of the neighbourhood

| radius | polarization at agitated 0.3 | seconds until polarization passes 0.9, no agitation (five seeds) |
|---|---|---|
| 0.05 | 0.25 | 46, never, 42, never, 58 |
| 0.08 | 0.43 | 43, never, 60, 34, 25 |
| 0.12 | 0.50 | 27, 75, 18, 23, 18 |
| 0.18 | 0.65 | 8, 12, 23, 9, 22 |
| 0.25 | 0.84 | 3, 3, 4, 10, 5 |
| 0.35 | 0.89 | 2, 2, 3, 4, 2 |
| 0.5 | 0.91 | 1, 2, 2, 1, 2 |

## Switching one rule off

Words: aligned 1, gathered 0.3, agitated 0.2. Five seeds, 60 s.

| rule off | polarization | speed (cruise speeds) | groups at the end |
|---|---|---|---|
| none | 0.96 | 0.76 | 1.0 |
| L1 | 0.20 | 0.82 | 1.0 |
| L2 | 0.41 | 0.27 | 1.0 |
| L3 | 0.96 | 0.76 | 1.0 |
| C1 | 0.93 | 0.75 | 2.2 |
| C2 | 0.97 | 0.77 | 1.0 |
| T1 | 1.00 | 0.75 | 1.0 |

## Which way the flock goes

Aligned at 1, no agitation, 24 seeds, 60 s. Ordered (polarization above 0.9): 24 of 24. Moving up in pitch: 14; moving down: 10. No rule names a direction.

## Two runs that start one part in a million apart

Distance between the two clouds (plane units, root mean square over particles), mean of five seeds.

| words | 10 s | 20 s | 30 s | 40 s | 50 s | 60 s |
|---|---|---|---|---|---|---|
| aligned | 5.5e-8 | 5.6e-8 | 5.6e-8 | 5.8e-8 | 6.0e-8 | 5.6e-8 |
| aligned, a little agitated | 5.6e-10 | 1.2e-9 | 1.3e-9 | 1.3e-9 | 1.8e-9 | 1.8e-9 |
| drifting | 6.8e-8 | 1.3e-7 | 2.0e-7 | 2.2e-7 | 3.1e-7 | 3.6e-7 |
| aligned and gathered | 9.8e-6 | 9.0e-5 | 3.5e-4 | 4.9e-4 | 5.6e-4 | 4.9e-4 |

## Can the trace say why a particle joined?

Aligned at 1, five seeds, 120 particles in all. 0 had not taken the common direction at 60 s. Of the 111 that took it after the first half second, 111 had rule L1 firing on them during the second before, with at least one near neighbour at that moment.

Groups (particles nearer than half a radius) and polarization over time, seed 1: 1 s: 12 groups, 0.50; 5 s: 8 groups, 0.99; 10 s: 8 groups, 0.99; 20 s: 8 groups, 1.00; 40 s: 8 groups, 1.00; 59 s: 8 groups, 1.00.

Example (seed 1): particle 13 took the common direction at 5.7 s. In the second before, L1 ("IF you want aligned AND a neighbour is near THEN it takes the direction of its neighbours") fired on it at 1.00 and L2 at 0.25; its near neighbours were particles 9, 11, 12, 15, 19, 21, 23.

## Degree is a rate: what is reached depends on the balance

Polarization, rows aligned, columns agitated 0, 0.25, 0.5, 0.75, 1.

| aligned | 0 | 0.25 | 0.5 | 0.75 | 1 |
|---|---|---|---|---|---|
| 0.25 | 0.96 | 0.28 | 0.26 | 0.25 | 0.23 |
| 0.5 | 1.00 | 0.45 | 0.31 | 0.29 | 0.27 |
| 0.75 | 1.00 | 0.78 | 0.37 | 0.33 | 0.31 |
| 1 | 1.00 | 0.90 | 0.44 | 0.37 | 0.34 |

Near neighbours per particle, rows gathered, columns agitated 0, 0.25, 0.5, 0.75, 1.

| gathered | 0 | 0.25 | 0.5 | 0.75 | 1 |
|---|---|---|---|---|---|
| 0.25 | 9.2 | 11.9 | 9.1 | 6.0 | 4.3 |
| 0.5 | 9.2 | 11.7 | 11.0 | 9.5 | 8.1 |
| 0.75 | 9.0 | 11.3 | 11.6 | 10.7 | 10.0 |
| 1 | 9.2 | 11.2 | 11.8 | 11.3 | 10.8 |

## The collective words one at a time

Degrees 0, 0.33, 0.66, 1; mean of three seeds; 25 s for the flock to form before 4 s are measured.

| engine | word | tuning measure (state) | values | ordered | check measure (sound) | values | ordered | right direction end to end |
|---|---|---|---|---|---|---|---|---|
| additive | drifting | speedState | 0.00, 0.48, 0.66, 0.75 | yes | noiseShare | 0.000, 0.814, 0.802, 0.843 | no | yes |
| additive | aligned | orderState | 0.00, 1.00, 1.00, 1.00 | no | glideGain | 0.000, 0.090, 0.241, 0.238 | no | yes |
| additive | gathered | gatherState | 1.56, 9.01, 9.20, 9.17 | no | specOccupancy | 0.048, 0.052, 0.049, 0.052 | no | no |
| additive | agitated | kickState | 0.00, 1.62, 3.26, 4.85 | yes | flux | 0.010, 0.235, 0.300, 0.313 | yes | yes |
| granular | drifting | speedState | 0.00, 0.48, 0.66, 0.75 | yes | noiseShare | 0.333, 0.824, 0.803, 0.857 | no | yes |
| granular | aligned | orderState | 0.00, 1.00, 1.00, 1.00 | no | glideGain | 0.000, 0.067, 0.166, 0.162 | no | yes |
| granular | gathered | gatherState | 1.56, 9.01, 9.20, 9.17 | no | specOccupancy | 0.130, 0.102, 0.100, 0.102 | no | yes |
| granular | agitated | kickState | 0.00, 1.62, 3.26, 4.85 | yes | flux | 0.386, 0.458, 0.437, 0.443 | no | yes |
