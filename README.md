<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/47ba15e6-4961-4c46-8a2f-425aa1ddc196

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

---

## Deploying on Raspberry Pi 2/3

Running a Node.js project with `better-sqlite3` and React/Vite dev servers on a Raspberry Pi (especially with 1GB RAM) requires some care. **Do not use `npm run dev` directly on the Pi for production.**

Choose one of the following methods for a smooth deployment:

### Method 1: Using Docker (Recommended)
This approach handles dependencies automatically.

1. Install Docker and Docker Compose on your Raspberry Pi:
   ```bash
   curl -sSL https://get.docker.com | sh
   sudo usermod -aG docker pi
   ```
2. Fetch the source code to your Pi.
3. Run the container in the background:
   ```bash
   docker-compose up -d --build
   ```
   *The database (`miners.db`) will be created and persisted in the project directory.*

### Method 2: Native Installation Script
If you prefer not to use Docker, we've provided an automated script that installs Node.js, compiles the needed dependencies, builds the frontend, and uses `pm2` to keep the app running.

1. Make the script executable:
   ```bash
   chmod +x deploy-pi.sh
   ```
2. Run the deployment script:
   ```bash
   ./deploy-pi.sh
   ```
   *Once finished, the app will automatically start every time the Raspberry Pi boots.*

> **💡 Note for Raspberry Pi 3 Users:** We highly recommend installing the **64-bit** version of Raspberry Pi OS for better compatibility with modern Node.js packages.

