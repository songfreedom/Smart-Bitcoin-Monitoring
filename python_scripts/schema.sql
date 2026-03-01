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
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(device_ip) REFERENCES devices(ip)
);

CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    scan_ip_range_start TEXT,
    scan_ip_range_end TEXT,
    alert_interval_minutes INTEGER,
    temp_threshold REAL
);

-- Insert default settings if not exists
INSERT OR IGNORE INTO settings (id, scan_ip_range_start, scan_ip_range_end, alert_interval_minutes, temp_threshold)
VALUES (1, '192.168.1.1', '192.168.1.254', 5, 85.0);
