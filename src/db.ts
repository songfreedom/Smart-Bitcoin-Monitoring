import Database from 'better-sqlite3';

const db = new Database('miners.db');

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS devices (
    ip TEXT PRIMARY KEY,
    model TEXT,
    mac_address TEXT,
    status TEXT DEFAULT 'offline',
    last_seen DATETIME
  );

  CREATE TABLE IF NOT EXISTS device_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_ip TEXT,
    hashrate REAL,
    temperature REAL,
    fan_speed INTEGER,
    hardware_errors INTEGER,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(device_ip) REFERENCES devices(ip)
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    scan_ip_range_start TEXT,
    scan_ip_range_end TEXT,
    alert_interval_minutes INTEGER,
    temp_threshold REAL,
    enable_telegram INTEGER DEFAULT 0,
    telegram_bot_token TEXT,
    telegram_chat_id TEXT,
    enable_email INTEGER DEFAULT 0,
    smtp_host TEXT,
    smtp_port INTEGER,
    smtp_user TEXT,
    smtp_pass TEXT,
    email_to TEXT
  );

  -- Insert default settings if not exists
  INSERT OR IGNORE INTO settings (id, scan_ip_range_start, scan_ip_range_end, alert_interval_minutes, temp_threshold, smtp_host, smtp_port, enable_telegram, enable_email)
  VALUES (1, '192.168.1.1', '192.168.1.254', 5, 85.0, 'smtp.gmail.com', 587, 0, 0);
`);

// Add columns if they don't exist (for existing databases)
try { db.exec('ALTER TABLE device_logs ADD COLUMN details TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN enable_telegram INTEGER DEFAULT 0;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN telegram_bot_token TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN telegram_chat_id TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN enable_email INTEGER DEFAULT 0;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN smtp_host TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN smtp_port INTEGER;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN smtp_user TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN smtp_pass TEXT;'); } catch (e) { }
try { db.exec('ALTER TABLE settings ADD COLUMN email_to TEXT;'); } catch (e) { }

export default db;
