
const { spawn } = require('child_process');
const path = require('path');

const root = __dirname;
const isWindows = process.platform === 'win32';

const folders = ['server', 'client'];

const children = folders.map(dir => {
  const child = spawn(
    isWindows ? 'npm.cmd' : 'npm',
    ['run', 'dev'],
    {
      cwd: path.join(root, dir),
      stdio: 'inherit',
      shell: isWindows
    }
  );

  child.on('error', error => {
    console.error(`Failed to start ${dir}:`, error.message);
  });

  return child;
});

function stop() {
  children.forEach(child => {
    if (!child.killed) child.kill();
  });

  process.exit();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
