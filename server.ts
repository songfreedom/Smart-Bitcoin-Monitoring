import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import db from './src/db.js';
import { fetchMinerData } from './src/miner.js';
import { checkAndAlert } from './src/alerts.js';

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
      return {
        ...device,
        hashrate: latestLog ? latestLog.hashrate : 0,
        temperature: latestLog ? latestLog.temperature : 0,
        fan_speed: latestLog ? latestLog.fan_speed : 0,
        hardware_errors: latestLog ? latestLog.hardware_errors : 0,
      };
    });

    res.json(result);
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

  app.post('/api/scan', async (req, res) => {
    // Mocking network scan for demonstration
    // In a real app, you would iterate over the IP range and try to connect to port 4028
    const mockIps = ['192.168.1.100', '192.168.1.101'];
    
    for (const ip of mockIps) {
      try {
        // Check if device exists
        const existing = db.prepare('SELECT * FROM devices WHERE ip = ?').get(ip);
        if (!existing) {
          console.log(`New Device Found: ${ip}`);
          db.prepare('INSERT INTO devices (ip, model, mac_address, status, last_seen) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)')
            .run(ip, 'Antminer S19', '00:11:22:33:44:55', 'online');
        }
      } catch (e) {
        console.error(e);
      }
    }

    res.json({ message: 'Scan completed', found: mockIps.length });
  });

  app.post('/api/update', async (req, res) => {
    // This endpoint simulates the background job that fetches data from miners
    const devices = db.prepare('SELECT ip FROM devices').all();
    const settings = db.prepare('SELECT temp_threshold FROM settings WHERE id = 1').get() as any;
    const threshold = settings ? settings.temp_threshold : 85;

    for (const device of devices as any[]) {
      try {
        // In a real scenario, this would actually fetch from the miner
        // const stats = await fetchMinerData(device.ip);
        
        // Mock stats for demonstration
        const stats = {
          ip: device.ip,
          status: 'online',
          hashrate: Math.random() * 100 + 50, // 50-150 TH/s
          temperature: Math.random() * 40 + 50, // 50-90 C
          fan_speed: Math.floor(Math.random() * 3000 + 3000), // 3000-6000 RPM
          hardware_errors: Math.floor(Math.random() * 5)
        };

        db.prepare('UPDATE devices SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE ip = ?')
          .run(stats.status, device.ip);

        db.prepare('INSERT INTO device_logs (device_ip, hashrate, temperature, fan_speed, hardware_errors) VALUES (?, ?, ?, ?, ?)')
          .run(device.ip, stats.hashrate, stats.temperature, stats.fan_speed, stats.hardware_errors);

        await checkAndAlert(device.ip, stats.status, stats.temperature, threshold);

      } catch (error) {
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
