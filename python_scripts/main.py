from fastapi import FastAPI
from pydantic import BaseModel
import sqlite3

app = FastAPI()

def get_db_connection():
    conn = sqlite3.connect('miners.db')
    conn.row_factory = sqlite3.Row
    return conn

@app.get("/api/miners")
def get_miners():
    conn = get_db_connection()
    devices = conn.execute('SELECT * FROM devices').fetchall()
    logs = conn.execute('SELECT * FROM device_logs ORDER BY timestamp DESC LIMIT 100').fetchall()
    
    result = []
    for device in devices:
        device_dict = dict(device)
        # Find latest log for this device
        latest_log = next((dict(log) for log in logs if log['device_ip'] == device['ip']), None)
        
        if latest_log:
            device_dict['hashrate'] = latest_log['hashrate']
            device_dict['temperature'] = latest_log['temperature']
            device_dict['fan_speed'] = latest_log['fan_speed']
            device_dict['hardware_errors'] = latest_log['hardware_errors']
        else:
            device_dict['hashrate'] = 0
            device_dict['temperature'] = 0
            device_dict['fan_speed'] = 0
            device_dict['hardware_errors'] = 0
            
        result.append(device_dict)
        
    conn.close()
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
