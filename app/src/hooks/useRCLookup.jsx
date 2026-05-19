/**
 * RC Lookup Hook for React Applications
 * 
 * This hook integrates with the Sidjilcom RC Lookup API
 * and provides a simple interface for looking up company information.
 * 
 * Usage:
 *   const { data, loading, error, lookup } = useRCLookup();
 *   await lookup('14B0091035-01/19');
 */

import { useState, useCallback, useEffect } from 'react';

const RC_API_BASE =
  import.meta.env.VITE_RC_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:5000`;

export const useRCLookup = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const lookup = useCallback(async (rc) => {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const params = new URLSearchParams({ rc: rc.trim() });

      const response = await fetch(`${RC_API_BASE}/api/rc/lookup?${params}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        const errorMsg = errBody.detail || `Erreur HTTP ${response.status}`;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const result = await response.json();

      // API v3 returns a flat object (found: true/false)
      if (result.found) {
        // Normalise field names for consumer components
        const normalised = {
          ...result,
          // alias rc_normalise → numero_rc (used by legacy UI)
          numero_rc: result.rc_normalise || result.rc_original,
          // alias raison_sociale fallback
          raison_sociale: result.raison_sociale ||
            [result.nom, result.prenom].filter(Boolean).join(' ') ||
            result.rc_original,
        };
        setData(normalised);
        return { success: true, data: normalised, source: result.source };
      } else {
        const errorMsg = result.error || 'RC introuvable dans Sidjilcom';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMsg = `Erreur API : ${err.message}`;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, lookup };
};

/**
 * React Component for RC Lookup
 * 
 * Provides a form to search for RC information
 */
export function RCLookupComponent({ autoOpenDetails = false }) {
  const [rc, setRc] = useState('');
  const [category, setCategory] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const { data, loading, error, lookup } = useRCLookup();

  const [autoOpen, setAutoOpen] = useState(autoOpenDetails);

  // Auto-open modal when data arrives if option enabled
  useEffect(() => {
    if (autoOpen && data) {
      setShowDetails(true);
    }
  }, [autoOpen, data]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (rc.trim()) {
      await lookup(rc, category || null);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>🔍 RC Lookup</h2>

      <form onSubmit={handleSearch}>
        <div style={{ marginBottom: '15px' }}>
          <label>
            RC Number:
            <input
              type="text"
              value={rc}
              onChange={(e) => setRc(e.target.value)}
              placeholder="e.g., 14B 0091035 01/19"
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                fontSize: '14px',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            Category (Optional):
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                fontSize: '14px',
              }}
            >
              <option value="">Auto-detect</option>
              <option value="PM">PM (Companies)</option>
              <option value="PP">PP (Individuals)</option>
            </select>
          </label>
        </div>

        <div style={{ marginBottom: '10px' }}>
          <label style={{ fontSize: '13px' }}>
            <input type="checkbox" checked={autoOpen} onChange={(e) => setAutoOpen(e.target.checked)} />{' '}
            Ouvrir automatiquement la fenêtre de détails après la recherche
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !rc.trim()}
          style={{
            padding: '10px 20px',
            fontSize: '14px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {loading && <div style={{ color: '#2196F3', marginTop: '20px' }}>⏳ Searching...</div>}

      {error && (
        <div
          style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '4px',
          }}
        >
          ❌ Error: {error}
        </div>
      )}

      {data && (
        <div
          style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#e8f5e9',
            borderRadius: '4px',
            border: '1px solid #4CAF50',
          }}
        >
          <h3 style={{ marginTop: 0, color: '#2e7d32' }}>✅ {data.raison_sociale}</h3>

          <div style={{ fontSize: '14px', lineHeight: '1.8' }}>
            <p>
              <strong>RC:</strong> {data.numero_rc}
            </p>
            <p>
              <strong>Activity:</strong> {data.activite}
            </p>
            <p>
              <strong>Address:</strong> {data.adresse}
            </p>

            {data.nif && (
              <p>
                <strong>NIF:</strong> {data.nif}
              </p>
            )}

            {data.nis && (
              <p>
                <strong>NIS:</strong> {data.nis}
              </p>
            )}

            {data.source && (
              <p style={{ fontSize: '12px', color: '#666' }}>
                📊 Source: {data.source}
              </p>
            )}
          </div>

          <button
            onClick={() => setShowDetails(true)}
            style={{
              marginTop: '15px',
              padding: '8px 15px',
              fontSize: '13px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            👁️ Voir tous les détails
          </button>
        </div>
      )}

      {/* Modal des détails complets */}
      <RCDetailModal data={data} isOpen={showDetails} onClose={() => setShowDetails(false)} />
    </div>
  );
}

/**
 * Advanced RC Lookup Component with Autocomplete
 */
export function RCLookupWithAutocomplete() {
  const [rc, setRc] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { data, loading, error, lookup } = useRCLookup();

  // You would typically fetch suggestions from the API
  const handleInputChange = (value) => {
    setRc(value);
    if (value.length >= 3) {
      setShowSuggestions(true);
      // TODO: Implement autocomplete via API endpoint
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelect = async (selectedRc) => {
    setRc(selectedRc);
    setShowSuggestions(false);
    await lookup(selectedRc);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>🔍 RC Lookup (Advanced)</h2>

      <div style={{ position: 'relative', marginBottom: '20px' }}>
        <input
          type="text"
          value={rc}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          placeholder="Enter RC number..."
          style={{
            width: '100%',
            padding: '10px',
            fontSize: '14px',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
        />

        {showSuggestions && suggestions.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              backgroundColor: 'white',
              border: '1px solid #ddd',
              borderRadius: '4px',
              maxHeight: '200px',
              overflowY: 'auto',
              zIndex: 10,
            }}
          >
            {suggestions.map((suggestion, idx) => (
              <div
                key={idx}
                onClick={() => handleSelect(suggestion)}
                style={{
                  padding: '10px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f0f0f0',
                  ':hover': { backgroundColor: '#f5f5f5' },
                }}
              >
                {suggestion}
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => lookup(rc)}
        disabled={loading || !rc.trim()}
        style={{
          padding: '10px 20px',
          fontSize: '14px',
          backgroundColor: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? '⏳ Searching...' : '🔍 Search'}
      </button>

      {error && (
        <div style={{ marginTop: '20px', color: '#c62828' }}>
          ❌ {error}
        </div>
      )}

      {data && (
        <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f5f5f5' }}>
          <h3>{data.raison_sociale}</h3>
          <p>{data.activite}</p>
          <p>📍 {data.adresse}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Modal pour afficher les détails complets du RC
 */
export function RCDetailModal({ data, isOpen, onClose }) {
  if (!isOpen || !data) return null;

  const fields = [
    { label: 'Numéro RC', key: 'numero_rc' },
    { label: 'RC Original', key: 'rc_original' },
    { label: 'Raison Sociale', key: 'raison_sociale' },
    { label: 'Nom', key: 'nom' },
    { label: 'Prénom', key: 'prenom' },
    { label: 'Type', key: 'forme' },
    { label: 'Wilaya', key: 'wilaya' },
    { label: 'Statut', key: 'status' },
    { label: 'NIF', key: 'nif' },
    { label: 'NIS', key: 'nis' },
    { label: 'AI', key: 'ai' },
    { label: 'Adresse', key: 'adresse' },
    { label: 'Source', key: 'source' },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '30px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, color: '#2e7d32' }}>📋 Détails Complets</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#999',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ borderTop: '2px solid #e0e0e0', paddingTop: '20px' }}>
          {fields.map((field) => {
            const value = data[field.key];
            if (!value) return null;

            return (
              <div
                key={field.key}
                style={{
                  marginBottom: '16px',
                  paddingBottom: '12px',
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontWeight: 'bold',
                    color: '#666',
                    marginBottom: '4px',
                    fontSize: '13px',
                    textTransform: 'uppercase',
                  }}
                >
                  {field.label}
                </label>
                <div
                  style={{
                    fontSize: '14px',
                    color: '#222',
                    padding: '8px',
                    backgroundColor: '#f9f9f9',
                    borderRadius: '4px',
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {value}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: '20px', textAlign: 'right' }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
              fontSize: '14px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

// Add a small debug view to inspect raw data when needed
export function RCDetailModalWithRaw({ data, isOpen, onClose }) {
  const [showRaw, setShowRaw] = useState(false);
  if (!isOpen || !data) return null;
  return (
    <>
      <RCDetailModal data={data} isOpen={isOpen} onClose={onClose} />
      {isOpen && (
        <div style={{ position: 'fixed', right: 18, bottom: 18, zIndex: 1100 }}>
          <button
            onClick={() => setShowRaw(s => !s)}
            style={{ padding: '8px 12px', fontSize: 12, borderRadius: 6, border: '1px solid #ddd', background: '#fff', cursor: 'pointer' }}
          >
            {showRaw ? 'Cacher données brutes' : 'Voir données brutes'}
          </button>
          {showRaw && (
            <div style={{ marginTop: 8, maxWidth: 800, maxHeight: '40vh', overflow: 'auto', background: '#f7f7f7', padding: 12, borderRadius: 6, boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: 0 }}>{JSON.stringify(data, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Composant Complet avec Bouton "Voir Plus"
 */
export function RCLookupWithDetails({ autoOpenDetails = false }) {
  const [rc, setRc] = useState('');
  const [category, setCategory] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const { data, loading, error, lookup } = useRCLookup();

  useEffect(() => {
    if (autoOpenDetails && data) {
      setShowDetails(true);
    }
  }, [autoOpenDetails, data]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (rc.trim()) {
      await lookup(rc, category || null);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '700px', margin: '0 auto' }}>
      <h2>🔍 Recherche RC - Vue Complète</h2>

      <form onSubmit={handleSearch}>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Numéro RC:
            <input
              type="text"
              value={rc}
              onChange={(e) => setRc(e.target.value)}
              placeholder="Ex: 14B 0091035 01/19"
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            Catégorie:
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                fontSize: '14px',
                border: '1px solid #ddd',
                borderRadius: '4px',
              }}
            >
              <option value="">Auto-détection</option>
              <option value="PM">PM (Personnes Morales)</option>
              <option value="PP">PP (Personnes Physiques)</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !rc.trim()}
          style={{
            padding: '10px 20px',
            fontSize: '14px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
            width: '100%',
          }}
        >
          {loading ? '⏳ Recherche...' : '🔍 Rechercher'}
        </button>
      </form>

      {error && (
        <div
          style={{
            marginTop: '20px',
            padding: '15px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '4px',
            border: '1px solid #ef5350',
          }}
        >
          ❌ Erreur: {error}
        </div>
      )}

      {data && (
        <div
          style={{
            marginTop: '20px',
            padding: '20px',
            backgroundColor: '#e8f5e9',
            borderRadius: '4px',
            border: '2px solid #4CAF50',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h3 style={{ marginTop: 0, color: '#2e7d32', marginBottom: '8px' }}>
                ✅ {data.raison_sociale}
              </h3>
              <p style={{ fontSize: '13px', color: '#666', margin: '8px 0' }}>
                <strong>RC:</strong> {data.numero_rc}
              </p>
              <p style={{ fontSize: '13px', color: '#666', margin: '8px 0' }}>
                <strong>Activité:</strong> {data.activite}
              </p>
              <p style={{ fontSize: '13px', color: '#666', margin: '8px 0' }}>
                <strong>📍 Adresse:</strong> {data.adresse}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowDetails(true)}
            style={{
              marginTop: '15px',
              padding: '8px 15px',
              fontSize: '13px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            👁️ Voir tous les détails
          </button>
        </div>
      )}

      {/* Modal des détails */}
      <RCDetailModal data={data} isOpen={showDetails} onClose={() => setShowDetails(false)} />
    </div>
  );
}

export default RCLookupComponent;
