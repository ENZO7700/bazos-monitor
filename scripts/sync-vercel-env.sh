#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .deploy-secrets ]]; then
  echo "Missing .deploy-secrets — run: npm run secrets:generate"
  exit 1
fi

set -a
source .deploy-secrets
set +a

VERCEL_SCOPE="${VERCEL_SCOPE:-h4ck3d}"
PRODUCTION_URL="${PRODUCTION_URL:-https://bazos-monitor.vercel.app}"

add_env() {
  local name="$1"
  local value="$2"
  local env="${3:-production}"

  if [[ -z "$value" ]]; then
    echo "  skip $name (empty)"
    return 0
  fi

  printf '%s' "$value" | vercel env add "$name" "$env" --force --scope "$VERCEL_SCOPE" 2>/dev/null || \
    printf '%s' "$value" | vercel env add "$name" "$env" --scope "$VERCEL_SCOPE"
  echo "  set $name ($env)"
}

echo "Linking Vercel project (scope: $VERCEL_SCOPE)..."
vercel link --yes --scope "$VERCEL_SCOPE" --project bazos-monitor 2>/dev/null || \
  vercel link --yes --scope "$VERCEL_SCOPE"

echo "Syncing Vercel production env from .deploy-secrets..."
add_env DATABASE_URL "${DATABASE_URL:-}"
add_env CRON_SECRET "${CRON_SECRET:-}"
add_env NEXT_PUBLIC_VAPID_PUBLIC_KEY "${NEXT_PUBLIC_VAPID_PUBLIC_KEY:-}"
add_env VAPID_PRIVATE_KEY "${VAPID_PRIVATE_KEY:-}"
add_env VAPID_SUBJECT "${VAPID_SUBJECT:-}"
add_env NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN "${NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN:-}"

echo "Syncing GitHub Actions secrets..."
if command -v gh >/dev/null 2>&1; then
  gh secret set CRON_SECRET --body "$CRON_SECRET"
  gh secret set PRODUCTION_URL --body "$PRODUCTION_URL"
  echo "  set CRON_SECRET + PRODUCTION_URL on GitHub"
else
  echo "  skip GitHub (gh CLI not found)"
fi

echo "Done. Redeploy for env changes: npm run vercel:deploy"
