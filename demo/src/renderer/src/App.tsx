import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import TerminalPanel, { TerminalPanelApi } from "./components/TerminalPanel";

type SessionStatus = "running" | "exited" | "error";

type Session = {
  id: string;
  command: string;
  status: SessionStatus;
  buffer: string;
  exitCode: number | null;
  signal: string | null;
  startedAt: number;
  cols: number;
  rows: number;
};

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

const isWindows = typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("windows");
const defaultCommand = isWindows ? "dir" : "ls";

export default function App() {
  const [command, setCommand] = useState(defaultCommand);
  const [sessions, setSessions] = useState<Record<string, Session>>({});
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const terminalApiRef = useRef<TerminalPanelApi | null>(null);
  const activeSessionRef = useRef<string | null>(null);

  useEffect(() => {
    activeSessionRef.current = activeSessionId;
  }, [activeSessionId]);

  useEffect(() => {
    const dispose = window.cli.onStream((event) => {
      setSessions((prev) => reduceSessions(prev, event));
      setActiveSessionId((prev) => prev ?? event.id);

      const isActive = activeSessionRef.current === event.id;
      if (!isActive) {
        return;
      }

      if (event.type === "stdout" && event.data) {
        terminalApiRef.current?.write(event.data);
      }

      if (event.type === "error" && event.data) {
        const text = event.data.endsWith("\n") ? event.data : `${event.data}\n`;
        terminalApiRef.current?.write(`\u001b[31m${text}\u001b[0m`);
      }

      if (event.type === "exit") {
        const signalText = event.signal ? `, signal=${event.signal}` : "";
        const summary = `\r\n\x1b[38;5;111m进程结束: code=${event.code ?? "N/A"}${signalText}\x1b[0m\r\n`;
        terminalApiRef.current?.write(summary);
      }
    });

    return () => {
      dispose();
    };
  }, []);

  const orderedSessions = useMemo(() => {
    return Object.values(sessions).sort((a, b) => b.startedAt - a.startedAt);
  }, [sessions]);

  const handleRun = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = command.trim();
    if (!trimmed) {
      setErrorMessage("请输入要执行的命令");
      return;
    }

    try {
      setErrorMessage(null);
      const { id } = await window.cli.run(trimmed);

      setSessions((prev) => {
        const existing = prev[id];
        if (existing) {
          return {
            ...prev,
            [id]: {
              ...existing,
              command: trimmed || existing.command,
              status: "running",
              startedAt: existing.startedAt ?? Date.now(),
            },
          };
        }

        return {
          ...prev,
          [id]: {
            id,
            command: trimmed,
            status: "running",
            buffer: "",
            exitCode: null,
            signal: null,
            startedAt: Date.now(),
            cols: 120,
            rows: 30,
          },
        };
      });

      setActiveSessionId(id);
      activeSessionRef.current = id;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
    }
  };

  const handleTerminate = () => {
    if (!activeSessionId) {
      return;
    }
    window.cli.terminate(activeSessionId);
  };

  const handleResize = useCallback(
    (cols: number, rows: number) => {
      if (!activeSessionId) {
        return;
      }
      window.cli.resize(activeSessionId, { cols, rows });
      setSessions((prev) => {
        const current = prev[activeSessionId];
        if (!current) {
          return prev;
        }
        if (current.cols === cols && current.rows === rows) {
          return prev;
        }
        return {
          ...prev,
          [activeSessionId]: {
            ...current,
            cols,
            rows,
          },
        };
      });
    },
    [activeSessionId]
  );

  const handleUserInput = useCallback(
    (data: string) => {
      if (!activeSessionId || !data) {
        return;
      }
      window.cli.sendInput(activeSessionId, data, { raw: true });
    },
    [activeSessionId]
  );

  useEffect(() => {
    if (!activeSessionId) {
      return;
    }
    const session = sessions[activeSessionId];
    if (!session) {
      return;
    }
    terminalApiRef.current?.reset(session.buffer);
    terminalApiRef.current?.focus();
  }, [activeSessionId, sessions]);

  const clearSessions = () => {
    setSessions({});
    setActiveSessionId(null);
    activeSessionRef.current = null;
  };

  const activeSession = activeSessionId ? sessions[activeSessionId] : undefined;

  const sendControl = (sequence: string) => {
    if (!activeSessionId) {
      return;
    }
    window.cli.sendInput(activeSessionId, sequence, { raw: true });
  };

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1>命令行代理演示</h1>
          <p>通过 Electron 将命令行交互映射到可视化界面。</p>
        </div>
        <div className="app__header-actions">
          <button className="secondary" onClick={clearSessions} disabled={orderedSessions.length === 0}>
            清空记录
          </button>
        </div>
      </header>

      <section className="panel">
        <form className="command-form" onSubmit={handleRun}>
          <label htmlFor="command">命令</label>
          <div className="command-input-group">
            <input
              id="command"
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder={isWindows ? "例如: powershell -NoExit" : "例如: python3"}
              autoComplete="off"
            />
            <button type="submit" className="primary">
              执行
            </button>
          </div>
        </form>
        {errorMessage && <p className="error-text">{errorMessage}</p>}
      </section>

      <section className="layout">
        <aside className="sessions">
          <h2>执行历史</h2>
          <ul>
            {orderedSessions.map((session) => (
              <li key={session.id} className={session.id === activeSessionId ? "active" : ""}>
                <button type="button" onClick={() => setActiveSessionId(session.id)}>
                  <span className="command">{session.command}</span>
                  <span className={`status status--${session.status}`}>
                    {session.status === "running"
                      ? "运行中"
                      : session.status === "error"
                      ? "异常"
                      : `结束 (code ${session.exitCode ?? 0})`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="terminal">
          {activeSession ? (
            <>
              <div className="terminal__toolbar">
                <div>
                  <strong>会话 ID:</strong> {activeSession.id.slice(0, 8)}
                  <span className={`badge badge--${activeSession.status}`}>
                    {activeSession.status === "running" ? "运行中" : activeSession.status === "error" ? "异常" : "已结束"}
                  </span>
                </div>
                <div className="terminal__actions">
                  <button className="secondary" onClick={handleTerminate} disabled={activeSession.status !== "running"}>
                    终止
                  </button>
                  <button className="secondary" onClick={() => sendControl("\u0003")} disabled={activeSession.status !== "running"}>
                    Ctrl+C
                  </button>
                  <button className="secondary" onClick={() => sendControl("\u0004")} disabled={activeSession.status !== "running"}>
                    Ctrl+D
                  </button>
                </div>
              </div>

              <TerminalPanel
                onInput={handleUserInput}
                onResize={handleResize}
                registerApi={(api) => {
                  terminalApiRef.current = api;
                }}
                activeSessionKey={activeSession.id}
              />

              {activeSession.status !== "running" && (
                <footer className="terminal__footer">
                  <span>
                    退出码: {activeSession.exitCode ?? "N/A"}
                    {activeSession.signal ? ` (signal: ${activeSession.signal})` : ""}
                  </span>
                </footer>
              )}
            </>
          ) : (
            <div className="placeholder">
              <p>暂无会话，输入命令后点击执行。</p>
            </div>
          )}
        </main>
      </section>
    </div>
  );
}

function reduceSessions(prev: Record<string, Session>, event: StreamEvent): Record<string, Session> {
  if (event.type === "start") {
    const next: Session = {
      id: event.id,
      command: event.command ?? prev[event.id]?.command ?? "",
      status: "running",
      buffer: "",
      exitCode: null,
      signal: null,
      startedAt: prev[event.id]?.startedAt ?? Date.now(),
      cols: event.cols ?? prev[event.id]?.cols ?? 120,
      rows: event.rows ?? prev[event.id]?.rows ?? 30,
    };
    return {
      ...prev,
      [event.id]: next,
    };
  }

  const existing = prev[event.id];
  if (!existing) {
    return prev;
  }

  const buffer = existing.buffer ?? "";
  let updatedBuffer = buffer;
  let status: SessionStatus = existing.status;
  let exitCode = existing.exitCode;
  let signal = existing.signal;

  if ((event.type === "stdout" || event.type === "stderr") && event.data) {
    updatedBuffer += event.data;
  }

  if (event.type === "error" && event.data) {
    const text = event.data.endsWith("\n") ? event.data : `${event.data}\n`;
    updatedBuffer += `\u001b[31m${text}\u001b[0m`;
    status = "error";
  }

  if (event.type === "exit") {
    status = "exited";
    exitCode = event.code ?? null;
    signal = event.signal ?? null;
    const signalText = signal ? `, signal=${signal}` : "";
    const summary = `\r\n\x1b[38;5;111m进程结束: code=${exitCode ?? "N/A"}${signalText}\x1b[0m\r\n`;
    updatedBuffer += summary;
  }

  return {
    ...prev,
    [event.id]: {
      ...existing,
      command: event.command ?? existing.command,
      status,
      exitCode,
      signal,
      buffer: updatedBuffer,
    },
  };
}
