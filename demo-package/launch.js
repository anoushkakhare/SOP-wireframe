// Starts the demo server, then opens the browser once the server is listening.
const major = Number(process.versions.node.split('.')[0]);
if (Number.isNaN(major) || major < 18) {
  console.error(`Node.js 18 or higher is required (found ${process.version}).`);
  console.error('Please install Node.js 18+ from https://nodejs.org and try again.');
  process.exit(1);
}

const net = require('net');
const path = require('path');
const { exec } = require('child_process');

const PORT = Number(process.env.PORT || 5001);
const URL = `http://localhost:${PORT}/login`;

function openBrowser() {
  if (process.env.NO_BROWSER) return;
  const cmd = process.platform === 'win32' ? `start "" "${URL}"` : `open "${URL}"`;
  exec(cmd);
}

const probe = net.createServer();
probe.once('error', (err) => {
  console.error(`Cannot start: port ${PORT} is not available (${err.code}).`);
  console.error('The demo may already be running in another window. Close it and try again.');
  process.exit(1);
});
probe.listen(PORT, () => {
  probe.close(() => {
    require(path.join(__dirname, 'backend', 'dist', 'index.js'));
    const wait = () => {
      const socket = net.connect(PORT, 'localhost');
      socket.once('connect', () => {
        socket.end();
        console.log(`\nDemo is ready: ${URL}`);
        console.log('Keep this window open. Close it to stop the demo.\n');
        openBrowser();
      });
      socket.once('error', () => setTimeout(wait, 300));
    };
    wait();
  });
});
