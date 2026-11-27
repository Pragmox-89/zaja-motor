#!/usr/bin/env python3
"""
Check if local Expo dev server is running
"""
import json
import subprocess
import socket
import requests
import os

def check_local_server():
    project_dir = os.path.expanduser("~/Documents/Proyecto predeterminado/zaja-motor")
    
    # Check common Metro ports
    ports = [8081, 8082, 8083, 19000, 19001, 19002]
    running_ports = []
    
    for port in ports:
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(0.5)
            result = sock.connect_ex(('127.0.0.1', port))
            sock.close()
            if result == 0:
                running_ports.append(port)
        except:
            pass
    
    # Try to hit Metro endpoint
    metro_info = {}
    for port in running_ports:
        try:
            resp = requests.get(f"http://localhost:{port}/", timeout=2)
            if resp.status_code == 200:
                metro_info = {
                    "port": port,
                    "status": "running",
                    "endpoint": f"http://localhost:{port}"
                }
                break
        except:
            pass
    
    # Check if expo process exists
    try:
        result = subprocess.run(
            ["tasklist", "/FI", "IMAGENAME eq node.exe", "/FO", "CSV"],
            capture_output=True, text=True
        )
        node_processes = result.stdout.count("node.exe")
    except:
        node_processes = 0
    
    return {
        "running_ports": running_ports,
        "metro": metro_info if metro_info else "not_running",
        "node_processes": node_processes,
        "project_dir": project_dir,
        "start_command": "npx expo start --tunnel"
    }

if __name__ == "__main__":
    print(json.dumps(check_local_server(), indent=2))