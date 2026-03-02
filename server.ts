import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import db from './src/db.js';
import { fetchMinerData } from './src/miner.js';
import { checkAndAlert } from './src/alerts.js';
import net from 'net';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get('/api/miners', (req, res) => {
    const devices = db.prepare('SELECT * FROM devices').all();
    const logs = db.prepare('SELECT * FROM device_logs ORDER BY timestamp DESC LIMIT 100').all();

    // Combine latest logs with devices
    const result = devices.map((device: any) => {
      const latestLog = logs.find((log: any) => log.device_ip === device.ip);

      let parsedDetails = { fans: [], boards: [] };
      if (latestLog && latestLog.details) {
        try {
          parsedDetails = JSON.parse(latestLog.details);
        } catch (e) { }
      }

      return {
        ...device,
        hashrate: latestLog ? latestLog.hashrate : 0,
        temperature: latestLog ? latestLog.temperature : 0,
        fan_speed: latestLog ? latestLog.fan_speed : 0,
        hardware_errors: latestLog ? latestLog.hardware_errors : 0,
        details: parsedDetails
      };
    });

    res.json(result);
  });

  app.delete('/api/miners/clear', (req, res) => {
    try {
      db.prepare('DELETE FROM device_logs').run();
      db.prepare('DELETE FROM devices').run();
      res.json({ message: 'All miners cleared successfully' });
    } catch (e: any) {
      console.error('Failed to clear miners:', e);
      res.status(500).json({ error: 'Failed to clear miners' });
    }
  });

  app.get('/api/settings', (req, res) => {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json(settings || {});
  });

  app.post('/api/settings', (req, res) => {
    const {
      scan_ip_range_start,
      scan_ip_range_end,
      alert_interval_minutes,
      temp_threshold,
      enable_telegram,
      telegram_bot_token,
      telegram_chat_id,
      enable_email,
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_pass,
      email_to
    } = req.body;

    db.prepare(`
      UPDATE settings SET
        scan_ip_range_start = ?,
        scan_ip_range_end = ?,
        alert_interval_minutes = ?,
        temp_threshold = ?,
        enable_telegram = ?,
        telegram_bot_token = ?,
        telegram_chat_id = ?,
        enable_email = ?,
        smtp_host = ?,
        smtp_port = ?,
        smtp_user = ?,
        smtp_pass = ?,
        email_to = ?
      WHERE id = 1
    `).run(
      scan_ip_range_start,
      scan_ip_range_end,
      alert_interval_minutes,
      temp_threshold,
      enable_telegram ? 1 : 0,
      telegram_bot_token,
      telegram_chat_id,
      enable_email ? 1 : 0,
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_pass,
      email_to
    );

    res.json({ message: 'Settings updated successfully' });
  });

  app.post('/api/test-telegram', async (req, res) => {
    const { sendTelegramAlert } = await import('./src/alerts.js');
    const success = await sendTelegramAlert('🧪 Test Alert from Miner Dashboard!');
    if (success) {
      res.json({ message: 'Telegram test message sent successfully!' });
    } else {
      res.status(500).json({ error: 'Failed to send Telegram message. Check credentials and ensure Telegram alerts are enabled.' });
    }
  });

  app.post('/api/test-email', async (req, res) => {
    const { sendEmailAlert } = await import('./src/alerts.js');
    const success = await sendEmailAlert('Miner Dashboard Test', '🧪 This is a test alert from your Miner Dashboard.');
    if (success) {
      res.json({ message: 'Email test message sent successfully!' });
    } else {
      res.status(500).json({ error: 'Failed to send Email. Check credentials and ensure Email alerts are enabled.' });
    }
  });

  // Network scanning utility function
  async function scanNetwork(baseIP: string, startRange: number, endRange: number): Promise<string[]> {
    const foundIps: string[] = [];
    const scanPromises: Promise<void>[] = [];

    for (let i = startRange; i <= endRange; i++) {
      const ip = `${baseIP}.${i}`;
      const p = new Promise<void>((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(800); // Fast timeout for scanning

        socket.on('connect', () => {
          foundIps.push(ip);
          socket.destroy();
          resolve();
        });

        socket.on('timeout', () => {
          socket.destroy();
          resolve();
        });

        socket.on('error', () => {
          socket.destroy();
          resolve();
        });

        socket.connect(4028, ip);
      });
      scanPromises.push(p);
    }

    await Promise.all(scanPromises);
    return foundIps;
  }

  app.post('/api/scan', async (req, res) => {
    try {
      const settings = db.prepare('SELECT scan_ip_range_start, scan_ip_range_end FROM settings WHERE id = 1').get() as any;
      if (!settings || !settings.scan_ip_range_start) {
        return res.status(400).json({ error: 'Please configure IP scan range in Settings first.' });
      }

      // E.g., '192.168.1.1' -> base: '192.168.1', point: 1
      const startParts = settings.scan_ip_range_start.split('.');
      const endParts = settings.scan_ip_range_end.split('.');

      const baseIP = startParts.slice(0, 3).join('.');
      const startRange = parseInt(startParts[3]) || 1;
      const endRange = parseInt(endParts[3]) || 254;

      const activeIps = await scanNetwork(baseIP, startRange, endRange);

      let newCount = 0;
      for (const ip of activeIps) {
        const existing = db.prepare('SELECT * FROM devices WHERE ip = ?').get(ip);
        if (!existing) {
          console.log(`New Miner Found: ${ip}`);
          db.prepare('INSERT INTO devices (ip, model, mac_address, status, last_seen) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)')
            .run(ip, 'Unknown ASIC', 'Unknown MAC', 'online');
          newCount++;
        }
      }

      res.json({ message: 'Scan completed', found: activeIps.length, new: newCount });
    } catch (e: any) {
      console.error('Scan Error:', e);
      res.status(500).json({ error: e.message || 'Scanning Failed' });
    }
  });

  app.post('/api/update', async (req, res) => {
    // This endpoint fetches data from real miners
    const devices = db.prepare('SELECT ip FROM devices').all();
    const settings = db.prepare('SELECT temp_threshold FROM settings WHERE id = 1').get() as any;
    const threshold = settings ? settings.temp_threshold : 85;

    for (const device of devices as any[]) {
      try {
        // Fetch actual data from the mining hardware
        const stats = await fetchMinerData(device.ip);

        db.prepare('UPDATE devices SET status = ?, model = ?, last_seen = CURRENT_TIMESTAMP WHERE ip = ?')
          .run('online', stats.model, device.ip);

        db.prepare('INSERT INTO device_logs (device_ip, hashrate, temperature, fan_speed, hardware_errors, details) VALUES (?, ?, ?, ?, ?, ?)')
          .run(device.ip, stats.hashrate, stats.temperature, stats.fan_speed, stats.hardware_errors, JSON.stringify(stats.details || { fans: [], boards: [] }));

        await checkAndAlert(device.ip, 'online', stats.temperature, threshold);

      } catch (error) {
        console.error(`Miner Offline/Error [${device.ip}]:`, error);
        db.prepare('UPDATE devices SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE ip = ?')
          .run('offline', device.ip);
        await checkAndAlert(device.ip, 'offline', 0, threshold);
      }
    }

    res.json({ message: 'Update completed' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
