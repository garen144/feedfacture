# FEEDFACTURE Deep Remediation Summary

**Date:** 2026-05-19  
**Branch:** `chore/remediation-plan-exec` (4 commits)

---

## Smoke Test Results

| Endpoint | Input | Result |
|---|---|---|
| `GET /health` | — | `200 OK` — `authenticated: false` |
| `GET /api/rc/lookup?rc=05 A 4223104 - 01/46` | Valid RC | `200 OK` — `found: true`, returns full record |
| `GET /api/rc/lookup?rc=INVALID123` | Invalid RC | `422` — proper error message |
| `POST /api/session/reset` | — | `200 OK` — session reset confirmed |

---

## Build & Audit Results

| Gate | Result |
|---|---|
| `npm run build` | ✅ 5 chunks, passes |
| `npm audit` | ✅ 0 vulnerabilities |
| `python -m py_compile` (all modules) | ✅ OK |
| Static grep for legacy patterns | ✅ none found |

---

## Resolved Issues (Critical → Minor)

### Critical

| # | Issue | Resolution |
|---|---|---|
| 1 | **API contract mismatch** — `CompanySettings` and `RCLookupInvoice` checked `data.success/data.data` but backend returns flat `{found,...}` | Unified to `data.found` + flat fields across all frontend RC consumers |
| 2 | **Hardcoded HTTP backend URLs** — `http://${window.location.hostname}:5000` in 3 locations caused mixed-content under HTTPS | Centralized `RC_API_BASE` in `utils.js` with env override + protocol-aware fallback |
| 3 | **Duplicate app implementation** — `FeedFacture.jsx` exported a second `App` with duplicated persistence/logic | Quarantined to `LegacyFeedFactureApp()` (non-exported), no runtime import path |
| 4 | **Health endpoint crash** — referenced `sess._logged_in` on facade instead of `sess.session_manager._logged_in` | Fixed attribute path |

### High

| # | Issue | Resolution |
|---|---|---|
| 5 | **Duplicate style key** in `useRCLookup.jsx` detail modal | Removed duplicate `color` key |
| 6 | **`onKeyPress` deprecated** — used in 3 components | Replaced with `onKeyDown` + `preventDefault()` |
| 7 | **`Date.now() + Math.random()` IDs** — 5 locations across components | Replaced with `makeId()` helper using `crypto.randomUUID()` with fallback |
| 8 | **Static import of InvoicePreview** in InvoiceGenerator pulled PDF stack into main bundle | Removed unused import; InvoicePreview lazy-loaded via `React.lazy` + `Suspense` |

### Medium

| # | Issue | Resolution |
|---|---|---|
| 9 | **localStorage writes on every keystroke** — 4 effects in `App.jsx` | Debounced to 150ms timeout |
| 10 | **Broad exception handling** in API — single `except Exception` hid root causes | Added `RequestException` branch (503) vs generic fallback (502) |
| 11 | **Stale docstring** — referenced old `scraper_requests.py` | Updated to `modules sidjilcom_*` |
| 12 | **Static CORS origins** — hardcoded list in `api.py` | Externalized via `CORS_ORIGINS` env variable |
| 13 | **Unpinned Python deps** — `>=` ranges caused reproducibility risk | Pinned to exact tested versions |

### Bundle/Dependency

| # | Issue | Resolution |
|---|---|---|
| 14 | **npm audit: 7 vulnerabilities** (2 moderate, 3 high, 2 critical) | Upgraded `html2pdf.js`, ran `npm audit fix` → **0 vulnerabilities** |
| 15 | **PDF stack in main bundle** — 971 kB blocking initial load | Added Vite manual chunks (`pdf-export`, `pdf-renderer`, `pdf-core`, `pdf-sanitizer`); all now async |

---

## Bundle Profile (Final)

| Chunk | Size | Load |
|---|---|---|
| `index` (main) | 256 kB | **Initial** |
| `InvoicePreview` | 5.96 kB | Async (on preview) |
| `pdf-renderer` | 201 kB | Async (on preview) |
| `pdf-export` | 770 kB | Async (on preview) |
| `pdf-sanitizer` | 22 kB | Async (on preview) |

PDF stack (971 kB total) is fully deferred until user enters preview/print flow.

---

## Deferred / Optional Items

| # | Item | Risk | Recommendation |
|---|---|---|---|
| D1 | `app/react_components/` — legacy dead code with bugs, not imported | Low | Delete in follow-up |
| D2 | `package-lock.json` at repo root — accidental artifact | Low | Delete in follow-up |
| D3 | `data/clients_extraits.xlsx` committed — binary file in repo | Low | Move to external storage or `.gitignore` |
| D4 | No frontend test suite exists | Medium | Add Vitest + smoke tests for critical flows |
| D5 | No CI/CD pipeline configured | Medium | Add GitHub Actions for build + audit checks |
| D6 | `scrapling` system package conflicts with pinned `lxml` | None | Not used in project; ignore |

---

## Files Changed

### Frontend (app/src/)
- `utils.js` — added `RC_API_BASE`, `makeId()`, `getNextInvoiceNumber()`
- `App.jsx` — debounced persistence, lazy-loaded InvoicePreview
- `hooks/useRCLookup.jsx` — fixed duplicate style key, unified RC contract
- `components/CompanySettings.jsx` — unified RC contract, fixed client ID compare, lazy API base
- `components/RCLookupInvoice.jsx` — unified RC contract, removed runtime font import, lazy API base
- `components/ClientManager.jsx` — replaced `onKeyPress` with `onKeyDown`
- `components/InvoiceGenerator.jsx` — replaced `onKeyPress`, removed unused InvoicePreview import, stable IDs
- `components/Toast.jsx` — stable IDs via `makeId()`
- `components/ImportClients.jsx` — stable IDs via `makeId()`
- `components/FeedFacture.jsx` — quarantined duplicate App, stable IDs

### Config
- `vite.config.js` — added manual chunk strategy for PDF stack
- `.gitignore` — added `.agent/`, `app/audit-*.json`

### Backend (scraper/)
- `api.py` — fixed health endpoint, added `RequestException` handling, env-driven CORS, updated docstring
- `requirements.txt` — pinned exact versions

### Dependencies
- `package.json` — `html2pdf.js` upgraded to `^0.14.0`
- `package-lock.json` — regenerated with audit fixes
