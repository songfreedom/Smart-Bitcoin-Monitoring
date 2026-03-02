import net from 'net';

export interface MinerStats {
  ip: string;
  status: 'online' | 'offline';
  model: string;
  hashrate: number;
  temperature: number;
  fan_speed: number;
  hardware_errors: number;
  details?: {
    fans: number[];
    boards: { temp: number; chip_temp?: number }[];
  };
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
        // CGMiner API responses are sometimes null-terminated or have trailing garbage
        let cleanData = data.replace(/\\0/g, '').replace(/\x00/g, '');
        const jsonEndIndex = cleanData.lastIndexOf('}');
        if (jsonEndIndex !== -1) {
          cleanData = cleanData.substring(0, jsonEndIndex + 1);
        }
        const parsed = JSON.parse(cleanData);

        // Some ASICs (like some older WhatsMiners) return Temp and Fan in SUMMARY
        let summaryTemp = 0;
        let summaryFan = 0;

        if (parsed.SUMMARY && parsed.SUMMARY.length > 0) {
          const summaryData = parsed.SUMMARY[0];
          hashrate = summaryData['GHS 5s'] || summaryData['MHS 5s'] / 1000 || 0;
          hardware_errors = summaryData['Hardware Errors'] || 0;

          summaryTemp = summaryData['Temperature'] || 0;
          summaryFan = summaryData['Fan Speed In'] || 0;
        }

        // We need to fetch 'stats' and 'devs' simultaneously
        Promise.allSettled([fetchStats(ip), fetchDevs(ip)]).then(results => {
          let model = 'Unknown ASIC';
          let temp = 0;
          let fan = 0;
          let details: MinerStats['details'] = { fans: [], boards: [] };

          const statsResult = results[0];
          const devsResult = results[1];

          // Priority 1: STATS (Antminer)
          if (statsResult.status === 'fulfilled' && statsResult.value.model !== 'Unknown ASIC') {
            model = statsResult.value.model;
            temp = statsResult.value.temperature;
            fan = statsResult.value.fan_speed;
            details = statsResult.value.details;
          }
          // Priority 2: DEVS (Whatsminer)
          else if (devsResult.status === 'fulfilled') {
            if (model === 'Unknown ASIC' && devsResult.value.model !== 'Unknown ASIC') {
              model = devsResult.value.model;
            }
            if (temp === 0) temp = devsResult.value.temperature;
            if (fan === 0) fan = devsResult.value.fan_speed;
            if (details.fans.length === 0) details.fans = devsResult.value.details.fans;
            if (details.boards.length === 0) details.boards = devsResult.value.details.boards;
          }

          // Priority 3: Fallback to SUMMARY data if previous methods failed to find it
          if (temp === 0 && summaryTemp !== 0) temp = summaryTemp;
          if (fan === 0 && summaryFan !== 0) fan = summaryFan;

          // Deduce Model from SUMMARY if still unknown
          if (model === 'Unknown ASIC' && parsed.SUMMARY && parsed.SUMMARY.length > 0) {
            const sumData = parsed.SUMMARY[0];
            // If the summary contains Btminer specifics
            if (Object.keys(sumData).some(key => key.toLowerCase().includes('btminer'))) {
              model = 'WhatsMiner';
            }
          }

          resolve({
            ip,
            status: 'online',
            model: model,
            hashrate,
            temperature: temp,
            fan_speed: fan,
            hardware_errors,
            details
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

function fetchStats(ip: string): Promise<{ model: string, temperature: number, fan_speed: number, details: MinerStats['details'] }> {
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
        let cleanData = data.replace(/\\0/g, '').replace(/\x00/g, '');
        const jsonEndIndex = cleanData.lastIndexOf('}');
        if (jsonEndIndex !== -1) {
          cleanData = cleanData.substring(0, jsonEndIndex + 1);
        }
        const parsed = JSON.parse(cleanData);

        let temp = 0;
        let fan = 0;
        let model = 'Unknown ASIC';
        let details: MinerStats['details'] = { fans: [], boards: [] };

        if (parsed.STATS && parsed.STATS.length > 0) {
          // Miner Type is usually in index 0 or 1
          const info = parsed.STATS[0];
          model = info['Type'] || info['Miner'] || info['Model'] || 'Unknown ASIC';

          // Usually stats are in index 1 for Antminers, index 0 for Whatsminers
          const stats = parsed.STATS.length > 1 ? parsed.STATS[1] : parsed.STATS[0];

          // Try multiple keys for temperatures
          temp = stats['temp1'] || stats['temp2'] || stats['Temperature'] || stats['temp_max'] || stats['temp_board'] || stats['temp_chip1'] || 0;

          // Try multiple keys for fans
          fan = stats['fan1'] || stats['fan2'] || stats['fan3'] || stats['fan4'] || stats['Fan Speed In'] || stats['fan_speed_in'] || 0;

          // Extract detailed fans
          for (let i = 1; i <= 8; i++) {
            if (stats[`fan${i}`]) {
              details.fans?.push(stats[`fan${i}`] as number);
            }
          }

          if (details.fans?.length === 0 && fan > 0) {
            details.fans.push(fan);
          }

          // Extract detailed boards
          for (let i = 1; i <= 8; i++) {
            const boardTemp = stats[`temp${i}`];
            const chipTemp = stats[`temp2_${i}`]; // Usually Antminer chip temps are temp2_x
            if (boardTemp || chipTemp) {
              details.boards?.push({
                temp: (boardTemp as number) || 0,
                chip_temp: (chipTemp as number) || undefined
              });
            }
          }
        }

        resolve({ model, temperature: temp, fan_speed: fan, details });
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

function fetchDevs(ip: string): Promise<{ model: string, temperature: number, fan_speed: number, details: MinerStats['details'] }> {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(3000);
    let data = '';

    client.connect(4028, ip, () => {
      client.write(JSON.stringify({ command: 'devs' }));
    });

    client.on('data', (chunk) => {
      data += chunk.toString();
    });

    client.on('end', () => {
      try {
        let cleanData = data.replace(/\\0/g, '').replace(/\x00/g, '');
        const jsonEndIndex = cleanData.lastIndexOf('}');
        if (jsonEndIndex !== -1) {
          cleanData = cleanData.substring(0, jsonEndIndex + 1);
        }
        const parsed = JSON.parse(cleanData);

        let temp = 0;
        let fan = 0;
        let model = 'Unknown ASIC';
        let details: MinerStats['details'] = { fans: [], boards: [] };

        // DEVS usually has Description at the top level
        if (parsed.STATUS && parsed.STATUS.length > 0 && parsed.STATUS[0].Description) {
          model = parsed.STATUS[0].Description;
          if (model.toLowerCase() === 'btminer') {
            model = 'WhatsMiner';
          }
        }

        if (parsed.DEVS && parsed.DEVS.length > 0) {
          const dev = parsed.DEVS[0];

          // Whatsminer specific keys in `devs`
          temp = dev['Temperature'] || dev['Chip Temp Max'] || 0;
          fan = dev['Fan Speed In'] || dev['Fan Speed Out'] || 0;

          for (const board of parsed.DEVS) {
            details.boards?.push({
              temp: board['Temperature'] || board['Chip Temp Avg'] || 0,
              chip_temp: board['Chip Temp Max']
            });
          }

          if (dev['Fan Speed In']) details.fans?.push(dev['Fan Speed In']);
          if (dev['Fan Speed Out']) details.fans?.push(dev['Fan Speed Out']);
        }

        resolve({ model, temperature: temp, fan_speed: fan, details });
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
