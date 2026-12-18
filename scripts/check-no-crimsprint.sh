#!/usr/bin/env bash
# Fails (exit 1) if anything in this repo points at Crimsprint's GitHub repo, Supabase project or Vercel project.
# Identifiers come from scripts/crimsprint-identifiers.txt (refs/IDs only, no keys). Run before every push:
#   npm run check:crimsprint
set -uo pipefail
cd "$(dirname "$0")/.."

ids=scripts/crimsprint-identifiers.txt
[ -f "$ids" ] || { echo "FAIL: $ids is missing"; exit 1; }
get() { grep -E "^$1=" "$ids" | head -1 | cut -d= -f2-; }
SUPABASE_REF=$(get SUPABASE_REF)
VERCEL_PROJECT_ID=$(get VERCEL_PROJECT_ID)
GITHUB_SLUG=$(get GITHUB_SLUG)
for v in SUPABASE_REF VERCEL_PROJECT_ID GITHUB_SLUG; do
  [ -n "${!v}" ] || { echo "FAIL: $v is empty in $ids"; exit 1; }
done

fail=0
bad() { echo "FAIL: $*"; fail=1; }

# 1. File contents (outside dependency/build/git folders, the read-only reference copy, planning notes and the identifiers file).
hits=$(grep -rIlF \
  --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude-dir=reference --exclude-dir=planning \
  --exclude=crimsprint-identifiers.txt \
  -e "$SUPABASE_REF" -e "$VERCEL_PROJECT_ID" -e "$GITHUB_SLUG" . 2>/dev/null)
[ -z "$hits" ] || bad "Crimsprint identifiers found in:"$'\n'"$hits"

# 2. Git remotes.
if git remote -v 2>/dev/null | grep -qiF "$GITHUB_SLUG"; then bad "git remote points at $GITHUB_SLUG"; fi

# 3. Linked Vercel and Supabase projects (these files are git-ignored, so step 1 may not cover them in CI).
if [ -f .vercel/project.json ] && grep -qF "$VERCEL_PROJECT_ID" .vercel/project.json; then bad ".vercel/project.json is linked to Crimsprint"; fi
if [ -f supabase/.temp/project-ref ] && grep -qF "$SUPABASE_REF" supabase/.temp/project-ref; then bad "supabase/.temp/project-ref is Crimsprint's"; fi

# 4. Local env file.
if [ -f .env.local ] && grep -qF "$SUPABASE_REF" .env.local; then bad ".env.local points at Crimsprint's Supabase project"; fi

# Warning only: leftover "crimsprint" wording in app code and public files.
warn=$(grep -rIni crimsprint src public 2>/dev/null)
[ -z "$warn" ] || { echo "WARN: 'crimsprint' still appears in src/ or public/:"; echo "$warn" | cut -c1-200; }

if [ "$fail" -ne 0 ]; then echo "check:crimsprint FAILED"; exit 1; fi
echo "check:crimsprint passed: nothing points at Crimsprint's repo, Supabase project or Vercel project."
