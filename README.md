# Work Demo - Electron + React + TypeScript + Vite

A modern desktop application built with Electron, React 19, TypeScript, Vite, and Semi Design UI library.

## Tech Stack

- **Electron 38** - Desktop application framework
- **React 19** - UI library with latest features
- **TypeScript** - Type safety and better DX
- **Vite 7** - Lightning fast build tool
- **Semi Design** - Enterprise-grade UI components
- **pnpm** - Fast, disk space efficient package manager

## Project Structure

```
work_demo/
├── electron/              # Electron main process
│   ├── main.ts           # Main process entry
│   ├── preload.ts        # Preload script for IPC bridge
│   └── tsconfig.json     # TypeScript config for Electron
├── src/                  # React renderer process
│   ├── App.tsx           # Main App component
│   ├── App.css           # App styles
│   ├── main.tsx          # React entry point
│   ├── index.css         # Global styles
│   └── vite-env.d.ts     # Type definitions
├── public/               # Static assets
├── index.html            # HTML template
├── vite.config.ts        # Vite configuration
├── tsconfig.json         # TypeScript config for renderer
└── package.json          # Dependencies and scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

This will:
1. Start the Vite dev server on http://localhost:5173
2. Launch the Electron app with hot reload enabled
3. Open DevTools automatically in development mode

### Building for Production

```bash
pnpm build
```

This will:
1. Type-check the code
2. Build the React app with Vite
3. Create distributable packages with electron-builder

### Scripts

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build for production
- `pnpm preview` - Preview production build
- `pnpm type-check` - Run TypeScript type checking

## Features

- ✅ Hot Module Replacement (HMR) for React
- ✅ TypeScript strict mode enabled
- ✅ Secure IPC communication via contextBridge
- ✅ Semi Design UI components
- ✅ Cross-platform support (macOS, Windows, Linux)
- ✅ Modern ES modules
- ✅ Production-ready build configuration

## Development Notes

### IPC Communication

The app uses Electron's `contextBridge` for secure communication between main and renderer processes. Check `electron/preload.ts` for available APIs.

Example usage in React:
```typescript
// Send message to main
window.electron.send('toMain', data)

// Listen for messages from main
window.electron.on('fromMain', (data) => {
  console.log(data)
})
```

### Adding New Dependencies

```bash
# Add runtime dependency
pnpm add package-name

# Add dev dependency
pnpm add -D package-name
```

### TypeScript Configuration

- `tsconfig.json` - Renderer process (React app)
- `tsconfig.node.json` - Build tools (Vite config)
- `electron/tsconfig.json` - Main process (Electron)

## License

ISC
