const { execSync } = require('child_process');
const os = require('os');
const net = require('net');

const isWindows = os.platform() === 'win32';
const PORTS = [3000, 5173, 8081, 19000];

function killPort(port) {
  try {
    if (isWindows) {
      // Find PID using netstat, then kill it
      const output = execSync(
        `netstat -ano | findstr :${port} | findstr LISTENING`,
        { encoding: 'utf-8', windowsHide: true }
      );
      const lines = output.trim().split('\n');
      const pids = new Set();
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && !isNaN(Number(pid))) {
          pids.add(pid);
        }
      }
      for (const pid of pids) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore', windowsHide: true });
          console.log(`  Killed process ${pid} on port ${port}`);
        } catch {
          // ignore
        }
      }
    } else {
      execSync(`kill $(lsof -t -i:${port}) 2>/dev/null || true`, { stdio: 'ignore' });
    }
  } catch {
    // Port probably not in use
  }
}

console.log('🧹 Cleaning up previous instances...');

for (const port of PORTS) {
  killPort(port);
}

// Small delay to let OS release ports
const start = Date.now();
while (Date.now() - start < 1500) {
  // busy wait for 1.5s
}

console.log('✅ Ports cleared. Starting fresh...\n');
