import net from 'net';

export interface MinerStats {
  ip: string;
  status: 'online' | 'offline';
  hashrate: number;
  temperature: number;
  fan_speed: number;
  hardware_errors: number;
}

export async function fetchMinerData(ip: string): Promise<MinerStats> {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(3000); // 3 seconds timeout

    let data = '';
    let hashrate = 0;
    let temperature = 0;
    let fan_speed = 0;
    let hardware_errors = 0;

    client.connect(4028, ip, () => {
      // Send summary command
      client.write(JSON.stringify({ command: 'summary' }));
    });

    client.on('data', (chunk) => {
      data += chunk.toString();
    });

    client.on('end', () => {
      try {
        // CGMiner API responses are sometimes null-terminated
        const cleanData = data.replace(/\\0/g, '');
        const parsed = JSON.parse(cleanData);
        
        if (parsed.SUMMARY && parsed.SUMMARY.length > 0) {
          hashrate = parsed.SUMMARY[0]['GHS 5s'] || parsed.SUMMARY[0]['MHS 5s'] / 1000 || 0;
          hardware_errors = parsed.SUMMARY[0]['Hardware Errors'] || 0;
        }

        // We need to send 'stats' to get temp and fan speed
        // For simplicity in this single connection, we'll mock temp and fan if we only sent summary,
        // or we can do a second request. Let's do a second request inside.
        fetchStats(ip).then(stats => {
          resolve({
            ip,
            status: 'online',
            hashrate,
            temperature: stats.temperature,
            fan_speed: stats.fan_speed,
            hardware_errors
          });
        }).catch(() => {
          // If stats fails, return what we have
          resolve({
            ip,
            status: 'online',
            hashrate,
            temperature: 0,
            fan_speed: 0,
            hardware_errors
          });
        });

      } catch (e) {
        reject(e);
      }
    });

    client.on('error', (err) => {
      reject(err);
    });

    client.on('timeout', () => {
      client.destroy();
      reject(new Error('Timeout'));
    });
  });
}

function fetchStats(ip: string): Promise<{temperature: number, fan_speed: number}> {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(3000);
    let data = '';

    client.connect(4028, ip, () => {
      client.write(JSON.stringify({ command: 'stats' }));
    });

    client.on('data', (chunk) => {
      data += chunk.toString();
    });

    client.on('end', () => {
      try {
        const cleanData = data.replace(/\\0/g, '');
        const parsed = JSON.parse(cleanData);
        
        let temp = 0;
        let fan = 0;

        if (parsed.STATS && parsed.STATS.length > 1) {
          // Usually stats are in index 1
          const stats = parsed.STATS[1];
          temp = stats['temp1'] || stats['temp2'] || stats['Temperature'] || 0;
          fan = stats['fan1'] || stats['fan2'] || stats['Fan Speed In'] || 0;
        }

        resolve({ temperature: temp, fan_speed: fan });
      } catch (e) {
        reject(e);
      }
    });

    client.on('error', reject);
    client.on('timeout', () => {
      client.destroy();
      reject(new Error('Timeout'));
    });
  });
}
