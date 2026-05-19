# Sidjilcom RC Lookup Scraper — Technical Documentation

> **Version**: 4.0 — HTTP-only, no browser required  
> **File**: `scraper_requests.py`  
> **Updated**: 2026-03-15

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Architecture Decision: Why Not Playwright?](#architecture-decision)
4. [System Architecture](#system-architecture)
5. [Methodology: Step-by-Step Flow](#methodology)
6. [Key Technical Challenges & Solutions](#challenges)
7. [Data Extraction: PP vs PM](#data-extraction)
8. [Field Mapping Reference](#field-mapping)
9. [Module Reference](#module-reference)
10. [Environment Configuration](#environment-configuration)
11. [Usage Examples](#usage-examples)
12. [Error Handling](#error-handling)
13. [Performance Benchmark](#performance-benchmark)
14. [Security Considerations](#security)

---

## 1. Overview

The **Sidjilcom RC Lookup Scraper** is a Python-based HTTP scraper that retrieves detailed company and trader information from the Algerian national commercial register portal — [sidjilcom.cnrc.dz](https://sidjilcom.cnrc.dz).

Given a **Registration Certificate (RC) number**, the tool returns structured data including:
- Company name / Trader name
- **NIF** (Numéro d'Identification Fiscale — Tax ID)
- **NIS** (Numéro d'Identification Statistique — Statistical ID)
- Address, Wilaya, Municipality
- Commercial activities (codes + descriptions)
- Registration date, Status (Active/Compliant)
- Entity type: **PP** (Personne Physique) or **PM** (Personne Morale)

---

## 2. Problem Statement

The Sidjilcom portal is built on **Liferay 7**, a Java-based enterprise portal engine. It uses a modern JavaScript framework called **Senna.js** (a Single-Page Application / SPA library) to load content without full page reloads.

This architecture creates three major obstacles for scraping:

| Obstacle | Impact |
|---|---|
| Requests are made as **SPA actions**, not standard GETs | Normal navigation requests return JSON, not HTML |
| Every form submission uses a rotating **`p_auth`** CSRF token | Hard-coded tokens expire immediately |
| Search results render via **Liferay Portlet lifecycle** calls | You must mimic the exact `lifecycle=1` → `lifecycle=0` sequence |

---

## 3. Architecture Decision: Why Not Playwright?

An early version of this scraper used **Playwright** (headless Chromium). It was abandoned for the following reasons:

| Metric | Playwright | HTTP (`requests`) |
|---|---|---|
| **Speed per lookup** | ~90 seconds | ~9–15 seconds |
| **Memory usage** | ~250MB (browser process) | ~15MB |
| **Server compatibility** | Requires display server (Xvfb on Linux) | Works headless natively |
| **Docker support** | Complex, heavy dependencies | Simple, fully portable |
| **Bot detection risk** | High (known Chromium fingerprints) | Lower (mimics API calls) |
| **Maintenance burden** | High (CSS selectors break on UI updates) | Medium (targets JSON/JSP endpoints) |

The HTTP approach is significantly more efficient and resilient.

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          SidjilcomSession                        │
│                                                                   │
│  ┌────────────┐    ┌──────────────────┐    ┌─────────────────┐  │
│  │  _login()  │───▶│    _search()     │───▶│get_details_by_  │  │
│  │            │    │                  │    │     id()        │  │
│  │ Returns:   │    │ Handles PP + PM  │    │                 │  │
│  │ Session +  │    │ multipart POST   │    │ Lifecycle 2→0   │  │
│  │ p_auth     │    │ (lifecycle=1)    │    │ JSP rendering   │  │
│  └────────────┘    └──────────────────┘    └─────────────────┘  │
│                              │                        │          │
│                              ▼                        ▼          │
│                   ┌──────────────────┐    ┌─────────────────┐  │
│                   │_parse_results_   │    │  BeautifulSoup  │  │
│                   │    table()       │    │  Arabic label   │  │
│                   │                  │    │  parser         │  │
│                   │ Returns rows +   │    │                 │  │
│                   │ id_commercant    │    │ Returns NIF,    │  │
│                   └──────────────────┘    │ NIS, adresse,  │  │
│                                           │ activités, etc. │  │
│  ┌───────────────────────────────────────┐└─────────────────┘  │
│  │                lookup()               │                       │
│  │  Orchestrates all steps above.        │                       │
│  │  Returns one flat result dictionary.  │                       │
│  └───────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
  ┌─────────────┐               ┌──────────────┐
  │ normalizer  │               │  .env file   │
  │ parse_rc_   │               │ SID_LOGIN    │
  │ number()    │               │ SID_PASSWORD │
  └─────────────┘               └──────────────┘
```

### Key Classes and Functions

| Symbol | Role |
|---|---|
| `SidjilcomSession` | Main class. Implements context manager (`with` statement). Holds the session and authentication state. |
| `.lookup(rc)` | Public entry point. Accepts any RC string format, normalizes it, and returns a single result dict. |
| `._login()` | POSTs credentials to the Liferay login portlet and extracts the `p_auth` CSRF token. |
| `._search(rc_norm)` | Determines entity type (PP/PM), builds the multipart payload, and POSTs to the search portlet. |
| `._parse_results_table(html)` | Parses the HTML results table. Handles Arabic column headers and extracts `id_commercant` from `onclick` attributes. |
| `.get_details_by_id(id, type)` | Two-step detail retrieval: sets server state (lifecycle=2) then renders the detail JSP (lifecycle=0). |
| `parse_rc_number(rc)` | (in `normalizer.py`) Normalizes any RC format string into its component parts: year, form type (A/B), serial, branch. |

---

## 5. Methodology: Step-by-Step Flow

### Phase 1 — RC Normalization

Before any network request, the raw RC string is parsed by `normalizer.parse_rc_number()`.

**Input examples handled:**
```
"15 B 0808679 - 00/09"
"15B0808679"
"15 A 1543877"
"05 A 4223104 - 01/46"
```

**Output (dict):**
```python
{
    "original": "15 B 0808679",
    "clean": "15B0808679",
    "annee": "15",
    "forme": "B",        # A = PP (physical person), B = PM (legal entity)
    "serial": "0808679"
}
```

The `forme` field is the critical output — **`A` → Personne Physique (PP)**, **`B` → Personne Morale (PM)**.

---

### Phase 2 — Authentication (Login)

The scraper performs a `POST` to the Liferay login portlet URL:

```
POST https://sidjilcom.cnrc.dz/web/sidjilcom/login
     ?p_p_id=com_liferay_login_web_portlet_LoginPortlet
     &p_p_lifecycle=1
     ...
```

**Why this URL specifically?**  
Liferay uses portlet-specific action URLs. The login is a portlet **Action** (`lifecycle=1`), not a standard form POST. The scraper mimics the exact payload the browser sends, including the rotating `p_auth` token it first fetches from the login page (`lifecycle=0` GET).

**Extracted after login:**
- Active `requests.Session` (holds all cookies: `JSESSIONID`, `COOKIE_SUPPORT`, `GUEST_LANGUAGE_ID`, etc.)
- `p_auth` — Liferay's per-session CSRF token, embedded in the page via `Liferay.authToken`.
- Portlet Instance ID — the long dynamic string like `dz_cnrc_sidjilcom_...INSTANCE_yxIgukiX3JGK`.

---

### Phase 3 — Search Request

The search uses a Liferay portlet **Action** call (`lifecycle=1`). This is a `multipart/form-data` POST, not JSON.

**Key payload differences between PP and PM:**

| Parameter | PP (Forme A) | PM (Forme B) |
|---|---|---|
| `javax.portlet.action` | `actionPP` | `actionPM` |
| `nrc_1` | Year (e.g., `15`) | Year (e.g., `15`) |
| `nrc_2` | Serial number | Serial number |
| `nrc_2_type` | Form code (e.g., `1` for A) | Form code (e.g., `2` for B) |
| `d_naiss` | *(empty)* | *(empty)* |
| `mvcPath` | *(not included)* | *(not included)* |

**Critical discovery**: For PM searches, the Liferay portlet requires a prior **render request** to `/recherchePM.jsp` before accepting the action POST. This initializes the correct portlet state and prevents a "Service Unavailable" response.

---

### Phase 4 — Results Parsing

The search response is an HTML document rendered inside the Liferay portlet frame. The scraper parses it with **BeautifulSoup** by:

1. Finding the `<table>` element containing search results.
2. Extracting column headers from `<thead>` (which are in Arabic).
3. Mapping each result row to a named dictionary using a positional fallback when Arabic keyword matching is insufficient.
4. Extracting the `id_commercant` from the `onclick` attribute of table cells — this is the internal database ID needed for details retrieval (e.g., `15B08086790009`).

---

### Phase 5 — Detail Enrichment (Two-Lifecycle Process)

This is the most complex part. The Sidjilcom detail page does NOT load on a simple GET. It requires two sequential Liferay calls:

**Step A — Setter** (`lifecycle=2`):
```
POST /simple-merchant-search?lifecycle=2
     &cmd=get_detailsCommercantById   (for PP)
     &cmd=get_detailSocieteById       (for PM)
     &nat_hist=<id_commercant>
```
This primes the server-side portlet state. It returns `"1\n0"` on success.

**Step B — Render** (`lifecycle=0`):
```
GET /simple-merchant-search?lifecycle=0
    &mvcPath=/detailsPP.jsp   (for PP)
    &mvcPath=/detailPM.jsp    (for PM)
```
This renders the full detail HTML fragment (~100KB) containing all fields.

**Why two steps?**  
Liferay portlets store "render parameters" server-side. The `lifecycle=2` resource call is a server-side setter that stores the `id_commercant` into the portlet session. The subsequent `lifecycle=0` render call then reads it and generates the detail view. Without the setter, the render returns "service temporarily unavailable".

---

### Phase 6 — Detail Field Extraction

The rendered HTML fragment contains data in a row-based layout using `<label>` tags in Arabic:

```html
<div class="row">
  <div class="col-md-6"><label>رقم التعريف الضريبي :</label></div>
  <div class="col-md-6"><label>00150908086790900000</label></div>
</div>
```

The parser iterates over every `<div class="row">`, finds the first `<label>` as the key and the second `<label>` as the value. Exact Arabic label strings are used for maximum precision:

```python
"nif"        → label "رقم التعريف الضريبي"
"nis"        → label "رقم التعريف الاحصائي"
"adresse"    → label "العنوان"
"date_immat" → label "تاريخ القيد"
```

**PM Activities** are extracted separately from the HTML `<table>` inside the `tab_1` div (the "النشاطات الممارسة" tab), capturing both the activity code and the full French description.

---

## 6. Key Technical Challenges & Solutions

| # | Challenge | Solution |
|---|---|---|
| 1 | Rotating `p_auth` CSRF token | Fetch it fresh from the page on every login via regex on `Liferay.authToken` |
| 2 | Dynamic Portlet Instance ID | Extract from the page HTML using `portlet-boundary` class attribute regex |
| 3 | PM searches returning empty | Discovered the required pre-render call to `/recherchePM.jsp` |
| 4 | `lifecycle=2` setter required | Analyzed Liferay source; mimicked the exact resource URL with `cmd` param |
| 5 | Arabic headers in results table | Implemented keyword-based column mapping with positional index fallback |
| 6 | PP vs PM use different JSP paths | `detailsPP.jsp` vs `detailPM.jsp` (singular) — caught via HAR analysis |
| 7 | PM activities in a separate tab table | Added separate `<table>` parser for the `tab_1` div |
| 8 | Cross-field label contamination | Switched from substring matching to exact Arabic label matching |

---

## 7. Data Extraction: PP vs PM

### Personne Physique (PP) — Form Code A

| Field | Arabic Label | Description |
|---|---|---|
| `nom` | `الاسم` | Last name |
| `prenom` | `اللقب` | First name |
| `nif` | `رقم التعريف الضريبي` | Tax Identification Number |
| `nis` | `رقم التعريف الاحصائي` | Statistical ID |
| `adresse` | `العنوان` | Business address |
| `date_immat` | `تاريخ القيد` | Registration date |
| `activites` | Parsed from `tab_1` table | List of activity codes |

### Personne Morale (PM) — Form Code B

| Field | Arabic Label | Description |
|---|---|---|
| `raison_sociale` | `العنوان الإجتماعي` | Legal company name |
| `nif` | `رقم التعريف الضريبي` | Tax Identification Number |
| `nis` | `رقم التعريف الاحصائي` | Statistical ID |
| `adresse` | `العنوان` | Registered address |
| `date_immat` | `تاريخ القيد` | Registration date |
| `activites` | Parsed from `tab_1` table | Multiple activities with codes |
| `wilaya` | From search results table | Region / State |

---

## 8. Field Mapping Reference

The `lookup()` method always returns a flat dictionary with these keys:

```python
{
    "found":          bool,          # True if entity found
    "source":         "sidjilcom",   # Always this value
    "rc_original":    str,           # Input RC as provided
    "rc_normalise":   str,           # Cleaned RC (e.g., "15B0808679")
    "forme":          "PP" | "PM",   # Entity type
    "wilaya":         str | None,    # Region
    "status":         str | None,    # Active/Compliant or parsed from site
    "detail_url":     str | None,    # Currently None (resolved via id)
    "nif":            str | None,    # Tax ID
    "nis":            str | None,    # Statistical ID
    "ai":             str | None,    # Article d'Imposition (for PP, if present)
    "adresse":        str | None,    # Business address
    "nom":            str | None,    # Last name (PP only)
    "prenom":         str | None,    # First name (PP only)
    "raison_sociale": str | None,    # Company name (PM) or full name (PP)
    "activites":      str | None,    # Activities (pipe-separated for multiple)
    "date_immat":     str | None,    # Registration date (DD/MM/YYYY)
    "etablissements_secondaires": list | None, # List of dicts for secondary establishments (PM)
}
```

---

## 9. Module Reference

### `scraper_requests.py` — Main Module

```
SidjilcomSession
├── __init__()         — Loads credentials from environment variables
├── __enter__()        — Calls _login(), returns self
├── __exit__()         — Closes the requests.Session
├── _login()           — Authenticates and extracts p_auth + portlet ID
├── _search(rc_norm)   — Dispatches PP or PM search, returns raw rows
├── get_details_by_id(id, type) — Two-step detail retrieval
└── lookup(rc_raw)     — Full orchestration; returns final data dict
```

### `normalizer.py` — RC Normalization

```
parse_rc_number(rc_str)
└── Returns dict with: original, clean, wilaya, branche, annee, forme, serial
```

### `.env` — Credentials (not committed to git)

```
SID_LOGIN=your_email@example.com
SID_PASSWORD=your_password
```

---

## 10. Environment Configuration

### Prerequisites

```bash
pip install requests beautifulsoup4 python-dotenv
```

### `.env` file (at project root `d:\FEEDFACTURE\.env`)

```ini
SID_LOGIN=your_sidjilcom_email@example.com
SID_PASSWORD=your_sidjilcom_password
```

> ⚠️ The account must have an active Sidjilcom subscription. Free accounts may have limited access to detail pages.

---

## 11. Usage Examples

### As a CLI tool

```bash
# Test a single RC
python scraper_requests.py "15 B 0808679"

# Output:
#   found               : True
#   nif                 : 00150908086790900000
#   raison_sociale      : SARL ALIVOL
#   ...
```

### As a Python module

```python
from scraper_requests import SidjilcomSession

with SidjilcomSession() as session:
    result = session.lookup("15 A 1543877")
    print(result["nif"])          # → 1631720001561500000
    print(result["date_immat"])   # → 07/07/2015
    print(result["wilaya"])       # → HAD SAHARY/DJELFA
```

### Batch lookup example

```python
from scraper_requests import SidjilcomSession

rc_list = [
    "15 B 0808679",
    "19 B 0907132",
    "15 A 1543877",
]

with SidjilcomSession() as session:
    for rc in rc_list:
        result = session.lookup(rc)
        if result and result.get("found"):
            print(f"{rc} → {result['raison_sociale']} | NIF: {result['nif']}")
        else:
            print(f"{rc} → NOT FOUND")
```

---

## 12. Error Handling

| Scenario | Behavior |
|---|---|
| Login failure (wrong credentials) | Raises `RuntimeError` from `_login()` |
| Session expired mid-scrape | `lookup()` automatically detects empty results and retries with a re-login (1 retry) |
| No results found for RC | Returns `{"found": False, ...}` |
| Detail API returns error HTML | `get_details_by_id()` returns `{}`, details remain `None` in result |
| Network timeout | Propagates `requests.Timeout` exception (default 30s per request) |

---

## 13. Performance Benchmark

Tested on a standard broadband connection (Algeria → `sidjilcom.cnrc.dz` servers):

| Step | Duration |
|---|---|
| Login + token extraction | ~5–7s |
| PM/PP Search POST | ~1–2s |
| Detail lifecycle=2 setter | ~0.5s |
| Detail lifecycle=0 render | ~1–2s |
| Parsing (BeautifulSoup) | <0.1s |
| **Total per lookup** | **~9–15s** |

Compared to the old Playwright implementation which averaged **~90 seconds**, this represents a **6× to 10× speedup**.

---

## 14. Security Considerations

- **Credentials** are never hardcoded. They are loaded from environment variables via `python-dotenv`.
- **No data is cached** to disk by default. The `debug_*.html` files are only written during development mode and should be deleted (`del debug_*.html`) after debugging.
- **Rate limiting**: The site does not currently enforce strict rate limiting for authenticated users, but it is recommended to add a `time.sleep(2)` between bulk lookups to avoid triggering WAF rules.
- **Session reuse**: The `SidjilcomSession` context manager reuses a single `requests.Session` (and thus a single browser-like cookie jar) across multiple `lookup()` calls, which is both efficient and safe.

---

*Developed for FEEDFACTURE — CNRC Sidjilcom integration layer.*  
*Documentation generated: 2026-03-15*
