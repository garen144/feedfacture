# FEEDFACTURE - Project Memory

## 1. Project Overview

**Name:** FeedFacture  
**Purpose:** Algerian invoicing system with automatic company registry (RC) lookup  
**Target Users:** LAZREG FEED - Algerian business

## 2. Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                       │
│              (app/src - Vite + React 19)               │
│  - Dashboard, Clients, Products, Invoice Generator      │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTP :5000
                          ▼
┌─────────────────────────────────────────────────────────┐
│               FastAPI Backend (Python)                  │
│              (scraper/api.py v3.0)                      │
│  - /api/rc/lookup endpoint                              │
│  - Uses requests (HTTP only, no Playwright browser)     │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
         ┌────────────────────────────────┐
         │   sidjilcom.cnrc.dz            │
         │   (Algerian Company Registry)  │
         └────────────────────────────────┘
```

## 3. Key Files

| File | Purpose |
|------|---------|
| `app/src/App.jsx` | Main React app with routing |
| `app/src/components/InvoiceGenerator.jsx` | Invoice creation UI |
| `app/src/hooks/useRCLookup.jsx` | RC lookup hook (calls localhost:5000) |
| `scraper/api.py` | FastAPI server v3.0 (uses requests engine) |
| `scraper/scraper_requests.py` | **MAIN** requests-only scraper (replaces Playwright) |
| `scraper/normalizer.py` | RC number parsing |

## 4. Technical Details — Sidjilcom Portal

### Platform
- Liferay Portal 7.4
- URL: `https://sidjilcom.cnrc.dz/group/sidjilcom/repertoire-des-commercants`
- Portlet ID: `dz_cnrc_sidjilcom_recherchedetaillee_portlet_RechercheDetailleePortlet_INSTANCE_yxIgukiX3JGK`

### Login Flow (WORKING ✅)
1. GET `/web/sidjilcom/login` → extract `p_auth` token from page.
2. POST to `?p_p_lifecycle=1` with credentials + `p_auth`.
- Login takes ~6-8 seconds.

### RC Number Format & Search
- Form inputs: `nrc1` (Year), `nrc2` (Form), `nrc3` (Serial), `nrc4` (Branch), `nrc5` (Wilaya).
- **CRITICAL Discovery (2026-03-05 - 2026-03-07):** 
    - The `nrc2` select field on the website maps letters (A, D, P...) but the **POST value** must be the **Arabic text** (`أ`, `د`, `و1`).
    - The field for "Active/Radiated" is `commercant` (1=Active, 0=Radiated), NOT `etat_commercant`.
    - Liferay uses a `formDate` hidden field (timestamp) and a `p_auth` token in the URL action.
    - **CSRF Bypass Solved**: The "Your request failed to complete" error was caused by missing the **submit button name and value** in the POST payload. Liferay portlets often require the specific submit button's name/value pair to route the action correctly.

### 🟢 Search Bypass Solved (2026-03-10)
- **Problem:** Scraper was receiving empty responses even with successful status codes.
- **Root Causes:**
    1. **URL Precision:** Liferay Action phase URLs must NOT contain `p_auth` or `mvcPath` in the query string (unlike the POST body).
    2. **Parsing Bug:** `_parse_results_table` was skipping the first `<tr>` in `<tbody>`, which often contained the only result.
    3. **Localization:** The site occasionally returns headers in Arabic (e.g., `الاسم` for Name).
- **Solution:**
    - Simplified `action_url` in `scraper_requests.py`.
    - Synchronized `HEADERS` with modern browser signatures.
    - Updated `_find` with Arabic keywords for robust extraction.
    - Result: Search working perfectly for both PP and PM formats.

## 5. API Response Schema (v3.0)

The `/api/rc/lookup` endpoint returns a **flat object**:

```json
{
  "rc_original": "05 A 4223104 - 01/46",
  "rc_normalise": "05A4223104-01/46",
  "forme": "PP",
  "raison_sociale": "BOURADA MILOUD",
  "found": true,
  "...": "..."
}
```

## 6. Implementation History

| Version | Engine | Speed | Status |
|---------|--------|-------|--------|
| v1 | Playwright | ~90s | Deprecated |
| v3.0 | requests (HTTP) | ~2-5s | **Development - Core logic working, but search returns empty** |

---

1. **Maintenance:** Monitor Liferay portal changes.
2. **Expansion:** Implement Personne Morale (PM) detailed field extraction if requested.

---

## 8. Environment Variables (.env)

```
SID_LOGIN=sarllazregfeed@gmail.com
SID_PASSWORD=...
```
