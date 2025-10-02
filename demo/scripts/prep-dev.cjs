const fs = require("fs");
const path = require("path");
const portfinder = require("portfinder");

const root = path.resolve(__dirname, "..");
const tmpDir = path.join(root, ".dev");
const portFile = path.join(tmpDir, "port");
const basePort = parseInt(process.env.VITE_DEV_SERVER_PORT ?? "", 10) || 5180;

(async () => {
  try {
    const port = await portfinder.getPortPromise({ port: basePort });
    fs.mkdirSync(tmpDir, { recursive: true });
    fs.writeFileSync(portFile, String(port));
    console.log(`[dev] Vite dev server port: ${port}`);
    process.exit(0);
  } catch (error) {
    console.error("[dev] Failed to determine available port", error);
    process.exit(1);
  }
})();
