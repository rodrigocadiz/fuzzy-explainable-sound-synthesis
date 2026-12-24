#!/usr/bin/env bash
# Sends the 20 benchmark sentences to language models served by Ollama on THIS machine and saves every answer.
# Nothing is opened to the network: Ollama is asked at 127.0.0.1 only.
#   bash run.sh                      all the models below
#   bash run.sh qwen2.5:7b phi4:14b  only these
#   REQ=requests2 OUT=results2 bash run.sh   the second set of descriptions (make_requests2.js writes requests2/)
# It can be stopped and started again: answers already saved are not asked twice.
cd "$(dirname "$0")" || exit 1
HOST=http://127.0.0.1:11434
MODELS=("$@"); [ ${#MODELS[@]} -eq 0 ] && MODELS=(qwen2.5:1.5b qwen2.5:7b qwen2.5:14b qwen2.5:32b phi4:14b mistral-small:24b)
OUT=${OUT:-results}; mkdir -p "$OUT"; LOG=$OUT/log.txt
say() { echo "$(date '+%F %T') $*" | tee -a "$LOG"; }
say "start on $(hostname), $(ollama --version 2>&1 | head -1)"
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader >> "$LOG" 2>&1
if ! curl -s -m 5 $HOST/api/version > /dev/null; then say "Ollama is not running: starting it"; nohup ollama serve > $OUT/ollama_serve.log 2>&1 & sleep 10; fi
curl -s -m 5 $HOST/api/version > /dev/null || { say "STOPPED: Ollama does not answer at $HOST"; exit 1; }
for m in "${MODELS[@]}"; do
  say "model $m: downloading if needed"
  if ! ollama pull "$m" > $OUT/pull.log 2>&1; then say "model $m: could not be downloaded, skipped (see $OUT/pull.log)"; continue; fi
  d=$OUT/$(echo "$m" | tr ':/' '__'); mkdir -p "$d"
  ollama show "$m" > "$d/model_info.txt" 2>&1
  n=0; bad=0
  for f in ${REQ:-requests}/*.json; do
    o="$d/$(basename "$f")"
    if [ -s "$o" ] && grep -q '"message"' "$o"; then n=$((n+1)); continue; fi
    sed "s|__MODEL__|$m|" "$f" | curl -s -m 900 -H 'Content-Type: application/json' -d @- $HOST/api/chat > "$o.tmp"
    if grep -q '"message"' "$o.tmp"; then mv "$o.tmp" "$o"; n=$((n+1)); else mv "$o.tmp" "$o.error"; bad=$((bad+1)); fi
    [ $(( (n+bad) % 10 )) -eq 0 ] && say "model $m: $((n+bad)) of 60"
    [ $((n+bad)) -eq 1 ] && ollama ps >> "$LOG" 2>&1
  done
  say "model $m: $n answers saved, $bad failed"
  ollama stop "$m" > /dev/null 2>&1
done
tar czf ${OUT}_llm_test.tgz "$OUT"
say "ALL DONE. The file to copy back is $(pwd)/${OUT}_llm_test.tgz"
