import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const demoPkgDir = path.join(rootDir, 'demo-package');
const zipPath = path.join(demoPkgDir, 'SOP-Wireframe-Demo.zip');

const run = (cmd, args, cwd = rootDir) => {
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
};

run('npm', ['run', 'build:frontend']);
run('npm', ['run', 'bundle:backend']);

const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sop-demo-zip-'));
const appDir = path.join(stageRoot, 'SOP-Wireframe-Demo');

try {
  fs.mkdirSync(path.join(appDir, 'backend', 'dist', 'data'), { recursive: true });
  fs.cpSync(path.join(rootDir, 'frontend', 'dist'), path.join(appDir, 'frontend', 'dist'), { recursive: true });
  fs.copyFileSync(path.join(rootDir, 'backend', 'dist', 'index.js'), path.join(appDir, 'backend', 'dist', 'index.js'));
  fs.copyFileSync(
    path.join(rootDir, 'backend', 'dist', 'data', 'masterData.json'),
    path.join(appDir, 'backend', 'dist', 'data', 'masterData.json'),
  );
  fs.copyFileSync(path.join(demoPkgDir, 'launch.js'), path.join(appDir, 'launch.js'));
  fs.copyFileSync(path.join(demoPkgDir, 'Start Demo.bat'), path.join(appDir, 'Start Demo.bat'));

  if (fs.existsSync(zipPath)) {
    try {
      execFileSync('unzip', ['-q', '-o', zipPath, 'SOP-Wireframe-Demo/runtime/*', '-d', stageRoot], {
        stdio: 'ignore',
      });
    } catch {
      // runtime/node.exe is optional if not in prior zip
    }
  }

  const tmpZip = path.join(stageRoot, 'SOP-Wireframe-Demo.zip');
  run('zip', ['-r', '-q', tmpZip, 'SOP-Wireframe-Demo'], stageRoot);
  fs.copyFileSync(tmpZip, zipPath);
  console.log(`Built ${zipPath}`);
} finally {
  fs.rmSync(stageRoot, { recursive: true, force: true });
}
