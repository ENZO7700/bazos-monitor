#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .deploy-secrets ]]; then
  echo "Missing .deploy-secrets — run: node scripts/generate-deploy-secrets.mjs"
  exit 1
fi

set -a
source .deploy-secrets
set +a

VERCEL_SCOPE="${VERCEL_SCOPE:-h4ck3d}"

add_env() {
  local name="$1"
  local value="$2"
  printf '%s' "$value" | vercel env add "$name" production --force --scope "$VERCEL_SCOPE" 2>/dev/null || \
    printf '%s' "$value" | vercel env add "$name" production --scope "$VERCEL_SCOPE"
}

echo "Linking Vercel project (scope: $VERCEL_SCOPE)..."
vercel link --yes --scope "$VERCEL_SCOPE" --project bazos-monitor 2>/dev/null || \
  vercel link --yes --scope "$VERCEL_SCOPE"

echo "Setting Vercel env vars..."
add_env DATABASE_URL "$DATABASE_URL"
add_env CRON_SECRET "$CRON_SECRET"
add_env NEXT_PUBLIC_VAPID_PUBLIC_KEY "$NEXT_PUBLIC_VAPID_PUBLIC_KEY"
add_env VAPID_PRIVATE_KEY "$VAPID_PRIVATE_KEY"
add_env VAPID_SUBJECT "$VAPID_SUBJECT"
add_env NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN "${NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN:-}"

echo "Deploying to production..."
vercel deploy --prod --yes --scope "$VERCEL_SCOPE"
