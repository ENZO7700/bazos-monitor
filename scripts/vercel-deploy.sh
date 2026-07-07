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

add_env() {
  local name="$1"
  local value="$2"
  printf '%s' "$value" | vercel env add "$name" production --force 2>/dev/null || \
    printf '%s' "$value" | vercel env add "$name" production
}

echo "Linking Vercel project..."
vercel link --yes 2>/dev/null || vercel link --yes

echo "Setting Vercel env vars..."
add_env DATABASE_URL "$DATABASE_URL"
add_env CRON_SECRET "$CRON_SECRET"
add_env NEXT_PUBLIC_VAPID_PUBLIC_KEY "$NEXT_PUBLIC_VAPID_PUBLIC_KEY"
add_env VAPID_PRIVATE_KEY "$VAPID_PRIVATE_KEY"
add_env VAPID_SUBJECT "$VAPID_SUBJECT"

echo "Deploying to production..."
vercel deploy --prod --yes
