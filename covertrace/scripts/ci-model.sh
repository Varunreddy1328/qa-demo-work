#!/usr/bin/env bash
# Run a pinned CPU model in a disposable Ubuntu CI runner. No remote inference.
set -euo pipefail
model_dir="$(mktemp -d)"
trap 'if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; fi; rm -rf "$model_dir"' EXIT
fetch_checked() {
  curl --fail --location --silent --show-error --retry 3 --max-time 180 "$1" --output "$model_dir/$2"
  printf '%s  %s\n' "$3" "$model_dir/$2" | sha256sum --check
}
fetch_checked https://github.com/ggml-org/llama.cpp/releases/download/b13538/llama-b13538-bin-ubuntu-x64.tar.gz runtime.tgz 8b9fbe6d4675e6e28211cae1d99606fd490b47ddd547ae29763db376801e7e39
fetch_checked https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf model.gguf 74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db
tar -xzf "$model_dir/runtime.tgz" -C "$model_dir"
runtime="$(find "$model_dir" -name llama-server -type f -print -quit)"
test -n "$runtime"
LD_LIBRARY_PATH="$(dirname "$runtime"):${LD_LIBRARY_PATH:-}" "$runtime" --model "$model_dir/model.gguf" --alias covertrace --host 127.0.0.1 --port 8091 -c 4096 -t 3 -np 1 > "$model_dir/server.log" 2>&1 &
pid=$!
for attempt in {1..75}; do
  if curl -fs http://127.0.0.1:8091/health >/dev/null; then
    node scripts/orchestrate.mjs --model
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
tail -40 "$model_dir/server.log"
exit 1
