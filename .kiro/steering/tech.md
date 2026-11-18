# Tech stack and conventions

- Vite + TypeScript (strict) + React, static PWA. No backend.
- Storage: IndexedDB (or localStorage for small settings). Values stored in SI-style units (g, ml, °C).
- Tests: Vitest + fast-check. The property tests in brief section 16 are required.
- Deploy: static host (GitHub Pages or Netlify) for the public URL.

## Layout
- `src/engine/`: pure functions, no React, no I/O. Salinity, tare, batch, pot, chashu, units.
- `src/data/`: constants and tables (densities, soup salinities, yields, heating times, regional rules with source and checked date).
- `src/ui/`: React components.
- `src/i18n/`: ja / en strings.
- Engine functions are pure, take plain numbers, and return plain objects. Unit conversion for display lives in `src/engine/units.ts` only.

## Rules
- Out-of-table inputs return an explicit "not calculated" result, never a number.
- Every engine module ships with tests. Round-trip and property tests where the brief lists them.
