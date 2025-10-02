import { contextBridge, ipcRenderer } from "electron";

type StreamEvent = {
  id: string;
  type: "start" | "stdout" | "stderr" | "error" | "exit";
  data?: string;
  code?: number | null;
  signal?: string | null;
  command?: string;
  cols?: number;
  rows?: number;
};

const cliApi = {
  run(command: string, options?: { cwd?: string; env?: Record<string, string> }) {
    return ipcRenderer.invoke("cli:run", { command, ...options });
  },
  sendInput(
    id: string,
    input: string,
    options?: { appendNewline?: boolean; end?: boolean; raw?: boolean }
  ) {
    ipcRenderer.send("cli:stdin", {
      id,
      input,
      appendNewline: options?.appendNewline,
      end: options?.end,
      raw: options?.raw,
    });
  },
  resize(id: string, size: { cols: number; rows: number }) {
    ipcRenderer.send("cli:resize", { id, ...size });
  },
  terminate(id: string) {
    ipcRenderer.send("cli:terminate", { id });
  },
  onStream(callback: (event: StreamEvent) => void) {
    const listener = (_event: Electron.IpcRendererEvent, payload: StreamEvent) => {
      callback(payload);
    };

    ipcRenderer.on("cli:stream", listener);

    return () => {
      ipcRenderer.removeListener("cli:stream", listener);
    };
  },
};

contextBridge.exposeInMainWorld("cli", cliApi);

export type { StreamEvent };
