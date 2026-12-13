// Guards the Windows 7 build: Electron 22 is the last line that starts on
// Windows 7/8/8.1. If someone bumps the dependency without moving the legacy
// build off it, this fails the job instead of shipping a binary that cannot run.
const version = require('electron/package.json').version;
const major = parseInt(String(version).split('.')[0], 10);
console.log(`electron ${version} (major ${major})`);
if (!Number.isFinite(major) || major < 22) {
  console.error(`Legacy build needs Electron >= 22 for the toolchain, got ${version}`);
  process.exit(1);
}
if (major > 22) {
  console.error(
    `Electron ${version} does not support Windows 7/8. The legacy build must use Electron 22.x.\n` +
    `Pin "electron": "22.3.27" in package.json before running build:win7.`
  );
  process.exit(1);
}
console.log('OK: Electron 22 is the last version that runs on Windows 7/8/8.1');
