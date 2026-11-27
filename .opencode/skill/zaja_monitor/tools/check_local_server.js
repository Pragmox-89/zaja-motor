const { execSync } = require('child_process');
const net = require('net');
const path = require('path');

function checkPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

async function checkLocalServer() {
  const projectDir = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');
  const ports = [8081, 8082, 8083, 19000, 19001, 19002];
  const runningPorts = [];
  
  for (const port of ports) {
    if (await checkPort(port)) {
      runningPorts.push(port);
    }
  }
  
  // Check Metro endpoint
  let metroInfo = 'not_running';
  for (const port of runningPorts) {
    try {
      const response = await fetch(`http://localhost:${port}/`);
      if (response.ok) {
        metroInfo = {
          port,
          status: 'running',
          endpoint: `http://localhost:${port}`
        };
        break;
      }
    } catch {}
  }
  
  // Check node processes
  let nodeProcesses = 0;
  try {
    const output = execSync('tasklist /FI "IMAGENAME eq node.exe" /FO CSV', { encoding: 'utf8' });
    nodeProcesses = (output.match(/node\.exe/g) || []).length;
  } catch {}
  
  return {
    running_ports: runningPorts,
    metro: metroInfo,
    node_processes: nodeProcesses,
    project_dir: projectDir,
    start_command: 'npx expo start --tunnel'
  };
}

checkLocalServer().then(result => console.log(JSON.stringify(result, null, 2)));