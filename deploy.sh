#!/usr/bin/env bash
# Publish RETRACE to the VPS: build, upload to a staging folder, then swap it in at once.
# Usage (Git Bash):  bash ~/retrace/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/web"
npm run build
tar czf - -C dist . | ssh api-vps '
  set -e
  sudo rm -rf /var/www/retrace.new && sudo mkdir -p /var/www/retrace.new
  sudo tar xzf - -C /var/www/retrace.new --no-same-owner
  sudo chmod -R a+rX /var/www/retrace.new
  test -f /var/www/retrace.new/index.html
  sudo rm -rf /var/www/retrace.old
  sudo mv /var/www/retrace /var/www/retrace.old && sudo mv /var/www/retrace.new /var/www/retrace
  echo "live: $(find /var/www/retrace -type f | wc -l) files; previous version kept in /var/www/retrace.old"
'
curl -s -o /dev/null -w "check: %{http_code}\n" https://retrace.51-170-131-7.sslip.io/index.json
