# Dynamics of the 2006 rule bases (first pass)

Written by `web/run_dynamics.js` on 2026-12-01. Port of the Pd system, five particles, 12 initial states. Assumptions of the port apply (Time in 100 steps, an output no rule fires keeps its value, max-df 0.001). **Measurements of the port, not of the original patches, and not a judgement of the sound.**

| Rule base | Time input | Steps | Runs that fall into a cycle | Cycle lengths (steps) | Steps before the cycle, median | Perturbed run (one charge moved by 0.01): returns to the same state | Largest distance reached, median |
| --- | --- | --- | --- | --- | --- | --- | --- |
| part.fis | no | 600 | 12 of 12 | 2, 4 | 28 | 12 of 12 | 0.023 |
| parttime2.fis | yes | 4000 | 12 of 12 | 100 | 200 | 12 of 12 | 0.025 |
| fuzzyparticle.fis | yes | 4000 | 12 of 12 | 100 | 200 | 12 of 12 | 0.010 |

For the bases with Time a cycle is looked for once per turn of the clock, so its length is a multiple of 100 steps.
