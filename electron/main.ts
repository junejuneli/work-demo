import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  executeCLI,
  abortCLI,
  startInteractiveSession,
  sendInputToSession,
  stopInteractiveSession,
  resizeInteractiveSession,
  type CLIOptions,
  type CLIMessage,
  type CLIInteractiveOptions
} from './cli-executor'

// ES module fix for __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
const distPath = path.join(__dirname, '../dist')
process.env.DIST = distPath

const publicPath = app.isPackaged
  ? distPath
  : path.join(distPath, '../public')

process.env.VITE_PUBLIC = publicPath

let win: BrowserWindow | null

// Disable GPU acceleration for Windows 7
if (process.platform === 'win32') {
  app.disableHardwareAcceleration()
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(publicPath, 'vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      // Warning: Setting these to true can be a security risk
      // Only enable if you understand the implications
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Test active push message to Renderer-process
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', new Date().toLocaleString())
  })

  // Load the app
  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    // In development mode, load from vite dev server
    win.loadURL(devServerUrl)
    // Open DevTools in development
    win.webContents.openDevTools()
  } else {
    // In production, load the built files
    win.loadFile(path.join(distPath, 'index.html'))
  }
}

// Register IPC handlers for CLI execution
function registerCLIHandlers() {
  // Execute CLI command with streaming output
  ipcMain.handle('cli:execute', async (event, command: string, options: CLIOptions) => {
    console.log('IPC: cli:execute called with:', command, options)

    try {
      // Execute CLI and send streaming messages back to renderer
      await executeCLI(command, options, (message: CLIMessage) => {
        event.sender.send('cli:message', message)
      })

      return { success: true }
    } catch (error) {
      console.error('CLI execution error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  })

  // Abort CLI execution
  ipcMain.handle('cli:abort', async (_event, sessionId: string) => {
    console.log('IPC: cli:abort called for session:', sessionId)
    const aborted = abortCLI(sessionId)
    return { success: aborted }
  })

  // Start interactive CLI session
  ipcMain.handle('cli:startInteractive', async (event, options: CLIInteractiveOptions) => {
    console.log('IPC: cli:startInteractive called with options:', options)

    const webContents = event.sender

    try {
      const { sessionId } = startInteractiveSession(options, {
        onData: (id, chunk) => {
          if (!webContents.isDestroyed()) {
            webContents.send('cli:session-data', {
              sessionId: id,
              data: chunk
            })
          }
        },
        onExit: (id, exitCode, signal) => {
          if (!webContents.isDestroyed()) {
            webContents.send('cli:session-exit', {
              sessionId: id,
              exitCode,
              signal
            })
          }
        }
      })

      return { success: true, sessionId }
    } catch (error) {
      console.error('Failed to start interactive session:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  })

  // Send input to interactive session
  ipcMain.handle('cli:sendInput', async (_event, sessionId: string, input: string) => {
    const success = sendInputToSession(sessionId, input)
    return { success }
  })

  // Resize interactive session
  ipcMain.handle('cli:resizeSession', async (_event, sessionId: string, cols: number, rows: number) => {
    const success = resizeInteractiveSession(sessionId, cols, rows)
    return { success }
  })

  // Stop interactive session
  ipcMain.handle('cli:stopSession', async (_event, sessionId: string) => {
    const success = stopInteractiveSession(sessionId)
    return { success }
  })
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  registerCLIHandlers()
  createWindow()
})

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

// On macOS, re-create window when dock icon is clicked
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
