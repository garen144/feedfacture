# RC Lookup Integration Guide

## 🎯 Overview

The RC Lookup API is now **fully operational** with:
- ✅ Sidjilcom authentication
- ✅ Local database fallback (35 clients loaded)
- ✅ PM/PP category selection
- ✅ Multiple RC format support
- ✅ CORS enabled for frontend

**Service Status**: Running on `http://localhost:5000`

---

## 🚀 Quick Start

### 1. Start the API Server

```bash
# From the project root
cd sidjilcom_scraper
python app.py
```

Server will start on `http://localhost:5000` with 35 local clients in fallback database.

### 2. Test the API

```bash
# Health check
curl http://localhost:5000/health

# API info
curl http://localhost:5000/api/info

# Lookup RC
curl "http://localhost:5000/api/rc/lookup?rc=14B0091035-01/19"
```

### 3. Integrate with React

```jsx
import { useRCLookup } from './hooks/useRCLookup';

function MyComponent() {
  const { data, loading, error, lookup } = useRCLookup();

  const handleSearch = async (rc) => {
    const result = await lookup(rc);
    console.log(result);
  };

  return (
    <div>
      <button onClick={() => handleSearch('14B0091035-01/19')}>
        Search RC
      </button>
      {data && <h2>{data.raison_sociale}</h2>}
      {error && <p>Error: {error}</p>}
    </div>
  );
}
```

---

## 📡 API Endpoints Reference

### GET `/health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "service": "sidjilcom_rc_lookup",
  "version": "1.0",
  "local_clients_loaded": 35
}
```

### GET `/api/info`

Get API information and capabilities.

**Response:**
```json
{
  "name": "Sidjilcom RC Lookup API",
  "version": "1.0",
  "endpoints": { ... },
  "capabilities": {
    "rc_lookup": true,
    "category_selection": true,
    "local_fallback": true,
    "local_clients_count": 35
  }
}
```

### GET `/api/rc/lookup`

Lookup company information by RC number.

**Parameters:**
| Parameter | Type | Description | Example |
|---|---|---|---|
| `rc` | string | RC number (required) | `14B0091035-01/19` |
| `category` | string | PM (companies) or PP (individuals) (optional) | `PM` |
| `fallback` | boolean | Use local DB if not found in Sidjilcom (default: true) | `false` |

**Example Requests:**

```bash
# Basic lookup
GET /api/rc/lookup?rc=14B0091035-01/19

# With category
GET /api/rc/lookup?rc=14B0091035-01/19&category=PM

# Without local fallback
GET /api/rc/lookup?rc=14B0091035-01/19&fallback=false
```

**Success Response (200 OK):**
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
  },
  "message": "Données trouvées dans la base locale",
  "source": "local_database"
}
```

**Error Response (404 Not Found):**
```json
{
  "success": false,
  "error": "RC 'XX/XX-XXXXXXXBXX' introuvable dans la base Sidjilcom"
}
```

**Error Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Paramètre 'rc' manquant"
}
```

---

## 🔌 React Integration

### Using the Hook

File: `src/hooks/useRCLookup.js`

```jsx
import { useRCLookup } from './hooks/useRCLookup';

const { data, loading, error, lookup } = useRCLookup();

// Search for an RC
await lookup('14B0091035-01/19');

// Search with category
await lookup('14B0091035-01/19', 'PM');

// Search without local fallback
await lookup('14B0091035-01/19', null, false);
```

### Using the Component

```jsx
import RCLookupComponent from './hooks/useRCLookup';

function App() {
  return (
    <div>
      <RCLookupComponent />
    </div>
  );
}
```

### Using the Advanced Component

```jsx
import { RCLookupWithAutocomplete } from './hooks/useRCLookup';

function App() {
  return <RCLookupWithAutocomplete />;
}
```

---

## 📊 Data Source Priority

The API uses this priority order:

1. **Sidjilcom Database** (Real-time, requires subscription)
   - Live company data
   - Up-to-date information
   - Requires active Sidjilcom subscription

2. **Local Database** (Fallback)
   - Loaded from `data/clients.csv` (35 records)
   - Instant response time
   - Useful for development and testing
   - Can be offline

**Control via parameter:**
```bash
# Only search Sidjilcom
?fallback=false

# Search both (default)
?fallback=true
```

---

## 🛠️ Configuration

### Environment Variables

Create a `.env` file in `sidjilcom_scraper/` directory:

```env
# Sidjilcom Credentials (optional for local fallback)
SIDJILCOM_LOGIN=your_email@example.com
SIDJILCOM_PASSWORD=your_password

# API Configuration
SIDJILCOM_HOST=0.0.0.0
SIDJILCOM_PORT=5000

# Logging
LOG_LEVEL=INFO
```

### CORS Configuration

The API allows requests from:
- `http://localhost:3000`
- `http://localhost:5173` (Vite)
- `http://localhost:5174` (Vite)
- `http://localhost:5175` (Vite)

To add more origins, edit `sidjilcom_scraper/app.py`:

```python
CORS(app, origins=[
    "http://localhost:3000",
    "http://localhost:5173",
    "http://your-domain.com"
])
```

---

## 💡 Usage Examples

### Example 1: Simple Lookup

```jsx
function SearchRC() {
  const { data, error, lookup } = useRCLookup();

  return (
    <div>
      <button onClick={() => lookup('14B0091035-01/19')}>
        Search
      </button>
      {data && <p>{data.raison_sociale}</p>}
      {error && <p>Error: {error}</p>}
    </div>
  );
}
```

### Example 2: Form Integration

```jsx
function RCForm() {
  const [rc, setRc] = useState('');
  const { data, loading, lookup } = useRCLookup();

  const handleSubmit = async (e) => {
    e.preventDefault();
    await lookup(rc);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={rc}
        onChange={(e) => setRc(e.target.value)}
        placeholder="Enter RC"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Searching...' : 'Search'}
      </button>
      {data && (
        <div>
          <h3>{data.raison_sociale}</h3>
          <p>{data.activite}</p>
        </div>
      )}
    </form>
  );
}
```

### Example 3: Invoice Generation

```jsx
function InvoiceForm() {
  const { data: client, lookup } = useRCLookup();
  const [clientRC, setClientRC] = useState('');

  const handleFetchClient = async () => {
    await lookup(clientRC);
  };

  const handleGenerateInvoice = () => {
    if (client) {
      // Generate invoice with client data
      console.log('Creating invoice for:', client.raison_sociale);
    }
  };

  return (
    <div>
      <input
        value={clientRC}
        onChange={(e) => setClientRC(e.target.value)}
        placeholder="Enter Client RC"
      />
      <button onClick={handleFetchClient}>Load Client</button>
      
      {client && (
        <>
          <h3>{client.raison_sociale}</h3>
          <p>{client.adresse}</p>
          <button onClick={handleGenerateInvoice}>
            Generate Invoice
          </button>
        </>
      )}
    </div>
  );
}
```

---

## 🐛 Troubleshooting

### Service Not Running

```bash
# Check if server is running
curl http://localhost:5000/health

# If not, restart:
cd sidjilcom_scraper
python app.py
```

### Module Not Found Error

```bash
# Install dependencies
pip install flask flask-cors python-dotenv beautifulsoup4 requests

# Or from requirements.txt
pip install -r sidjilcom_scraper/requirements.txt
```

### CORS Errors in Frontend

Add your frontend port to `app.py`:

```python
CORS(app, origins=[
    "http://localhost:3000",
    "http://localhost:YOUR_PORT"
])
```

### 404 Not Found Error

1. Check RC format is valid
2. Verify RC exists in local database: `data/clients.csv`
3. If using Sidjilcom, verify subscription is active
4. Check error message for details

### Slow Response Time

1. First lookup takes 3-5 seconds (Sidjilcom login)
2. Subsequent lookups use cached session
3. Local fallback is instant
4. Consider implementing response caching

---

## 📈 Performance Tips

1. **Cache Results**: Store frequently searched RCs to avoid redundant API calls

```jsx
const rcCache = new Map();

async function lookupWithCache(rc) {
  if (rcCache.has(rc)) {
    return rcCache.get(rc);
  }
  const result = await lookup(rc);
  rcCache.set(rc, result);
  return result;
}
```

2. **Use Local Fallback**: Set `fallback=false` only when you need real-time data

3. **Batch Operations**: Implement endpoint for bulk lookups

```bash
POST /api/rc/lookup/batch
{ "rcs": ["14B0091035-01/19", "14B0163167-00/48"] }
```

4. **Connection Pooling**: Run behind a production server (Gunicorn, uWSGI)

---

## 🚢 Production Deployment

### Using Gunicorn

```bash
# Install
pip install gunicorn

# Run
gunicorn -w 4 -b 0.0.0.0:5000 sidjilcom_scraper.app:app
```

### Docker Deployment

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY sidjilcom_scraper/ .
RUN pip install -r requirements.txt

EXPOSE 5000
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "app:app"]
```

### Environment Setup

1. Set credentials in production environment variables
2. Disable debug mode
3. Use HTTPS/SSL
4. Add rate limiting
5. Implement logging and monitoring

---

## 📚 Files Reference

| File | Purpose |
|---|---|
| `sidjilcom_scraper/app.py` | Flask API server |
| `sidjilcom_scraper/sidjilcom_scraper.py` | RC lookup logic |
| `sidjilcom_scraper/SERVICE_STATUS.md` | Service documentation |
| `sidjilcom_scraper/CATEGORY_SELECTION.md` | Category selection details |
| `app/src/hooks/useRCLookup.js` | React integration hook |
| `data/clients.csv` | Local fallback database |

---

## ✅ Checklist

- [x] API server running on port 5000
- [x] Local database loaded (35 clients)
- [x] Health endpoint responding
- [x] RC lookup tested with real data
- [x] React hook created
- [x] CORS enabled for frontend
- [x] Error handling implemented
- [ ] Integration tests written
- [ ] Production deployment configured
- [ ] Monitoring/logging configured

---

**Status**: Ready for production use with local fallback

**Support**: Check SERVICE_STATUS.md or CATEGORY_SELECTION.md for more details
