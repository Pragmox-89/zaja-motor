const { execSync } = require('child_process');
const path = require('path');

function runTypecheck() {
  const projectDir = path.join(process.env.USERPROFILE, 'Documents', 'Proyecto predeterminado', 'zaja-motor');
  
  try {
    const output = execSync('npx tsc --noEmit', {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 120000
    });
    
    return {
      success: true,
      stdout: output.slice(-3000),
      exit_code: 0
    };
  } catch (error) {
    return {
      success: false,
      stdout: error.stdout?.slice(-3000) || '',
      stderr: error.stderr?.slice(-3000) || '',
      exit_code: error.status || 1
    };
  }
}

console.log(JSON.stringify(runTypecheck(), null, 2));