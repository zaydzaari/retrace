#!/usr/bin/env bash
# Install (or update) the anonymous Memory Challenge results service on the VPS and route /api/challenge to it.
# Safe to run again. Usage (Git Bash):  bash ~/retrace/deploy-results.sh
set -euo pipefail
cd "$(dirname "$0")/server"
python results.py --test >/dev/null 2>&1 || ../pipeline/.venv/Scripts/python.exe results.py --test
tar czf - results.py retrace-results.service | ssh api-vps '
  set -e
  tmp=$(mktemp -d); tar xzf - -C "$tmp"
  sudo mkdir -p /opt/retrace-results
  sudo install -m 644 "$tmp/results.py" /opt/retrace-results/results.py
  sudo install -m 644 "$tmp/retrace-results.service" /etc/systemd/system/retrace-results.service
  sudo systemctl daemon-reload
  sudo systemctl enable --now retrace-results
  sudo systemctl restart retrace-results
  conf=/etc/nginx/sites-available/retrace
  if ! grep -q "/api/challenge" "$conf"; then
    sudo cp "$conf" /root/retrace.nginx.bak
    sudo sed -i "s|    location / { try_files \$uri \$uri/ /index.html; }|    location = /api/challenge { proxy_pass http://127.0.0.1:5310; proxy_set_header X-Real-IP \$remote_addr; client_max_body_size 8k; }\n&|" "$conf"
    if ! sudo nginx -t 2>/dev/null; then sudo cp /root/retrace.nginx.bak "$conf"; echo "nginx test failed, config restored"; exit 1; fi
    sudo systemctl reload nginx
  fi
  sleep 1
  echo "service: $(systemctl is-active retrace-results)"
'
curl -s -w "\ncheck: %{http_code}\n" https://retrace.51-170-131-7.sslip.io/api/challenge
