import socket
import json

def fetch_miner_data(ip, port=4028, timeout=3):
    """
    Connects to an Antminer via TCP socket and fetches summary and stats.
    """
    try:
        # 1. Fetch Summary
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(timeout)
        s.connect((ip, port))
        s.sendall(json.dumps({"command": "summary"}).encode('utf-8'))
        
        summary_data = ""
        while True:
            chunk = s.recv(4096)
            if not chunk:
                break
            summary_data += chunk.decode('utf-8').replace('\x00', '')
        s.close()
        
        summary_json = json.loads(summary_data)
        hashrate = summary_json.get("SUMMARY", [{}])[0].get("GHS 5s", 0)
        
        # 2. Fetch Stats
        s2 = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s2.settimeout(timeout)
        s2.connect((ip, port))
        s2.sendall(json.dumps({"command": "stats"}).encode('utf-8'))
        
        stats_data = ""
        while True:
            chunk = s2.recv(4096)
            if not chunk:
                break
            stats_data += chunk.decode('utf-8').replace('\x00', '')
        s2.close()
        
        stats_json = json.loads(stats_data)
        stats_info = stats_json.get("STATS", [{}, {}])
        
        # Depending on the firmware, stats might be in index 1
        if len(stats_info) > 1:
            temp = stats_info[1].get("temp1", stats_info[1].get("Temperature", 0))
            fan_speed = stats_info[1].get("fan1", stats_info[1].get("Fan Speed In", 0))
        else:
            temp = 0
            fan_speed = 0
            
        return {
            "ip": ip,
            "status": "online",
            "hashrate": hashrate,
            "temperature": temp,
            "fan_speed": fan_speed
        }
        
    except socket.timeout:
        return {"ip": ip, "status": "offline", "error": "Timeout"}
    except Exception as e:
        return {"ip": ip, "status": "offline", "error": str(e)}

if __name__ == "__main__":
    # Test with a dummy IP
    print(fetch_miner_data("192.168.1.100"))
