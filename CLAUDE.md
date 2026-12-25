# CLAUDE.md — Workbench

## Project Overview

Workbench is a personal productivity app built with React 19, TypeScript, Vite, and Tailwind CSS. It provides time tracking, task management, daily notes, and PTO tracking — all stored in localStorage for zero-backend simplicity.

## Architecture

```
src/
├── components/          # React components organized by feature
│   ├── layout/          # AppShell, Header, AppNav, StorageNotice, ErrorScreen
│   ├── timer/           # TimerView and sub-components
│   ├── tasks/           # TasksView with drag-and-drop
│   ├── notes/           # NotesView with markdown editor and search
│   ├── pto/             # PtoView with calendar and settings
│   ├── stats/           # StatsModal with period filtering
│   ├── settings/        # SettingsModal with feature toggles, data import/export
│   └── shared/          # Modal, ConfirmDialog, Toast
├── contexts/            # AppContext — single global state provider
├── services/            # Storage and its status, import, time entry rules, date utilities, PTO constants
├── types/               # TypeScript interfaces and types
├── styles/              # Global CSS (Tailwind base + custom animations)
└── test/                # Test setup (jsdom, localStorage mock)
```

## Key Patterns

- **State management**: Single `AppContext` wraps the entire app. All state reads/writes go through this context. No direct localStorage calls from components.
- **Storage layer**: `services/storage.ts` is the only file that touches localStorage. All keys are prefixed with `wb_` to avoid collisions.
- **Data compatibility**: v1 (single HTML file) and v2 (this React app) share the same localStorage schema. Users can import/export between them seamlessly.
- **Path aliases**: `@/` maps to `src/` — use this for all imports instead of relative paths.

## Commands

```bash
npm run dev            # Start dev server on port 5500
npm run build          # TypeScript check + Vite build
npm run lint           # Oxlint check
npm run lint:fix       # Auto-fix lint issues
npm run format         # Format every file with Prettier
npm run format:check   # Check formatting without changing files
npm run typecheck      # TypeScript compiler check (no emit)
npm run test           # Run all tests once
npm run test:watch     # Watch mode for tests
npm run test:coverage  # Generate coverage report
npm run validate       # Full CI check: typecheck + lint + format + test
```

## Code standards

Rules: `~/Documents/claude/projects/code-standards/core.md`. `npm run format` writes the shared Prettier formatting (110
characters). `npm run validate` runs types, lint (Oxlint, shared rules; ESLint is gone), formatting and tests before every commit,
and GitHub runs it plus the build on every PR.

- Say it when something fails: `StorageNotice` when the browser won't save or couldn't read what it had (a copy of damaged data
  is kept under `<key>_unreadable`), `ErrorScreen` when a screen breaks, and a toast for the rest. Success toasts are hidden
  while the browser refuses to save, so nothing says "saved" when it wasn't.
- Storage functions return false when they couldn't save. `saveTogether` puts everything back if one part doesn't fit.
- Styling is Tailwind classes, with the colors in `@theme` in `src/styles/globals.css`. Custom CSS is only for animations and browser quirks.
- Tests sit next to source files. Every control needs a name a screen reader can use, which is also how the tests find it.

## Data Model

All data lives in localStorage under `wb_*` keys:

| Key | Type | Description |
|---|---|---|
| `wb_timeEntries` | `TimeEntry[]` | Time tracking entries |
| `wb_categories` | `string[]` | Timer categories |
| `wb_runningTimer` | `RunningTimer \| null` | Currently active timer |
| `wb_tasks` | `Task[]` | Task items with ordering |
| `wb_notes` | `Note[]` | Saved notes (body + timestamps), stepped through with prev/next arrows; date shown as metadata. Older shapes (date-keyed map, v5 title/color notes) are normalized on read. |
| `wb_ptoSettings` | `PtoSettings \| null` | PTO configuration |
| `wb_ptoEntries` | `PtoEntry[]` | Logged PTO days |
| `wb_ptoHolidays` | `Holiday[]` | Company holidays |
| `wb_featureToggles` | `FeatureToggles` | Which features are visible |

## Import/Export

The app exports JSON with `version: 7` including all data. Import (`services/import-data.ts`) keeps what is here and adds what is new; PTO settings and holidays are replaced. A file with anything unreadable in it is refused whole. Backward-compatible with older exports: notes from any prior shape (date-keyed map, v5 title/color `Note[]`) are normalized to the current `Note[]` model on import.

## Adding Features

1. Define types in `src/types/index.ts`
2. Add storage functions in `src/services/storage.ts`
3. Add state + actions to `src/contexts/AppContext.tsx`
4. Create component in the appropriate feature directory
5. Write tests alongside the source
6. Run `npm run validate` before committing

## Open work

- (2026-12-24) Code standards: shared settings, messages when something fails, labels and keyboard use
  ([PR #5](https://github.com/webdevmario/workbench/pull/5)). Dependencies are up to date (2026-12-24).
- **PTO only knows 2026** (found 2026-12-24, not decided): the titles say 2026, the start-year list stops at 2026, and days used
  counts every entry ever logged. From January 1, last year's days still count against the new year.
- Settings > Shortcuts lists two that don't exist: "Save (in any modal) ⌘S" and "Save & close note ⌘↩".
- Two tabs open at once overwrite each other: each saves its own copy of the whole list.
- On a phone the page is wider than the screen, and the edit and delete buttons only show on hover.
