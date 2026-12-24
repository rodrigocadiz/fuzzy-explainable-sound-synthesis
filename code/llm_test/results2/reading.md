# How each language model read the sentences

Written by `llm_test/eval.js read` on 2026-12-24. A = the instructions of the page (words, rules, optional stages; 9 worked examples). B = short instructions, plan of stages only, 10 new worked examples. C = B with no worked example. 34 words are asked in the 24 sentences; 7 sentences change over time (14 changes of a word).

| Reader | Condition | Answers read | Asked words found | Words wrongly added | Exactly the right words | Engine as annotated | Changing sentences given 2+ stages | Unchanging sentences given 2+ stages | Changes in the right order | Seconds per answer, median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fixed word list |  | 24 of 24 | 10 of 34 | 1 | 5 of 24 | 22 of 24 | 0 of 7 | 0 of 17 | 0 of 14 |  |
| mistral-small_24b | A | 24 of 24 | 34 of 34 | 24 | 7 of 24 | 24 of 24 | 1 of 7 | 0 of 17 | 2 of 14 | 4.1 |
| mistral-small_24b | B | 24 of 24 | 31 of 34 | 4 | 20 of 24 | 24 of 24 | 7 of 7 | 1 of 17 | 11 of 14 | 1.1 |
| mistral-small_24b | C | 24 of 24 | 28 of 34 | 12 | 14 of 24 | 24 of 24 | 6 of 7 | 3 of 17 | 6 of 14 | 1.4 |
| phi4_14b | A | 24 of 24 | 30 of 34 | 18 | 13 of 24 | 23 of 24 | 3 of 7 | 0 of 17 | 4 of 14 | 2.6 |
| phi4_14b | B | 24 of 24 | 31 of 34 | 4 | 20 of 24 | 24 of 24 | 7 of 7 | 0 of 17 | 12 of 14 | 0.7 |
| phi4_14b | C | 24 of 24 | 30 of 34 | 9 | 15 of 24 | 22 of 24 | 7 of 7 | 1 of 17 | 12 of 14 | 0.9 |
| qwen2.5_1.5b | A | 24 of 24 | 25 of 34 | 34 | 4 of 24 | 24 of 24 | 2 of 7 | 0 of 17 | 0 of 14 | 2.1 |
| qwen2.5_1.5b | B | 24 of 24 | 20 of 34 | 23 | 4 of 24 | 22 of 24 | 7 of 7 | 6 of 17 | 3 of 14 | 0.9 |
| qwen2.5_1.5b | C | 24 of 24 | 9 of 34 | 34 | 2 of 24 | 9 of 24 | 4 of 7 | 3 of 17 | 0 of 14 | 1.0 |
| qwen2.5_14b | A | 24 of 24 | 30 of 34 | 27 | 6 of 24 | 24 of 24 | 2 of 7 | 0 of 17 | 3 of 14 | 3.3 |
| qwen2.5_14b | B | 24 of 24 | 27 of 34 | 8 | 16 of 24 | 24 of 24 | 7 of 7 | 2 of 17 | 9 of 14 | 1.0 |
| qwen2.5_14b | C | 24 of 24 | 22 of 34 | 14 | 10 of 24 | 20 of 24 | 7 of 7 | 2 of 17 | 7 of 14 | 1.3 |
| qwen2.5_32b | A | 24 of 24 | 29 of 34 | 17 | 7 of 24 | 24 of 24 | 1 of 7 | 0 of 17 | 1 of 14 | 4.9 |
| qwen2.5_32b | B | 24 of 24 | 33 of 34 | 1 | 22 of 24 | 24 of 24 | 7 of 7 | 0 of 17 | 14 of 14 | 1.3 |
| qwen2.5_32b | C | 24 of 24 | 31 of 34 | 4 | 20 of 24 | 23 of 24 | 7 of 7 | 0 of 17 | 13 of 14 | 1.7 |
| qwen2.5_7b | A | 24 of 24 | 30 of 34 | 19 | 11 of 24 | 24 of 24 | 2 of 7 | 1 of 17 | 4 of 14 | 2.3 |
| qwen2.5_7b | B | 24 of 24 | 27 of 34 | 10 | 14 of 24 | 24 of 24 | 7 of 7 | 1 of 17 | 10 of 14 | 0.8 |
| qwen2.5_7b | C | 24 of 24 | 22 of 34 | 25 | 9 of 24 | 22 of 24 | 6 of 7 | 4 of 17 | 6 of 14 | 1.1 |
