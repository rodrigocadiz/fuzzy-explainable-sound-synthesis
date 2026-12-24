# Fuzzy, Explainable and Training-Free Sound Synthesis from Verbal Descriptions

Code, data and audio examples for the article of the same title by Rodrigo F. Cádiz (Pontificia Universidad Católica de Chile), submitted to *Frontiers in Signal Processing* in December 2026.

The method turns a verbal description of a sound into a plan of stages, the plan into fuzzy rules written by hand as sentences, and the rules into sound. The rules control the frequency, level and stereo position of a group of particles, which are sinusoidal partials or streams of grains. A general-purpose language model, used as published, writes the plan. Nothing is trained and no recordings are used.

## Listen

**Listening examples: https://rodrigocadiz.github.io/fuzzy-explainable-sound-synthesis/**

In this repository:

- `index.html`: twelve listening examples. Each one shows a description, the plan that a language model wrote for it, and the resulting sound.
- `app/index.html`: an interactive page. Write a description, see its stages and the rules that are acting at each moment, and change them. This page reads the description with a fixed word list, not with a language model.
- `app/research.html`: the page used during the research (tuning of rule strengths, editing of rules, comparison of controllers).

The pages are plain files and also open from disk.

## Contents

| Folder | What it holds |
| --- | --- |
| `audio/` | The sounds of the listening examples (MP3) |
| `app/` | The interactive pages, as built |
| `code/` | The engine and the rules (`core.js`), the measures (`measures.js`), the tuning (`tune.js`), the forms and the word list (`llm.js`), the comparison of controllers (`bench.js`, `run_bench.js`), and the scripts of the other experiments (`run_*.js`) |
| `code/results/` | The result files behind the tables and figures of the article |
| `code/llm_test/` | The comparison of readers: instructions and worked examples for the language models (`plan_prompt.js`), the second set of descriptions (`sentences2.js`), the script that asks the models (`run.sh`), every answer of every model (`results/` for the first set, `results2/` for the second), and the scripts that measure them |
| `code/simple/`, `code/demo/`, `code/examples/` | The sources from which the pages are built |
| `code/fis/` | The rule bases of the earlier fuzzy particle-based synthesis method (Cádiz and Kendall, 2005) |

## Reproducing the results

The code needs Node.js (version 18 or later) and has no dependencies. Run the commands from `code/`.

**Sounds and measurements.** Every script named `run_*.js` renders and measures sounds with the same engine as the pages and writes its results into `results/`; the comment at the top of each file says what it does. The comparison of controllers is `node run_bench.js run` followed by `node run_bench.js report`. The article uses `results/bench_nomodel_24dec.json`, a run of 24 December 2026 with the present code; `results/bench_nomodel.json` is an earlier run, kept for the record.

**Language models as readers.** The models were served with [Ollama](https://ollama.com) 0.20.2 on one workstation, with temperature 0 and a fixed seed. To repeat the run:

```
cd llm_test
node make_requests.js                       # first set, writes requests/
node make_requests2.js                      # second set, writes requests2/
bash run.sh                                 # asks six models, writes results/
REQ=requests2 OUT=results2 bash run.sh      # the same for the second set
```

`run.sh` downloads the models through Ollama (about 58 GB) and talks only to Ollama on the same machine. The answers saved here can be measured without running any model:

```
node eval.js read                # how each reader read the first set
SET=2 node eval.js read          # the same for the second set
node eval.js sound <model>       # renders and measures every answer (slow)
```

**Listening examples.** `node examples/build_examples.js` writes the page and its sounds beside the script; it needs `ffmpeg`.

## Notes

- The descriptions of both sets, their annotations, and the instructions and worked examples given to the language models were drafted with a generative language model (Claude, Anthropic) under the author's direction and approved by the author. Comments in the code record this.
- Two answer files of the first run (`llm_test/results/qwen2.5_7b/A_s01.json` and `A_s02.json`) carried a few stray characters after a complete answer, because two copies of the script overlapped for about a minute. The complete answer was kept.
- The sounds of the listening examples were rendered with all rule strengths at 1, without tuning.

## Licence

Code: MIT (`LICENSE`). Audio, data and text: CC BY 4.0 (`LICENSE-CONTENT.md`).

## Citation

See `CITATION.cff`. The reference of the article will be added when it is published.
