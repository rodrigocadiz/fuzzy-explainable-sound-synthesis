# How each language model read the sentences

Written by `llm_test/eval.js read` on 2026-12-24. A = the instructions of the page (words, rules, optional stages; 9 worked examples). B = short instructions, plan of stages only, 10 new worked examples. C = B with no worked example. 35 words are asked in the 20 sentences; 6 sentences change over time (10 changes of a word).

| Reader | Condition | Answers read | Asked words found | Words wrongly added | Exactly the right words | Engine as annotated | Changing sentences given 2+ stages | Unchanging sentences given 2+ stages | Changes in the right order | Seconds per answer, median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fixed word list |  | 20 of 20 | 32 of 35 | 8 | 13 of 20 | 18 of 20 | 6 of 6 | 0 of 14 | 10 of 10 |  |
| mistral-small_24b | A | 20 of 20 | 32 of 35 | 14 | 11 of 20 | 20 of 20 | 1 of 6 | 0 of 14 | 2 of 10 | 3.8 |
| mistral-small_24b | B | 20 of 20 | 30 of 35 | 4 | 14 of 20 | 20 of 20 | 6 of 6 | 2 of 14 | 8 of 10 | 1.3 |
| mistral-small_24b | C | 20 of 20 | 29 of 35 | 7 | 11 of 20 | 19 of 20 | 6 of 6 | 3 of 14 | 8 of 10 | 1.6 |
| phi4_14b | A | 20 of 20 | 32 of 35 | 9 | 14 of 20 | 20 of 20 | 2 of 6 | 0 of 14 | 4 of 10 | 2.3 |
| phi4_14b | B | 20 of 20 | 28 of 35 | 10 | 12 of 20 | 20 of 20 | 6 of 6 | 0 of 14 | 10 of 10 | 0.8 |
| phi4_14b | C | 20 of 20 | 25 of 35 | 11 | 8 of 20 | 19 of 20 | 6 of 6 | 1 of 14 | 8 of 10 | 1.0 |
| qwen2.5_1.5b | A | 20 of 20 | 26 of 35 | 29 | 4 of 20 | 20 of 20 | 2 of 6 | 0 of 14 | 2 of 10 | 2.1 |
| qwen2.5_1.5b | B | 20 of 20 | 21 of 35 | 14 | 4 of 20 | 19 of 20 | 6 of 6 | 3 of 14 | 2 of 10 | 0.7 |
| qwen2.5_1.5b | C | 20 of 20 | 9 of 35 | 19 | 3 of 20 | 4 of 20 | 2 of 6 | 2 of 14 | 0 of 10 | 1.0 |
| qwen2.5_14b | A | 20 of 20 | 32 of 35 | 13 | 10 of 20 | 20 of 20 | 2 of 6 | 0 of 14 | 4 of 10 | 3.0 |
| qwen2.5_14b | B | 20 of 20 | 30 of 35 | 3 | 14 of 20 | 20 of 20 | 6 of 6 | 1 of 14 | 10 of 10 | 1.0 |
| qwen2.5_14b | C | 20 of 20 | 23 of 35 | 10 | 8 of 20 | 18 of 20 | 6 of 6 | 2 of 14 | 5 of 10 | 1.3 |
| qwen2.5_32b | A | 20 of 20 | 32 of 35 | 8 | 12 of 20 | 20 of 20 | 1 of 6 | 0 of 14 | 2 of 10 | 5.3 |
| qwen2.5_32b | B | 20 of 20 | 28 of 35 | 6 | 12 of 20 | 20 of 20 | 6 of 6 | 1 of 14 | 9 of 10 | 1.5 |
| qwen2.5_32b | C | 20 of 20 | 26 of 35 | 6 | 11 of 20 | 19 of 20 | 6 of 6 | 1 of 14 | 7 of 10 | 1.8 |
| qwen2.5_7b | A | 20 of 20 | 30 of 35 | 10 | 11 of 20 | 20 of 20 | 5 of 6 | 0 of 14 | 8 of 10 | 2.9 |
| qwen2.5_7b | B | 20 of 20 | 28 of 35 | 5 | 12 of 20 | 20 of 20 | 6 of 6 | 1 of 14 | 7 of 10 | 0.8 |
| qwen2.5_7b | C | 20 of 20 | 25 of 35 | 8 | 10 of 20 | 16 of 20 | 6 of 6 | 0 of 14 | 5 of 10 | 1.1 |
