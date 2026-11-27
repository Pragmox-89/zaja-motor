/**
 * Zaja Motor Monitor Skill for OpenCode
 * Unified entry point for all monitoring tools
 */

const { execSync } = require('child_process');
const path = require('path');
const net = require('net');

const PROJECT_DIR = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');

// Helper: run command in project dir
function runCmd(cmd, options = {}) {
  try {
    const output = execSync(cmd, {
      cwd: PROJECT_DIR,
      encoding: 'utf8',
      timeout: options.timeout || 60000,
      ...options
    });
    return { success: true, output: output.trim() };
  } catch (error) {
    return { 
      success: false, 
      error: error.message, 
      stdout: error.stdout?.toString() || '', 
      stderr: error.stderr?.toString() || '',
      code: error.status 
    };
  }
}

// Helper: check if port is open
function checkPort(port) {
  return new Promise(resolve => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.on('connect', () => { socket.destroy(); resolve(true); });
    socket.on('timeout', () => { socket.destroy(); resolve(false); });
    socket.on('error', () => { socket.destroy(); resolve(false); });
    socket.connect(port, '127.0.0.1');
  });
}

// ===== TOOLS =====

async function checkBuildStatus() {
  const result = runCmd('npx eas-cli@latest build:list --platform=android --limit=5 --json');
  if (!result.success) return { error: result.error, stderr: result.stderr };
  
  try {
    const builds = JSON.parse(result.output);
    if (!builds.length) return { status: 'no_builds', message: 'No builds found' };
    
    const latest = builds[0];
    return {
      status: latest.status,
      build_id: latest.id,
      created_at: latest.createdAt,
      platform: latest.platform,
      profile: latest.profile,
      artifacts_url: latest.artifacts?.buildUrl,
      recent_builds: builds.slice(0, 5).map(b => ({
        id: b.id, status: b.status, created: b.createdAt, profile: b.profile
      }))
    };
  } catch (e) {
    return { error: 'Parse error', detail: e.message };
  }
}

async function getLatestApk() {
  const result = runCmd('npx eas-cli@latest build:list --platform=android --limit=1 --json');
  if (!result.success) return { error: result.error };
  
  try {
    const builds = JSON.parse(result.output);
    if (!builds.length) return { error: 'No builds found' };
    
    const latest = builds[0];
    const artifacts = latest.artifacts || {};
    return {
      build_id: latest.id,
      status: latest.status,
      apk_url: artifacts.buildUrl,
      qr_code_url: `https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/${latest.id}`,
      note: artifacts.buildUrl ? 'Abre en celular o usa adb install' : 'Build no completado'
    };
  } catch (e) {
    return { error: e.message };
  }
}

async function viewExpoLogs(buildId = null) {
  let targetId = buildId;
  
  if (!targetId) {
    const list = runCmd('npx eas-cli@latest build:list --platform=android --limit=1 --json');
    if (!list.success) return { error: list.error };
    const builds = JSON.parse(list.output);
    if (!builds.length) return { error: 'No builds found' };
    targetId = builds[0].id;
  }
  
  const result = runCmd(`npx eas-cli@latest build:view ${targetId} --json`, { timeout: 60000 });
  if (!result.success) return { error: result.error, build_id: targetId };
  
  try {
    const data = JSON.parse(result.output);
    return {
      build_id: targetId,
      status: data.status,
      logs_url: data.logsUrl,
      expo_dashboard: `https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/${targetId}`
    };
  } catch {
    return { build_id: targetId, raw_output: result.output.slice(-5000) };
  }
}

async function checkLocalServer() {
  const ports = [8081, 8082, 8083, 19000, 19001, 19002];
  const runningPorts = [];
  
  for (const port of ports) {
    await new Promise(resolve => {
      const socket = new net.Socket();
      socket.setTimeout(300);
      socket.on('connect', () => { socket.destroy(); runningPorts.push(port); resolve(); });
      socket.on('timeout', () => { socket.destroy(); resolve(); });
      socket.on('error', () => { socket.destroy(); resolve(); });
      socket.connect(port, '127.0.0.1');
    });
  }
  
  let metroInfo = 'not_running';
  for (const port of runningPorts) {
    try {
      const resp = await fetch(`http://localhost:${port}/`);
      if (resp.ok) { metroInfo = { port, status: 'running', endpoint: `http://localhost:${port}` }; break; }
    } catch {}
  }
  
  let nodeProcesses = 0;
  try {
    const out = execSync('tasklist /FI "IMAGENAME eq node.exe" /FO CSV', { encoding: 'utf8' });
    nodeProcesses = (out.match(/node\.exe/g) || []).length;
  } catch {}
  
  return {
    running_ports: runningPorts,
    metro: metroInfo,
    node_processes: nodeProcesses,
    project_dir: PROJECT_DIR,
    start_command: 'npx expo start --tunnel'
  };
}

function runTypecheck() {
  const result = runCmd('npx tsc --noEmit', { timeout: 120000 });
  return {
    success: result.success,
    stdout: result.output.slice(-3000),
    stderr: result.stderr?.slice(-3000) || '',
    exit_code: result.code || 0
  };
}

function runLint() {
  const result = runCmd('npx expo lint', { timeout: 120000 });
  return {
    success: result.success,
    stdout: (result.output || '').slice(-3000),
    stderr: (result.stderr || '').slice(-3000),
    exit_code: result.code || 0
  };
}

// ===== CLI =====
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  switch (command) {
    case 'build-status':
      console.log(JSON.stringify(await checkBuildStatus(), null, 2));
      break;
    case 'apk-url':
      console.log(JSON.stringify(await getLatestApk(), null, 2));
      break;
    case 'logs':
      console.log(JSON.stringify(await viewExpoLogs(args[1] || null), null, 2));
      break;
    case 'local-server':
      console.log(JSON.stringify(await checkLocalServer(), null, 2));
      break;
    case 'typecheck':
      console.log(JSON.stringify(runTypecheck(), null, 2));
      break;
    case 'lint':
      console.log(JSON.stringify(runLint(), null, 2));
      break;
    case 'all':
      const [build, apk, server, ts, ln] = await Promise.all([
        checkBuildStatus(), getLatestApk(), checkLocalServer(), 
        Promise.resolve(runTypecheck()), Promise.resolve(runLint())
      ]);
      console.log(JSON.stringify({ build, apk, server, typecheck: ts, lint: ln }, null, 2));
      break;
    default:
      console.log(`
Zaja Motor Monitor - Tools:
  node index.js build-status     # Estado del build EAS
  node index.js apk-url          # Link directo al APK
  node index.js logs [buildId]   # Logs del build
  node index.js local-server     # Servidor local Expo
  node index.js typecheck        # TypeScript check
  node index.js lint             # Expo lint
  node index.js all              # Todo junto
      `);
  }
}

main().catch(e => console.error(JSON.stringify({ error: e.message })));