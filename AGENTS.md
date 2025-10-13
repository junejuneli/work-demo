# Repository Guidelines

## Project Structure & Module Organization
`src/` holds the TypeScript React frontend, with feature directories under `components/` and `pages/` and shared contracts in `types/`. The Electron process code lives in `electron/`, while built bundles land in `dist/` and `dist-electron/`. Static assets and the Vite entrypoint sit in `public/` and `index.html`. All reader-facing documentation belongs in `product-docs/`; update `product-docs/DOCUMENT_MAP.md` whenever you add or rename a file and log noticeable changes in `product-docs/CHANGELOG.md`.

## Build, Test, and Development Commands
Install dependencies with `pnpm install`. Run `pnpm dev` for the Vite development server and hot reload, or `pnpm preview` to inspect the production bundle. Use `pnpm build` to compile the renderer, generate Electron artifacts, and stage assets under `release/`. Guard correctness with `pnpm lint` for ESLint rules and `pnpm type-check` for strict TypeScript validation. For documentation, switch to `product-docs/` before running `python3 -m http.server 8000` for a quick preview and `npx markdownlint .` to enforce spacing and heading rules.

## Coding Style & Naming Conventions
Adhere to TypeScript strictness and React function components. Favor descriptive PascalCase for components, camelCase for utilities, and suffix shared hooks with `use`. Keep Markdown around 100 characters per line, apply ATX headings, and include language hints in fenced code blocks. New documentation files should reuse numeric prefixes (for example `PRD-07-MVP产品规划.md`) and remain in Chinese when matching existing conventions.

## Testing Guidelines
This project relies on linting, static typing, and manual QA. When adding features, co-locate lightweight checks as `.test.tsx` files or document manual verification steps if no automation is available. Always run `pnpm lint`, `pnpm type-check`, and an app preview (`pnpm dev` or the docs server) before opening a pull request, and confirm cross-document links using `npx markdown-link-check -r .` when touching the docs.

## Commit & Pull Request Guidelines
Use Conventional Commits (for example `docs: update employee system spec`) with imperative messages under 72 characters. Group related edits into a single PR, link the relevant issue, and describe affected areas plus validation steps. Attach screenshots or recordings for UI or documentation changes that rely on imagery. When new docs are added, note the updates in `DOCUMENT_MAP.md`, mention the entry in `CHANGELOG.md`, and include any manual verification you performed in the PR body.

## Security & Configuration Tips
Never commit credentials, tokens, or proprietary employee data; use placeholders like `YOUR_TOKEN`. Prefer relative paths for all internal links so local preview servers resolve correctly, and keep environment-specific configuration inside `.env` files that stay untracked.

## Agent-Specific Notes
Stay inside `product-docs/` unless a task explicitly targets application code. Preserve existing cross-links, mirror file naming patterns within `employee-system/`, and run lint plus preview commands before handing work back to the team.
