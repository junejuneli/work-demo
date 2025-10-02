const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const waitOn = require("wait-on");

const root = path.resolve(__dirname, "..");
const tmpDir = path.join(root, ".dev");
const portFile = path.join(tmpDir, "port");
const defaultPort = parseInt(process.env.VITE_DEV_SERVER_PORT ?? "", 10) || 5180;

function readPort() {
  try {
    const content = fs.readFileSync(portFile, "utf-8");
    const parsed = parseInt(content.trim(), 10);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  } catch (error) {
    console.warn("[dev] Port file not found, using default", error.message);
  }
  return defaultPort;
}

const port = readPort();

async function waitForFiles() {
  await waitOn({
    resources: [
      path.join(root, "dist/main/index.js"),
      path.join(root, "dist/preload/index.js")
    ],
    delay: 100,
    interval: 100,
    simultaneous: 1,
    timeout: 600000,
  });
}

async function waitForServer() {
  await waitOn({
    resources: [`http://localhost:${port}`],
    delay: 100,
    interval: 100,
    simultaneous: 1,
    timeout: 600000,
  });
}

async function main() {
  try {
    await waitForFiles();
    await waitForServer();
  } catch (error) {
    console.error("[dev] wait-on failed", error);
    process.exit(1);
    return;
  }

  const electronBin = path.join(
    root,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "electron.cmd" : "electron"
  );

  const child = spawn(electronBin, ["."], {
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: `http://localhost:${port}`
    }
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.exit(1);
    } else {
      process.exit(code ?? 0);
    }
  });
}

main();
