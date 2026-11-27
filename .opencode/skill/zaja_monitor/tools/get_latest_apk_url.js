const { execSync } = require('child_process');
const path = require('path');

function getLatestApk() {
  const projectDir = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');
  
  try {
    const output = execSync('npx eas-cli@latest build:list --platform=android --limit=1 --json', {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60000
    });
    
    const builds = JSON.parse(output);
    if (!builds || builds.length === 0) {
      return { error: 'No builds found' };
    }
    
    const latest = builds[0];
    const artifacts = latest.artifacts || {};
    
    return {
      build_id: latest.id,
      status: latest.status,
      apk_url: artifacts.buildUrl,
      qr_code_url: `https://expo.dev/accounts/rastreattore/projects/zaja-motor/builds/${latest.id}`,
      install_note: artifacts.buildUrl ? 'Abre el link en tu celular o usa adb install' : null
    };
  } catch (error) {
    return { error: error.message };
  }
}

console.log(JSON.stringify(getLatestApk(), null, 2));