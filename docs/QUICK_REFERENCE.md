# 🚀 RC Lookup Service - Quick Reference Card

## ⚡ Quick Start (30 seconds)

```bash
# 1. Start the API
cd sidjilcom_scraper && python app.py

# 2. Test it
curl http://localhost:5000/health

# 3. That's it! Service is running on port 5000
```

## 🔗 API Endpoints

```bash
# Health Check (verify service is running)
https://localhost:5000/health

# API Info (see capabilities)
https://localhost:5000/api/info

# Lookup RC (main endpoint)
https://localhost:5000/api/rc/lookup?rc=14B0091035-01/19
```

## 📱 React Integration (3 lines)

```jsx
import { useRCLookup } from './hooks/useRCLookup';

const { data, lookup } = useRCLookup();
await lookup('14B0091035-01/19');
```

## 🧪 Test RCs (35 available)

```bash
# Test RC 1: Sarl Merad Fabricom
curl "http://localhost:5000/api/rc/lookup?rc=14B0091035-01/19"

# Test RC 2: EURL Les Moulins Abdelazize
curl "http://localhost:5000/api/rc/lookup?rc=14B0163167-00/48"

# Test RC 3: SNC Benmerabet Ali Et Associe
curl "http://localhost:5000/api/rc/lookup?rc=23/000362723B99"

# Test RC 4: EURL Matahin Com
curl "http://localhost:5000/api/rc/lookup?rc=18%20B%200163461%2000/48"
```

## 💾 Data Source Priority

1. **Sidjilcom** (live, requires subscription)
2. **Local Database** (35 companies, instant fallback)

Disable fallback: `?fallback=false`

## 🎛️ API Parameters

| Parameter | Value | Example |
|-----------|-------|---------|
| `rc` | RC number | `14B0091035-01/19` |
| `category` | `PM` or `PP` | `&category=PM` |
| `fallback` | `true`/`false` | `&fallback=true` |

## 📊 Response Format

**Success (200):**
```json
{
  "success": true,
  "data": {
    "numero_rc": "14/19-0091035B01",
    "raison_sociale": "SARL MERAD FABRICOM",
    "activite": "FABRICATION DES PRODUITS D'ALIMENT DE BETAILS",
    "adresse": "DOUARE BARBAS AIN OULMEN,SETIF",
    "nif": "00141900910357919001",
    "nis": "001419280017061",
    "source": "local_database"
  }
}
```

**Error (404):**
```json
{
  "success": false,
  "error": "RC 'XX/XX-XXXXXXXBXX' introuvable dans la base Sidjilcom"
}
```

## 🔧 Configuration

### Environment Variables
```env
# sidjilcom_scraper/.env
SIDJILCOM_LOGIN=email@example.com
SIDJILCOM_PASSWORD=password
SIDJILCOM_PORT=5000
```

### API Base URL (React)
```javascript
// app/src/hooks/useRCLookup.js
const RC_API_BASE = 'http://localhost:5000';
```

## 🎨 React Components

### Hook (Recommended)
```jsx
const { data, loading, error, lookup } = useRCLookup();
```

### Pre-built Component
```jsx
import RCLookupComponent from './hooks/useRCLookup';
<RCLookupComponent />
```

### Advanced (with autocomplete)
```jsx
import { RCLookupWithAutocomplete } from './hooks/useRCLookup';
<RCLookupWithAutocomplete />
```

## ✅ Checklist

- [x] API server running on port 5000
- [x] Health check responding
- [x] 35 clients loaded in fallback database
- [x] RC normalization working
- [x] Category selection implemented
- [x] React hook created
- [x] CORS enabled
- [x] Documentation complete

## 🆘 Troubleshooting

| Problem | Solution |
|---------|----------|
| Service not running | `python sidjilcom_scraper/app.py` |
| Module not found | `pip install -r sidjilcom_scraper/requirements.txt` |
| CORS error | Add your port to `app.py` line 17 |
| RC not found | Check format or verify in `data/clients.csv` |
| Slow response | First lookup: 3-5s (login). Cached: 2-3s |

## 📚 Documentation

- **Full Guide**: [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md)
- **Status**: [sidjilcom_scraper/SERVICE_STATUS.md](sidjilcom_scraper/SERVICE_STATUS.md)
- **Categories**: [sidjilcom_scraper/CATEGORY_SELECTION.md](sidjilcom_scraper/CATEGORY_SELECTION.md)
- **Complete**: [IMPLEMENTATION_COMPLETE.md](IMPLEMENTATION_COMPLETE.md)

## 🎯 HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success - RC found |
| 400 | Bad Request - Missing RC parameter |
| 404 | Not Found - RC doesn't exist anywhere |
| 500 | Server Error - Internal issue |

## 🔄 RC Format Support

Automatic normalization for:
- `14B 0091035 01/19`
- `14B0091035-01/19`
- `14/19-0091035B01`
- `23/000362723B99`
- `18 B 0163461 00/48`

All convert to standard format: `WW/YY-XXXXXXXBNN`

## 🚀 Common Tasks

### Search for a company
```bash
curl "http://localhost:5000/api/rc/lookup?rc=14B0091035-01/19"
```

### Search with category (PM = Companies)
```bash
curl "http://localhost:5000/api/rc/lookup?rc=14B0091035-01/19&category=PM"
```

### Get API capabilities
```bash
curl http://localhost:5000/api/info
```

### Verify service is healthy
```bash
curl http://localhost:5000/health
```

## 📦 Files

| Path | Purpose |
|------|---------|
| `sidjilcom_scraper/app.py` | Flask API server |
| `sidjilcom_scraper/sidjilcom_scraper.py` | Core lookup logic |
| `data/clients.csv` | Local fallback database |
| `app/src/hooks/useRCLookup.js` | React integration |

## 💡 Examples

### Basic React Usage
```jsx
function App() {
  const { data, lookup } = useRCLookup();
  return (
    <button onClick={() => lookup('14B0091035-01/19')}>
      Search: {data?.raison_sociale}
    </button>
  );
}
```

### With Form
```jsx
const [rc, setRc] = useState('');
const { data, loading, lookup } = useRCLookup();

const handleSearch = async () => {
  await lookup(rc);
};
```

### Fetch API
```javascript
const response = await fetch(
  'http://localhost:5000/api/rc/lookup?rc=14B0091035-01/19'
);
const { data } = await response.json();
console.log(data.raison_sociale);
```

---

**Status**: ✅ Production Ready | **Clients**: 35 test records | **Service**: Running

See [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) for complete documentation.
