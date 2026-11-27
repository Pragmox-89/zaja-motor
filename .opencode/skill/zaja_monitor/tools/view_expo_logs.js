const { execSync } = require('child_process');
const path = require('path');

function viewLogs(buildId = null) {
  const projectDir = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');
  
  try {
    let targetBuildId = buildId;
    
    if (!targetBuildId) {
      const output = execSync('npx eas-cli@latest build:list --platform=android --limit=1 --json', {
        cwd: projectDir,
        encoding: 'utf8',
        timeout: 30000
      });
      const builds = JSON.parse(output);
      if (!builds || builds.length === 0) {
        return { error: 'No builds found' };
      }
      targetBuildId = builds[0].id;
    }
    
    const result = execSync(`npx eas-cli@latest build:view ${targetBuildId} --json`, {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60000
    });
    
    try {
      const data = JSON.parse(result);
      return {
        build_id: targetBuildId,
        status: data.status,
        logs_url: data.logsUrl,
        expo_dashboard: `https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/${targetBuildId}`
      };
    } catch {
      return {
        build_id: targetBuildId,
        raw_output: result.slice(-5000),
        expo_dashboard: `https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/${targetBuildId}`
      };
    }
  } catch (error) {
    return { error: error.message, build_id: targetBuildId };
  }
}

const buildId = process.argv[2] || null;
console.log(JSON.stringify(viewLogs(buildId), null, 2));