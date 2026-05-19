import React, { useState } from 'react';
import { makeId } from "../utils";
import '../styles/ImportClients.css';

export default function ImportClients({ onImportSuccess, totalCurrentClients }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [clientsPreview, setClientsPreview] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [edits, setEdits] = useState({});

  const loadPreviewData = async () => {
    setPreviewLoading(true);
    try {
      const res = await fetch('/clients_database.json');
      if (!res.ok) throw new Error('Impossible de charger les données');
      const data = await res.json();
      setClientsPreview(data);
    } catch (err) {
      setMessage(`✗ Erreur preview: ${err.message}`);
    } finally {
      setPreviewLoading(false);
    }
  };

  const importExtractedClients = async () => {
    setLoading(true);
    setMessage('');
    try {
      const extractedData = clientsPreview.length ? clientsPreview : (await (await fetch('/clients_database.json')).json());

      // Appliquer les modifications locales (edits) si présentes
      const normalized = extractedData.map((client, index) => {
        const editedName = edits[index];
        return {
          id: makeId("client"),
          feuille: client.feuille || client.source_feuille || '',
          nom: editedName != null ? editedName : (client.nom || ''),
          adresse: client.adresse || '',
          activite: client.activite || '',
          nif: client.nif || '',
          nis: client.nis || '',
          rc: client.rc || '',
          ai: client.ai || '',
          email: ''
        };
      });

      setMessage(`✓ ${normalized.length} clients importés avec succès !`);
      setShowConfirm(false);

      if (onImportSuccess) onImportSuccess(normalized);
    } catch (error) {
      setMessage(`✗ Erreur: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = () => {
    if (showConfirm) {
      importExtractedClients();
    } else {
      setShowConfirm(true);
      // charger un aperçu pour validation manuelle
      loadPreviewData();
    }
  };

  return (
    <div className="import-clients-card">
      <div className="import-header">
        <h3>📥 Importer les 36 clients du Excel</h3>
        <p>Tous les clients extraits du fichier facture LAZREG FEED</p>
      </div>

      {totalCurrentClients > 0 && !showConfirm && (
        <div className="warning-box">
          ⚠️ Vous avez actuellement <strong>{totalCurrentClients} client(s)</strong>. 
          Appuyez sur "Importer" pour les <strong>remplacer</strong> par les 36 clients du Excel.
        </div>
      )}

      {showConfirm && (
        <div className="confirmation-box">
          <p>⚠️ Êtes-vous sûr ? Cette action remplacera les {totalCurrentClients} client(s) existant(s).</p>

          <div className="review-preview">
            <h4>🔎 Aperçu — éléments à vérifier</h4>
            {previewLoading && <div>Chargement des données...</div>}
            {!previewLoading && clientsPreview.length === 0 && <div>Aucune donnée disponible.</div>}

            {!previewLoading && clientsPreview.length > 0 && (
              <div className="preview-table">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Feuille</th>
                      <th>Nom (modifiable)</th>
                      <th>RC / NIF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientsPreview.map((c, i) => {
                      const needsReview = !c.rc || c.rc === 'N' || !c.nif;
                      if (!needsReview) return null;
                      return (
                        <tr key={i} className={needsReview ? 'needs-review' : ''}>
                          <td>{i + 1}</td>
                          <td>{c.feuille || c.source_feuille || '—'}</td>
                          <td>
                            <input
                              value={edits[i] != null ? edits[i] : c.nom}
                              onChange={(e) => setEdits(prev => ({...prev, [i]: e.target.value}))}
                            />
                          </td>
                          <td>{c.rc || '—'} / {c.nif || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {clientsPreview.length > 12 && <div className="small-note">Affichage limité — modifiez dans le JSON pour les autres entrées.</div>}
              </div>
            )}
          </div>

          <div className="button-group">
            <button 
              onClick={() => setShowConfirm(false)}
              className="btn btn-secondary"
            >
              Annuler
            </button>
            <button 
              onClick={importExtractedClients}
              disabled={loading}
              className="btn btn-danger"
            >
              {loading ? 'Import en cours...' : 'Confirmer l\'import'}
            </button>
          </div>
        </div>
      )}

      {!showConfirm && (
        <button 
          onClick={handleConfirmImport}
          disabled={loading}
          className="btn btn-primary btn-large"
        >
          {loading ? '⏳ Import en cours...' : '📊 Importer 36 clients'}
        </button>
      )}

      {message && (
        <div className={`import-message ${message.includes('✓') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="import-details">
        <h4>📋 Données importées :</h4>
        <ul>
          <li>✓ Nom du client</li>
          <li>✓ RC (Registre Commerce)</li>
          <li>✓ NIF (Numéro Identité Fiscale)</li>
          <li>✓ NIS (Numéro Identification Statistique)</li>
          <li>✓ Activité (extrait sous le nom si présent)</li>
          <li>⚠️ Adresse (à compléter)</li>
        </ul>
      </div>
    </div>
  );
}