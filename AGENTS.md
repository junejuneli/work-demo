# Repository Guidelines

## Project Structure & Module Organization
- `product-docs/` – primary content (PRDs, tech design, READMEs).
- `product-docs/employee-system/` – architecture notes and specs for the employee system.
- Key maps: `product-docs/DOCUMENT_MAP.md`; release notes: `product-docs/CHANGELOG.md`.

## Build, Test, and Development Commands
- Navigate: `cd product-docs`
- Preview locally (simple HTTP for relative links): `python3 -m http.server 8000`
- Optional Markdown lint (if you have markdownlint-cli): `npx markdownlint .`
- Optional link check (if installed): `npx markdown-link-check -r .`

## Coding Style & Naming Conventions
- Markdown headings use ATX style (`#`, `##`, `###`).
- Keep lines readable (~100 chars); wrap prose paragraphs sensibly.
- File names follow existing patterns, e.g. `PRD-07-MVP产品规划.md`, `TDD-01-技术架构设计.md`.
- Prefer descriptive, concise titles; sentence case for headings.
- Use fenced code blocks with language hints (e.g., ```bash) and relative links between docs.

## Testing Guidelines
- Before opening a PR:
  - Spell-check and scan for broken links (use the optional link checker above).
  - Verify cross-references appear in `DOCUMENT_MAP.md` when adding new docs.
  - Update `CHANGELOG.md` when changes impact readers (new sections, major edits).
  - Open via a Markdown preview to validate headings, lists, and tables render properly.

## Commit & Pull Request Guidelines
- Use Conventional Commits: `docs:`, `feat:`, `chore:`, `refactor:`, `fix:`.
- Commit messages: imperative mood, short subject (<72 chars), optional body with rationale.
- PRs should include: clear summary, scope of files changed, screenshots (if diagrams/visuals), and linked issues.
- Keep PRs focused and small; group related edits in one PR.

## Security & Configuration Tips
- Do not include secrets, API keys, or sensitive personal data in docs or examples.
- Prefer redacted examples and environment placeholders (e.g., `YOUR_TOKEN`).
- Use relative links within this repo; avoid relying on unstable external URLs.

## Agent-Specific Notes
- Keep changes within `product-docs/` unless explicitly requested.
- Preserve existing naming patterns and cross-links; update maps and changelog as needed.
