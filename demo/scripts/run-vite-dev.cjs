const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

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
const viteBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "vite.cmd" : "vite"
);

const child = spawn(
  viteBin,
  [
    "dev",
    "--config",
    path.join(root, "vite.config.ts"),
    "--port",
    String(port),
    "--strictPort"
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_DEV_SERVER_PORT: String(port)
    }
  }
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.exit(1);
  } else {
    process.exit(code ?? 0);
  }
});
