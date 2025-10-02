import { ipcMain, WebContents } from "electron";
import { randomUUID } from "node:crypto";
import { spawn, IPty } from "node-pty";

type CliRunPayload = {
  command: string;
  cwd?: string;
  env?: Record<string, string>;
};

type CliStreamPayload = {
  id: string;
  type: "start" | "stdout" | "stderr" | "error" | "exit";
  data?: string;
  code?: number | null;
  signal?: string | null;
  command?: string;
  cols?: number;
  rows?: number;
};

type CliSession = {
  id: string;
  command: string;
  pty: IPty;
  webContentsId: number;
};

const sessions = new Map<string, CliSession>();
const cleanupRegistered = new Set<number>();

function broadcast(webContents: WebContents, payload: CliStreamPayload) {
  if (!webContents.isDestroyed()) {
    webContents.send("cli:stream", payload);
  }
}

function registerCleanup(webContents: WebContents) {
  if (cleanupRegistered.has(webContents.id)) {
    return;
  }

  cleanupRegistered.add(webContents.id);
  webContents.once("destroyed", () => {
    for (const [id, session] of sessions) {
      if (session.webContentsId === webContents.id) {
        try {
          session.pty.kill();
        } catch (error) {
          console.error("Failed to terminate pty", error);
        }
        sessions.delete(id);
      }
    }
  });
}

export function registerCliHandlers() {
  ipcMain.handle("cli:run", (event, payload: CliRunPayload) => {
    const command = payload?.command?.trim();
    if (!command) {
      throw new Error("Command must be a non-empty string");
    }

    const shellExecutable = process.platform === "win32" ? "powershell.exe" : process.env.SHELL ?? "/bin/bash";

    const shellArgs = process.platform === "win32"
      ? ["-NoLogo", "-Command", command]
      : ["-l", "-c", command];

    let ptyProcess: IPty;

    try {
      ptyProcess = spawn(shellExecutable, shellArgs, {
        name: "xterm-color",
        cwd: payload.cwd ?? process.cwd(),
        env: { ...process.env, ...payload.env },
        cols: 120,
        rows: 30,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to start command: ${message}`);
    }

    const id = randomUUID();
    const webContents = event.sender;
    const session: CliSession = {
      id,
      command,
      pty: ptyProcess,
      webContentsId: webContents.id,
    };

    sessions.set(id, session);
    registerCleanup(webContents);

    broadcast(webContents, {
      id,
      type: "start",
      command,
      cols: ptyProcess.cols,
      rows: ptyProcess.rows,
    });

    ptyProcess.onData((chunk) => {
      broadcast(webContents, { id, type: "stdout", data: chunk });
    });

    ptyProcess.onExit(({ exitCode, signal }) => {
      const normalizedSignal = signal === undefined || signal === null ? null : String(signal);
      broadcast(webContents, {
        id,
        type: "exit",
        code: exitCode,
        signal: normalizedSignal,
        command,
      });
      sessions.delete(id);
    });

    return { id };
  });

  ipcMain.on(
    "cli:stdin",
    (
      event,
      payload: {
        id: string;
        input: string;
        appendNewline?: boolean;
        end?: boolean;
        raw?: boolean;
      }
    ) => {
      const session = sessions.get(payload.id);
      if (!session) {
        return;
      }

      const appendNewline = payload.appendNewline ?? true;
      const input = payload.input ?? "";

      if (payload.raw) {
        if (input.length > 0) {
          session.pty.write(input);
        }
      } else if (input.length > 0) {
        const newline = process.platform === "win32" ? "\r\n" : "\n";
        const value = appendNewline ? `${input}${newline}` : input;
        session.pty.write(value);
      }

      if (payload.end) {
        try {
          session.pty.kill();
        } catch (error) {
          console.error("Failed to terminate pty", error);
        }
      }
    }
  );

  ipcMain.on(
    "cli:resize",
    (_event, payload: { id: string; cols: number; rows: number }) => {
      const session = sessions.get(payload.id);
      if (!session) {
        return;
      }

      const cols = Number.isFinite(payload.cols) ? Math.max(10, Math.floor(payload.cols)) : session.pty.cols;
      const rows = Number.isFinite(payload.rows) ? Math.max(5, Math.floor(payload.rows)) : session.pty.rows;

      try {
        session.pty.resize(cols, rows);
      } catch (error) {
        console.error("Failed to resize pty", error);
      }
    }
  );

  ipcMain.on("cli:terminate", (_event, payload: { id: string }) => {
    const session = sessions.get(payload.id);
    if (!session) {
      return;
    }

    try {
      session.pty.kill();
    } catch (error) {
      console.error("Failed to terminate pty", error);
    }
  });
}
