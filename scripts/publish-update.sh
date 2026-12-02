#!/usr/bin/env bash
# Publishes the current app code to EAS Update (branch + channel "main"), so the app opens in Expo Go
# on any phone without the owner's computer. Run after every push to main.
# Usage: EXPO_TOKEN=<token> bash scripts/publish-update.sh "<message>"
set -euo pipefail
cd "$(dirname "$0")/../apps/mobile"
MESSAGE="${1:-$(git log -1 --pretty=%s)}"
# Public values only (EXPO_PUBLIC_* ends up in the app bundle).
export EXPO_PUBLIC_APP_ENV=preview
export EXPO_PUBLIC_SUPABASE_URL=https://spbilqgtgtrvhyfdcdma.supabase.co
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_75MSnkT5FgyDB3LcIOQfwA_LUQXEZov
npx -y eas-cli@latest update --branch main --environment preview --message "$MESSAGE" --platform all --non-interactive
rm -rf dist
