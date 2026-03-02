#!/bin/bash

# ==============================================================================
# Native Deployment Script for Raspberry Pi (Debian/Ubuntu based)
# ==============================================================================

set -e

echo "🚀 Starting deployment for Miner Dashboard on Raspberry Pi..."

# 1. Update system and install prerequisites
echo "📦 Installing system prerequisites..."
sudo apt update
sudo apt install -y curl build-essential python3 python3-pip git

# 2. Install Node.js (v20 via NodeSource)
if ! command -v node >/dev/null 2>&1; then
    echo "🟢 Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
else
    echo "🟢 Node.js is already installed. Version: $(node -v)"
fi

# 3. Install NPM Dependencies
echo "⚡ Installing npm dependencies (this might take a while due to better-sqlite3 compilation)..."
npm install

# 4. Build the Frontend
echo "🏗️ Building the React frontend..."
npm run build

# 5. Setup PM2 for process management
if ! command -v pm2 >/dev/null 2>&1; then
    echo "🔄 Installing PM2 process manager..."
    sudo npm install -g pm2
fi

# 6. Start the Application
echo "▶️ Starting the application with PM2..."
pm2 start npm --name "miner-dashboard" -- run dev

# 7. Setup PM2 to start on boot
echo "⚙️ Setting up PM2 startup hook..."
pm2 save
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp $HOME

echo "✅ Deployment complete!"
echo "🌐 The Miner Dashboard should now be running on port 3000."
echo "📜 To view logs, run: pm2 logs miner-dashboard"
