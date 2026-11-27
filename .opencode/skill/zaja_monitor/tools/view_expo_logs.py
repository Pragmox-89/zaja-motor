#!/usr/bin/env python3
"""
View Expo/EAS build logs for Zaja Motor
"""
import json
import subprocess
import os
import sys

def view_logs(build_id=None, lines=100):
    project_dir = os.path.expanduser("~/Documents/Proyecto predeterminado/zaja-motor")
    os.chdir(project_dir)
    
    try:
        if build_id:
            cmd = ["npx", "eas-cli@latest", "build:view", build_id, "--json"]
        else:
            # Get latest build ID first
            result = subprocess.run(
                ["npx", "eas-cli@latest", "build:list", "--platform=android", "--limit=1", "--json"],
                capture_output=True, text=True, timeout=30
            )
            builds = json.loads(result.stdout)
            if not builds:
                return {"error": "No builds found"}
            build_id = builds[0].get("id")
            cmd = ["npx", "eas-cli@latest", "build:view", build_id, "--json"]
        
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        
        if result.returncode != 0:
            return {"error": result.stderr, "build_id": build_id}
        
        # The output might be the build details with logs
        try:
            data = json.loads(result.stdout)
            return {
                "build_id": build_id,
                "status": data.get("status"),
                "logs_url": data.get("logsUrl"),
                "expo_dashboard": f"https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/{build_id}"
            }
        except json.JSONDecodeError:
            return {"raw_output": result.stdout[-5000:], "build_id": build_id}
            
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    build_id = sys.argv[1] if len(sys.argv) > 1 else None
    lines = int(sys.argv[2]) if len(sys.argv) > 2 else 100
    print(json.dumps(view_logs(build_id, lines), indent=2))