#!/usr/bin/env python3
"""
Get the latest APK download URL for Zaja Motor
"""
import json
import subprocess
import os

def get_latest_apk():
    project_dir = os.path.expanduser("~/Documents/Proyecto predeterminado/zaja-motor")
    os.chdir(project_dir)
    
    try:
        result = subprocess.run(
            ["npx", "eas-cli@latest", "build:list", "--platform=android", "--limit=1", "--json"],
            capture_output=True, text=True, timeout=60
        )
        
        if result.returncode != 0:
            return {"error": result.stderr}
        
        builds = json.loads(result.stdout)
        if not builds:
            return {"error": "No builds found"}
        
        latest = builds[0]
        artifacts = latest.get("artifacts", {})
        
        return {
            "build_id": latest.get("id"),
            "status": latest.get("status"),
            "apk_url": artifacts.get("buildUrl"),
            "qr_code_url": f"https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/{latest.get('id')}",
            "install_command": f"adb install {artifacts.get('buildUrl', '').split('/')[-1]}" if artifacts.get("buildUrl") else None
        }
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    print(json.dumps(get_latest_apk(), indent=2))