# Repository Guidelines

## Project Structure & Module Organization
- **Root docs**: All product materials live in `product-docs/`. Reference maps in `DOCUMENT_MAP.md`, and record releases in `CHANGELOG.md`.
- **Feature notes**: Architecture and specs for the employee platform are grouped under `product-docs/employee-system/`.
- **Supporting assets**: Keep diagrams, tables, and shared templates alongside their related Markdown file to preserve relative links.

## Build, Test, and Development Commands
- **Serve locally**: `cd product-docs && python3 -m http.server 8000` spins up a lightweight preview so you can verify relative links and anchors.
- **Markdown lint**: `npx markdownlint .` applies repository style checks if the CLI is installed.
- **Link validation**: `npx markdown-link-check -r .` recursively scans for broken references when the tool is available.

## Coding Style & Naming Conventions
- **Headings**: Use ATX syntax (`#`, `##`, `###`) with sentence-case titles.
- **Formatting**: Wrap prose near 100 characters, favor short paragraphs, and add fenced blocks with language hints (```` ```bash ````).
- **Filenames**: Follow existing patterns like `PRD-07-MVP产品规划.md` or `TDD-01-技术架构设计.md`; avoid renames unless coordinated.

## Testing Guidelines
- **Coverage**: Run targeted lint and link checks before requesting review; investigate warnings rather than suppressing them.
- **Preview**: Open the Markdown server or editor preview to confirm tables, lists, and cross-links render correctly.
- **Cross-references**: Update `DOCUMENT_MAP.md` when adding or relocating documents to keep navigation accurate.

## Commit & Pull Request Guidelines
- **Commit messages**: Use Conventional Commits (`docs:`, `feat:`, `chore:`, `fix:`, `refactor:`) with imperative subjects under 72 characters.
- **Pull requests**: Provide a focused summary, enumerate affected files, attach previews for diagrams, and link any tracking issues.
- **Scope**: Group related edits; split unrelated changes into separate PRs to keep reviews efficient.

## Security & Configuration Tips
- **Sanitized content**: Redact secrets and personal data; prefer placeholders like `YOUR_TOKEN` in examples.
- **Links**: Favor relative paths within this repository and verify external URLs periodically.
- **Workspace boundaries**: Limit edits to `product-docs/` unless explicitly asked to modify other areas.
