import net from 'net';

const ip = '192.168.100.22';

console.log(`Pinging ${ip} for STATS...`);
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
    console.log("----- RAW JSON RESPONSE -----");
    const cleanData = data.replace(/\\0/g, '');
    console.log(cleanData);

    try {
        const parsed = JSON.parse(cleanData);
        console.log("----- PARSED KEYS -----");
        if (parsed.STATS) {
            console.log(`STATS Array Length: ${parsed.STATS.length}`);
            parsed.STATS.forEach((stat: any, index: number) => {
                console.log(`Index ${index} Keys:`, Object.keys(stat).join(', '));
            });
        }
    } catch (e: any) {
        console.log("Parse error:", e.message);
    }
});

client.on('error', (e) => console.log('Error:', e.message));
client.on('timeout', () => { console.log('Timeout'); client.destroy(); });
