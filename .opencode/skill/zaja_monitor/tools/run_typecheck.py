#!/usr/bin/env python3
"""
Run TypeScript typecheck for Zaja Motor
"""
import json
import subprocess
import os

def run_typecheck():
    project_dir = os.path.expanduser("~/Documents/Proyecto predeterminado/zaja-motor")
    os.chdir(project_dir)
    
    try:
        result = subprocess.run(
            ["npx", "tsc", "--noEmit"],
            capture_output=True, text=True, timeout=120
        )
        
        return {
            "success": result.returncode == 0,
            "stdout": result.stdout[-3000:] if result.stdout else "",
            "stderr": result.stderr[-3000:] if result.stderr else "",
            "exit_code": result.returncode
        }
    except subprocess.TimeoutExpired:
        return {"error": "Typecheck timed out (120s)"}
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    print(json.dumps(run_typecheck(), indent=2))