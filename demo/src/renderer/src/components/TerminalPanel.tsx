import { useCallback, useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import "@xterm/xterm/css/xterm.css";

export type TerminalPanelApi = {
  write(data: string): void;
  reset(buffer: string): void;
  focus(): void;
};

type Props = {
  onInput: (data: string) => void;
  onResize?: (cols: number, rows: number) => void;
  registerApi: (api: TerminalPanelApi | null) => void;
  activeSessionKey: string | null;
};

export default function TerminalPanel({ onInput, onResize, registerApi, activeSessionKey }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const terminal = new Terminal({
      convertEol: true,
      cursorBlink: true,
      cursorStyle: "bar",
      fontFamily: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
      fontSize: 14,
      theme: {
        background: "#0f172a",
        foreground: "#f8fafc",
        cursor: "#fbbf24",
        selectionBackground: "rgba(99,102,241,0.35)",
      },
      scrollback: 5000,
    });

    const fitAddon = new FitAddon();
    const linksAddon = new WebLinksAddon();
    terminal.loadAddon(fitAddon);
    terminal.loadAddon(linksAddon);

    const disposeData = terminal.onData((data) => {
      onInput(data);
    });

    terminalRef.current = terminal;
    fitAddonRef.current = fitAddon;

    registerApi({
      write(data: string) {
        if (data) {
          terminal.write(data);
        }
      },
      reset(buffer: string) {
        terminal.reset();
        if (buffer) {
          terminal.write(buffer);
        }
      },
      focus() {
        terminal.focus();
      },
    });

    setIsReady(true);

    return () => {
      registerApi(null);
      disposeData.dispose();
      terminal.dispose();
    };
  }, [onInput, registerApi]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const container = containerRef.current;
    const terminal = terminalRef.current;
    const fitAddon = fitAddonRef.current;

    if (!container || !terminal || !fitAddon) {
      return;
    }

    if (!terminal.element) {
      terminal.open(container);
      fitAddon.fit();
      onResize?.(terminal.cols, terminal.rows);
    }

    const observer = new ResizeObserver(() => {
      if (!container.isConnected) {
        return;
      }
      fitAddon.fit();
      onResize?.(terminal.cols, terminal.rows);
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [isReady, onResize, activeSessionKey]);

  const setContainer = useCallback((node: HTMLDivElement | null) => {
    containerRef.current = node;
    const terminal = terminalRef.current;
    const fitAddon = fitAddonRef.current;

    if (node && terminal && fitAddon) {
      if (!terminal.element) {
        terminal.open(node);
        fitAddon.fit();
        onResize?.(terminal.cols, terminal.rows);
      } else if (terminal.element.parentElement !== node) {
        node.innerHTML = "";
        node.appendChild(terminal.element);
        fitAddon.fit();
        onResize?.(terminal.cols, terminal.rows);
      }
    }
  }, [onResize]);

  return <div className="terminal__viewport" ref={setContainer} />;
}
