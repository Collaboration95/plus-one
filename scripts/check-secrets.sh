#!/usr/bin/env bash
# Scans tracked files, dist/ (if present), and full git history for leaked secrets
# and literal *_KEY values from .env.local. Never prints secret values.
set -euo pipefail

# Bracketed characters prevent this script from matching its own regex literals.
# The ElevenLabs header name alone is fine; only a hard-coded value after it is flagged.
PAT='(^|[^A-Za-z0-9_-])sk[-][A-Za-z0-9_-]{20,}|(^|[^A-Za-z0-9_])sk[_][a-f0-9]{30,}|xi[-]api[-]key[^:=]{0,2}[:=][[:space:]]*[^A-Za-z0-9_[:space:]][A-Za-z0-9_]{20,}|(^|[^A-Za-z0-9/+])AKI[A][0-9A-Z]{16}([^A-Za-z0-9/+=]|$)|BEGIN .*PRIVATE[ ]KEY'

fail=0

# 1. Fail if any .env or .env.local file is tracked.
while IFS= read -r envfile; do
  [ -n "$envfile" ] || continue
  echo "match in $envfile"
  fail=1
done < <(git ls-files | grep -E '(^|/)\.env($|\.local)' || true)

# 2. Scan tracked files for generic secret patterns.
while IFS= read -r -d '' file; do
  [ -f "$file" ] || continue
  if grep -qE "$PAT" "$file" 2>/dev/null; then
    echo "match in $file"
    fail=1
  fi
done < <(git ls-files -z)

# 3. Scan staged changes (if any) for generic secret patterns.
if git diff --cached | grep -qE "$PAT" 2>/dev/null; then
  while IFS= read -r staged; do
    [ -n "$staged" ] || continue
    if git show ":$staged" 2>/dev/null | grep -qE "$PAT"; then
      echo "match in $staged (staged)"
      fail=1
    fi
  done < <(git diff --cached --name-only)
fi

# 4. Scan dist/ if present for generic secret patterns.
if [ -d dist ]; then
  while IFS= read -r distfile; do
    [ -n "$distfile" ] || continue
    echo "match in $distfile"
    fail=1
  done < <(grep -rlE "$PAT" dist 2>/dev/null || true)
fi

# 5. Scan full git history for generic secret patterns (report commit hashes only).
if git log -p --all | grep -qE "$PAT" 2>/dev/null; then
  found_commit=0
  while IFS= read -r commit; do
    [ -n "$commit" ] || continue
    echo "$commit"
    found_commit=1
  done < <(git log --all -G "$PAT" --format='%H' 2>/dev/null || true)
  if [ "$found_commit" -eq 0 ]; then
    echo "match in git history"
  fi
  fail=1
fi

# 6. Scan for literal values of every *_KEY in .env.local without ever printing them.
if [ -f .env.local ]; then
  while IFS= read -r raw_line || [ -n "$raw_line" ]; do
    line="${raw_line%$'\r'}"
    line="${line#"${line%%[![:space:]]*}"}"
    case "$line" in
      ''|'#'*) continue ;;
    esac
    if [[ "$line" == export\ * ]]; then
      line="${line#export }"
      line="${line#"${line%%[![:space:]]*}"}"
    fi
    if [[ "$line" != *=* ]]; then
      continue
    fi
    key="${line%%=*}"
    key="${key%"${key##*[![:space:]]}"}"
    if [[ ! "$key" =~ ^[A-Za-z0-9_]*_KEY$ ]]; then
      continue
    fi
    val="${line#*=}"
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"
    if [[ ${#val} -ge 2 ]]; then
      if [[ "${val:0:1}" == '"' && "${val: -1}" == '"' ]] || [[ "${val:0:1}" == "'" && "${val: -1}" == "'" ]]; then
        val="${val:1:${#val}-2}"
      fi
    fi
    [ -n "$val" ] || continue

    # Tracked files
    while IFS= read -r -d '' file; do
      [ -f "$file" ] || continue
      if grep -qF -- "$val" "$file" 2>/dev/null; then
        echo "match in $file"
        fail=1
      fi
    done < <(git ls-files -z)

    # dist/ if present
    if [ -d dist ]; then
      while IFS= read -r distfile; do
        [ -n "$distfile" ] || continue
        echo "match in $distfile"
        fail=1
      done < <(grep -rlF -- "$val" dist 2>/dev/null || true)
    fi

    # Full git history (commit hashes only)
    if git log -p --all | grep -qF -- "$val" 2>/dev/null; then
      found_commit=0
      while IFS= read -r commit; do
        [ -n "$commit" ] || continue
        echo "$commit"
        found_commit=1
      done < <(git log --all -S "$val" --format='%H' 2>/dev/null || true)
      if [ "$found_commit" -eq 0 ]; then
        echo "match in git history"
      fi
      fail=1
    fi
  done < .env.local
fi

if [ "$fail" -eq 0 ]; then
  echo "secret scan: clean"
fi
exit "$fail"
