const { execSync } = require('child_process');
const path = require('path');

function checkBuildStatus() {
  const projectDir = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');
  
  try {
    const output = execSync('npx eas-cli@latest build:list --platform=android --limit=5 --json', {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60000
    });
    
    const builds = JSON.parse(output);
    
    if (!builds || builds.length === 0) {
      return { status: 'no_builds', message: 'No builds found' };
    }
    
    const latest = builds[0];
    return {
      status: latest.status,
      build_id: latest.id,
      created_at: latest.createdAt,
      platform: latest.platform,
      profile: latest.profile,
      artifacts_url: latest.artifacts?.buildUrl,
      all_builds: builds.slice(0, 5).map(b => ({
        id: b.id,
        status: b.status,
        created: b.createdAt,
        profile: b.profile
      }))
    };
  } catch (error) {
    return { error: error.message, stderr: error.stderr?.toString() };
  }
}

console.log(JSON.stringify(checkBuildStatus(), null, 2));