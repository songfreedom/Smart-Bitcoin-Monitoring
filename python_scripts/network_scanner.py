import socket
import ipaddress
import concurrent.futures

def scan_port(ip, port=4028, timeout=1):
    """
    Checks if a specific port is open on a given IP.
    """
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(timeout)
        result = s.connect_ex((str(ip), port))
        s.close()
        if result == 0:
            return str(ip)
    except Exception:
        pass
    return None

def scan_network(start_ip, end_ip, max_workers=50):
    """
    Scans a range of IPs to find active miners.
    """
    start = ipaddress.IPv4Address(start_ip)
    end = ipaddress.IPv4Address(end_ip)
    
    ips_to_scan = []
    current = int(start)
    while current <= int(end):
        ips_to_scan.append(str(ipaddress.IPv4Address(current)))
        current += 1

    active_miners = []
    
    # Use ThreadPoolExecutor for fast scanning
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {executor.submit(scan_port, ip): ip for ip in ips_to_scan}
        for future in concurrent.futures.as_completed(futures):
            ip = futures[future]
            try:
                result = future.result()
                if result:
                    print(f"New Device Found: {result}")
                    active_miners.append(result)
            except Exception as e:
                print(f"Error scanning {ip}: {e}")
                
    return active_miners

if __name__ == "__main__":
    print("Scanning network...")
    found_miners = scan_network("192.168.1.1", "192.168.1.254")
    print(f"Found miners: {found_miners}")
