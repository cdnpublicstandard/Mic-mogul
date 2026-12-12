#!/usr/bin/env bash
# Run a large batch as parallel shards, skipping shards that already finished.
# Usage: scripts/sim-shards.sh <total> <shardSize> <outDir> [parallel=4]
set -u
total=$1; size=$2; dir=$3; par=${4:-4}
mkdir -p "$dir"
for ((first=0; first<total; first+=size)); do
  f="$dir/shard-$(printf %05d $first).json"
  [ -s "$f" ] && continue
  while [ "$(jobs -rp | wc -l)" -ge "$par" ]; do sleep 2; done
  ( npx tsx scripts/simulate.ts "$size" 1040 "$f.tmp" "$first" > "$f.log" 2>&1 && mv "$f.tmp" "$f" ) &
done
wait
echo "all shards done"
