#!/usr/bin/env python3
"""
Check EAS build status for Zaja Motor
"""
import json
import subprocess
import sys
import os

def check_build_status():
    project_dir = os.path.expanduser("~/Documents/Proyecto predeterminado/zaja-motor")
    os.chdir(project_dir)
    
    try:
        # Get latest build info from eas
        result = subprocess.run(
            ["npx", "eas-cli@latest", "build:list", "--platform=android", "--limit=5", "--json"],
            capture_output=True, text=True, timeout=60
        )
        
        if result.returncode != 0:
            return {"error": f"EAS CLI error: {result.stderr}"}
        
        builds = json.loads(result.stdout)
        
        if not builds:
            return {"status": "no_builds", "message": "No builds found"}
        
        latest = builds[0]
        return {
            "status": latest.get("status"),
            "build_id": latest.get("id"),
            "created_at": latest.get("createdAt"),
            "platform": latest.get("platform"),
            "profile": latest.get("profile"),
            "artifacts_url": latest.get("artifacts", {}).get("buildUrl"),
            "all_builds": [
                {
                    "id": b.get("id"),
                    "status": b.get("status"),
                    "created": b.get("createdAt"),
                    "profile": b.get("profile")
                } for b in builds[:5]
            ]
        }
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    print(json.dumps(check_build_status(), indent=2))