# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Bubometro is an Italian-language single-page web app for ULSS 6 Euganea (Veneto region healthcare) that generates printable verification reports for differential circuit breakers per Italian electrical standard CEI 64-8/7, V2, Art. 710.62f. It simulates an A4 document with form fields, a measurements table, and automatic pass/fail compliance logic.

## Commands

- `npm run dev` — Start Vite dev server
- `npm run build` — Production build (outputs to `dist/`)
- `npm run preview` — Preview production build locally
- `npm run electron:dev` — Build and launch locally in Electron window
- `npm run electron:build` — Build portable `.exe` (outputs to `release/Bubometro.exe`)

No test runner or linter is configured.

## Architecture

This is a minimal React 19 + Vite 6 app with Tailwind CSS v4 (via `@tailwindcss/vite` plugin). There is no routing, no state management library, and no backend. The app can also be packaged as a portable Windows `.exe` via Electron + electron-builder.

**Entire UI lives in one component:** `src/components/DashboardDifferenziali.jsx` (~455 lines). `App.jsx` simply renders it. All state is local `useState`/`useEffect`/`useMemo` within that component.

### Key domain logic (in `DashboardDifferenziali.jsx`)

- **Auto-calculation:** When a user enters a trip time (`tempo` field), the row outcome (`esito`) is automatically computed:
  - Class G (General): pass if time <= 300ms
  - Class S (Selective): pass if time <= 500ms
  - If the test button (`tastoProva`) is unchecked after a measurement, the row is forced to KO
- **Global compliance** (`isGlobalCompliant` memo): all measured rows must be OK and have test button checked
- **Three sections** in the table: Normale, Privilegiata, Assoluta — each with independently managed rows

### Styling

- Tailwind CSS v4 with `@import "tailwindcss"` in `src/index.css`
- Print styles via `print:` Tailwind variants and an injected `<style>` block for `@page` sizing
- The layout simulates an A4 sheet (`max-w-[210mm]`, `min-h-[297mm]`)

### Electron packaging

- **Main process:** `electron/main.cjs` (CommonJS, required because `"type": "module"` in package.json)
- **Build tool:** electron-builder configured in the `"build"` field of `package.json`
- **Target:** `portable` — produces a single self-extracting `.exe`, no installation required
- **Code signing:** disabled (`signAndEditExecutable: false`) — no certificate configured
- **Output:** `release/Bubometro.exe`
- **Asset paths:** `base: './'` in `vite.config.js` ensures relative paths for Electron's `file://` protocol

### Language

All UI text is in Italian. Field names and domain terms follow Italian electrical engineering conventions.
