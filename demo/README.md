# Electron + Vite + React CLI Proxy Demo

该 demo 演示如何在 Electron 中集成 TypeScript + Vite + React 前端，同时通过
`node-pty` 启动伪终端会话，将命令行工具的交互代理到桌面 UI，支持实时输出、标准输入以及
会话管理。

## 目录结构

```
demo/
├── src/
│   ├── main/        # Electron 主进程 (TypeScript)
│   ├── preload/     # 预加载脚本，暴露安全 API
│   └── renderer/    # Vite + React 前端
├── dist/            # 构建产物（运行 build 后生成）
├── tsconfig*.json   # 主进程 / 预加载 / 渲染进程配置
├── vite.config.ts   # Vite 配置（渲染进程）
└── package.json
```

## 快速开始

```bash
cd demo
yarn install
yarn dev
```

- `yarn dev` 会并行启动：
  - `tsc --watch` (主进程 & 预加载脚本)
  - `vite dev` (React 前端)
- Electron 应用，自动连接到本地开发服务器（从 5180 起自动寻找可用端口）

默认界面提供命令输入框触发会话，并在右侧以 `@xterm/xterm` 渲染的终端全量代理 CLI
交互：可查看实时输出、直接在终端窗口输入、执行组合键（如 Ctrl+C、Ctrl+D），并保留
历史会话记录。

## 命令列表

| 脚本 | 说明 |
|------|------|
| `yarn dev` | 启动主进程/预加载的 TypeScript watch + Vite Dev Server + Electron |
| `yarn build` | 生成生产构建（`dist/main`, `dist/preload`, `dist/renderer`）|
| `yarn start` | 使用 dist 目录中的产物启动 Electron（需先执行 `yarn build`）|
| `yarn package` | 运行 `electron-builder` 打包桌面应用 |

## CLI 代理原理

1. 渲染进程通过 `window.cli.run(command)` 调用预加载层暴露的安全 API。
2. 预加载脚本将请求转发给主进程，`cliManager` 使用 `node-pty` 启动伪终端并订阅
   `onData`、`onExit` 事件，实现交互式命令流。
3. 主进程把实时输出通过 `webContents.send('cli:stream')` 推送回渲染进程。
4. 渲染进程使用 React + `@xterm/xterm` 渲染真实终端，并通过 `onData` 将用户输入以
   raw 模式回传，支持完整 CLI 交互与窗口大小变更同步。

所有进程间通信都走 Electron IPC，预加载层负责确保上下文隔离，避免直接暴露 Node
能力给前端。

## 注意事项

- Windows 默认命令使用 `dir`，macOS/Linux 使用 `ls`，可在界面中自定义命令。
- 支持多平台默认 Shell（Windows 使用 `powershell.exe`，类 Unix 使用登录 shell）。
- 界面侧可发送 Ctrl+C / Ctrl+D 等控制字符，终端输入框直接映射到 `node-pty`。
- 自动监听终端大小变化，并通过 IPC 调整伪终端列数/行数，避免输出换行错位。
- 演示默认启用 shell 命令执行，应结合实际业务限制可执行范围与权限。
- `yarn dev` 会先寻找可用端口（默认起始 5180），若端口被占用会自动递增选择。
- 请先运行 `yarn build` 生成 `dist` 后再执行 `yarn start` 或 `yarn package`。

## 下一步扩展建议

- 增加多标签终端、多命令并行视图。
- 将命令列表保存为模板，便于快速复用常用工具。
- 集成用户权限控制，限制可执行的命令集合。
- 结合日志/分析面板展示命令执行指标或历史记录。
