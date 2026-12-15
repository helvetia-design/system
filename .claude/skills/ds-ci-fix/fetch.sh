#!/usr/bin/env bash
# Picks the Continuous run to fix: the given run (id or URL), else the latest finished run of the
# current branch's PR. Saves its failed-job log and, when a Playwright job failed, its report.
# Prints KEY=value lines (PR, RUN_ID, RUN_URL, FAILED, LOG, REPORT_DIR) and notes; exit 2 + reason
# when there is nothing to fix.
set -euo pipefail

WORKFLOW="👷 Continuous"
ARTIFACT="playwright-report"
ROOT="$(git rev-parse --show-toplevel)"
BASE="$ROOT/.ci-reports"
BRANCH="$(git branch --show-current)"

pr="$(gh pr view "$BRANCH" --json number,url --jq '"\(.number) \(.url)"' 2>/dev/null || true)"
[ -z "$pr" ] && { echo "No pull request for branch $BRANCH."; exit 2; }
echo "PR=${pr#* }"

fields='"\(.databaseId) \(.status) \(if (.conclusion // "") == "" then "-" else .conclusion end) \(.headBranch) \(.headSha) \(.url)"'
if [ -n "${1:-}" ]; then
  arg="${1%/}"; arg="${arg##*/runs/}"; arg="${arg%%/*}"
  [[ "$arg" =~ ^[0-9]+$ ]] || { echo "Not a run id or run URL: $1"; exit 2; }
  run="$(gh run view "$arg" --json databaseId,status,conclusion,headBranch,headSha,url --jq "$fields")"
else
  run="$(gh run list -w "$WORKFLOW" -b "$BRANCH" -s completed -L 1 \
    --json databaseId,status,conclusion,headBranch,headSha,url --jq ".[0] // empty | $fields")"
  [ -z "$run" ] && { echo "No finished \"$WORKFLOW\" run for branch $BRANCH."; exit 2; }
fi
read -r id status conclusion head_branch sha url <<<"$run"

[ "$head_branch" != "$BRANCH" ] && { echo "Run $id belongs to $head_branch, not $BRANCH: $url"; exit 2; }
[ "$status" != "completed" ] && { echo "Run $id is still $status: $url"; exit 2; }
[ "$conclusion" = "success" ] && { echo "Run $id is green: $url"; exit 2; }
echo "RUN_ID=$id"
echo "RUN_URL=$url"

newer="$(gh run list -w "$WORKFLOW" -b "$BRANCH" -L 1 --json databaseId,status,url \
  --jq ".[0] // empty | select(.databaseId > $id and .status != \"completed\") | .url")"
[ -n "$newer" ] && echo "NOTE: a newer run is still running: $newer"
[ "$sha" != "$(git rev-parse HEAD)" ] && echo "NOTE: run tested ${sha:0:9}, local HEAD is $(git rev-parse --short=9 HEAD) — some failures may be fixed already."

failed="$(gh run view "$id" --json jobs --jq '[.jobs[] | select(.conclusion=="failure") | .name] | join(", ")')"
echo "FAILED=${failed:-none}"

dir="$BASE/$id"
[ -d "$dir" ] || rm -rf "$BASE"  # keep only the latest run
mkdir -p "$dir"
[ -s "$dir/failed.log" ] || gh run view "$id" --log-failed >"$dir/failed.log" || true
echo "LOG=$dir/failed.log"

[[ "$failed" == *"🎭 Playwright"* ]] || exit 0
if [ ! -f "$dir/index.html" ]; then
  expired="$(gh api "repos/{owner}/{repo}/actions/runs/$id/artifacts" \
    --jq "[.artifacts[] | select(.name==\"$ARTIFACT\")][0] | if . == null then \"missing\" else (.expired | tostring) end")"
  if [ "$expired" != "false" ]; then
    echo "NOTE: artifact $ARTIFACT is ${expired/true/expired} — no report."
    exit 0
  fi
  gh run download "$id" -n "$ARTIFACT" -D "$dir"
fi
echo "REPORT_DIR=$dir"
