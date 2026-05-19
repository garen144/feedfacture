/**
 * Exemple d'utilisation des nouveaux composants RC Lookup avec Modal
 * 
 * Trois options disponibles :
 * 1. RCLookupComponent - Composant simple avec bouton "Voir tous les détails"
 * 2. RCLookupWithDetails - Composant complet avec modal intégré
 * 3. useRCLookup - Hook pour intégration personnalisée
 */

import React from 'react';
import RCLookupComponent, { RCLookupWithDetails, RCDetailModal } from './hooks/useRCLookup';

// ========================================
// Option 1: Composant Simple (Recommandé)
// ========================================
export function SimpleRCLookupPage() {
  return (
    <div>
      <h1>Recherche RC - Vue Simple</h1>
      <RCLookupComponent />
      {/* 
        ✅ Option "Voir tous les détails" disponible
        👁️ Ouvre un modal avec toutes les informations
      */}
    </div>
  );
}

// ========================================
// Option 2: Composant Complet
// ========================================
export function CompleteRCLookupPage() {
  return (
    <div>
      <h1>Recherche RC - Vue Complète</h1>
      <RCLookupWithDetails />
      {/* 
        ✅ Interface optimisée
        ✅ Bouton "Voir tous les détails" intégré
        ✅ Modal automatique
      */}
    </div>
  );
}

// ========================================
// Option 3: Hook Personnalisé
// ========================================
import { useRCLookup } from './hooks/useRCLookup';

export function CustomRCLookupPage() {
  const [rc, setRc] = React.useState('');
  const [showModal, setShowModal] = React.useState(false);
  const { data, loading, error, lookup } = useRCLookup();

  const handleSearch = async () => {
    await lookup(rc);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Recherche RC - Personnalisée</h1>
      
      <input
        value={rc}
        onChange={(e) => setRc(e.target.value)}
        placeholder="Entrez un RC"
        style={{ padding: '8px', width: '300px' }}
      />
      
      <button onClick={handleSearch} disabled={loading}>
        {loading ? 'Recherche...' : 'Chercher'}
      </button>

      {error && <p style={{ color: 'red' }}>Erreur: {error}</p>}

      {data && (
        <div>
          <h3>{data.raison_sociale}</h3>
          <p>{data.activite}</p>
          
          {/* Bouton pour ouvrir le modal */}
          <button
            onClick={() => setShowModal(true)}
            style={{
              backgroundColor: '#2196F3',
              color: 'white',
              padding: '10px 15px',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            👁️ Voir tous les détails
          </button>

          {/* Modal */}
          {showModal && (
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
              onClick={() => setShowModal(false)}
            >
              <div
                style={{
                  backgroundColor: 'white',
                  padding: '30px',
                  borderRadius: '8px',
                  maxWidth: '600px',
                  maxHeight: '80vh',
                  overflowY: 'auto',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <h2>{data.raison_sociale}</h2>
                <pre style={{ fontSize: '12px', backgroundColor: '#f5f5f5', padding: '15px' }}>
                  {JSON.stringify(data, null, 2)}
                </pre>
                <button onClick={() => setShowModal(false)}>Fermer</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ========================================
// Export pour utilisation
// ========================================
export default SimpleRCLookupPage;

/*
UTILISATION DANS APP.JSX:

import { SimpleRCLookupPage, CompleteRCLookupPage, CustomRCLookupPage } from './components/RCLookupExamples';

// Dans votre routeur:
<Route path="/rc-lookup" element={<SimpleRCLookupPage />} />
<Route path="/rc-lookup-complete" element={<CompleteRCLookupPage />} />
<Route path="/rc-lookup-custom" element={<CustomRCLookupPage />} />

FONCTIONNALITÉS:
✅ Recherche RC
✅ Affichage des infos principales
✅ Bouton "Voir tous les détails" 👁️
✅ Modal avec toutes les infos
✅ Support des catégories PM/PP
✅ Gestion des erreurs
✅ État de chargement

INFORMATIONS AFFICHÉES DANS LE MODAL:
- Numéro RC
- Raison Sociale
- Activité
- Adresse
- NIF
- NIS
- AI
- Source (local_database ou sidjilcom)

PERSONNALISATION:
Le modal est 100% customisable:
- Couleurs
- Mise en page
- Champs affichés
- Actions supplémentaires
*/
