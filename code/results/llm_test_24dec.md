# Language models as readers of the description: results of 24 December 2026

This file replaces the first version written earlier the same night. Correction: the first version compared the models with the word list as benchmarked on 1 December (25 % error, 48 % on the sentences that do not name the words). Rerun with the present code, the word list ends at 16 % on the first set (9 % and 27 %), so on the first set it is better than every model, not tied.

Run on rfc2 with Ollama 0.20.2: all models Q4_K_M, 100 % on GPU (NVIDIA RTX PRO 6000 Blackwell 96 GB and Quadro RTX 8000 48 GB in the machine; which card served each model was not recorded), temperature 0, seed 1, context 8192, JSON schema of the form. 792 answers (20 + 24 descriptions, 6 models, 3 kinds of instructions), all valid. Two files of the first run (qwen2.5:7b, rule form, s01 and s02) carried a few stray characters after a complete answer because two copies of the script overlapped for about a minute; the complete answer was kept.

A = rule form (the instructions of the page: words, rules, optional stages; 9 worked examples). B = plan form (short instructions, plan of stages only, 10 new worked examples). C = plan form with no worked example.

## Reading, first set (20 descriptions; s01 to s12 name the words)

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

## Reading, second set (24 descriptions; none names the words)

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

## Sound: the reader's words or plan played by the hand-written rules, and rules written by a model

Error and side effect in % of each word's range, with strengths at 1 and after tuning; seed 11; against the annotated degrees. For a controller with a plan, error and side effect are measured with the words of all stages asked together and the course with the plan played. The five model-free controllers of the first set were rerun on 24 December with the present code (results/bench_nomodel_24dec.json). The 1.5B row is the run in the browser of 23 December.

| Controller | Error at 1 | Error tuned | Side effect at 1 | Side effect tuned | No effect | Course as stated |
| --- | --- | --- | --- | --- | --- | --- |
| **First set** | | | | | | |
| Hand-written rules, annotated degrees | 31 | 13 | 46 | 46 | 0 of 35 | 0 of 10 |
| Hand-written rules, word list | 36 | 16 | 46 | 46 | 2 of 40 | 10 of 10 |
| Hand-written rules, plan by Qwen2.5 32.8B | 45 | 27 | 47 | 48 | 1 of 34 | 8 of 10 |
| Hand-written rules, plan by Phi-4 | 46 | 31 | 46 | 45 | 4 of 38 | 10 of 10 |
| Rules written by Qwen2.5 32.8B | 73 | 50 | 45 | 42 | 6 of 40 | 9 of 10 |
| Rules written by Qwen2.5 1.5B, in the browser | 74 | 68 | 17 | 14 | 30 of 51 | 1 of 10 |
| Nearest worked example | 50 | 51 | 38 | 39 | 5 of 41 | 3 of 10 |
| Random rules, annotated degrees | 77 | 78 | 7 | 9 | 65 of 70 | 1 of 20 |
| Random valid answer | 83 | 83 | 22 | 22 | 40 of 40 | 0 of 20 |
| **Second set** | | | | | | |
| Hand-written rules, annotated degrees | 31 | 7 | 32 | 28 | 2 of 34 | 0 of 14 |
| Hand-written rules, word list | 73 | 70 | 15 | 13 | 2 of 11 | 0 of 14 |
| Hand-written rules, plan by Qwen2.5 32.8B | 33 | 11 | 32 | 29 | 2 of 34 | 11 of 14 |
| Hand-written rules, plan by Phi-4 | 45 | 23 | 34 | 30 | 2 of 35 | 10 of 14 |

Also measured on the first set, plan form: Qwen2.5 14.8B 49 > 30 %, Mistral Small 47 > 28 %; and the words of the rule-form answer of Qwen2.5 32.8B played by the hand-written rules: 49 > 28 %.

The descriptions, annotations, instructions and worked examples were drafted by Claude; Rodrigo approved the second set before it was run. The second set paraphrases in places the meanings of the words that the models receive. Measurements, not a judgement of the sound.
