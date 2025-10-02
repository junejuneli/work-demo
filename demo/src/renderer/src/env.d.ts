type CliStreamEvent = {
  id: string;
  type: "start" | "stdout" | "stderr" | "error" | "exit";
  data?: string;
  code?: number | null;
  signal?: string | null;
  command?: string;
  cols?: number;
  rows?: number;
};

type CliRunResult = {
  id: string;
};

interface CliApi {
  run(command: string, options?: { cwd?: string; env?: Record<string, string> }): Promise<CliRunResult>;
  sendInput(
    id: string,
    input: string,
    options?: { appendNewline?: boolean; end?: boolean; raw?: boolean }
  ): void;
  resize(id: string, size: { cols: number; rows: number }): void;
  terminate(id: string): void;
  onStream(callback: (event: CliStreamEvent) => void): () => void;
}

declare global {
  interface Window {
    cli: CliApi;
  }
}

export {};
