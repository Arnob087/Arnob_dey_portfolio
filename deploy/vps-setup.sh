#!/usr/bin/env bash
# One-Time Ubuntu/Debian VPS Bootstrap Script for Arnob Dey Portfolio
# Usage on VPS: bash vps-setup.sh

set -euo pipefail

APP_DIR="/var/www/arnob-portfolio"
DEPLOY_USER="${USER}"

echo "🔧 1/5 Updating packages & installing Nginx, Certbot, Curl, UFW..."
sudo apt-get update -y
sudo apt-get install -y curl git nginx certbot python3-certbot-nginx ufw

echo "🟢 2/5 Installing Node.js 22 LTS & PM2..."
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo npm install -g pm2

echo "📁 3/5 Creating deployment directories at $APP_DIR..."
sudo mkdir -p "$APP_DIR/releases" "$APP_DIR/shared"
sudo chown -R "$DEPLOY_USER:$DEPLOY_USER" "$APP_DIR"

echo "🔥 4/5 Configuring UFW firewall (SSH, HTTP, HTTPS only)..."
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

echo "🚀 5/5 Enabling PM2 auto-start on VPS reboot..."
pm2 startup systemd -u "$DEPLOY_USER" --hp "$HOME" || true

echo ""
echo "✅ VPS bootstrap complete!"
echo "Next steps:"
echo "  1. Create your production env file:  nano $APP_DIR/shared/.env"
echo "  2. Copy Nginx config & enable SSL:   sudo certbot --nginx -d arnobdey.me -d www.arnobdey.me"
echo "  3. Add SSH key & Secrets to GitHub, then merge development -> main!"
