import { useState } from "react";
import Icon from "./Icon";
import RCLookupInvoice from "./RCLookupInvoice";
import { RCDetailModal } from "../hooks/useRCLookup";
import { RC_API_BASE } from "../utils";

// Composant pour mettre à jour les RC des clients
function RCUpdater({ clients, onUpdateClient, toast }) {
    const [selectedClient, setSelectedClient] = useState(null);
    const [rcInput, setRcInput] = useState("");
    const [updating, setUpdating] = useState(false);
    const [rcDetailData, setRcDetailData] = useState(null);
    const [showRcDetails, setShowRcDetails] = useState(false);

    const clientsWithoutRC = clients.filter(c => !c.rc || c.rc === 'N');

    const lookupAndUpdateRC = async () => {
        if (!selectedClient || !rcInput.trim()) {
            toast.error("Veuillez sélectionner un client et saisir un RC.");
            return;
        }

        setUpdating(true);
        try {
            const response = await fetch(`${RC_API_BASE}/api/rc/lookup?rc=${encodeURIComponent(rcInput.trim())}`);
            const data = await response.json();

            if (data.found) {
                // Mettre à jour le client avec les données RC
                const updatedClient = {
                    ...selectedClient,
                    nom: data.raison_sociale || [data.nom, data.prenom].filter(Boolean).join(" ") || selectedClient.nom,
                    nif: data.nif || selectedClient.nif,
                    nis: data.nis || selectedClient.nis,
                    rc: data.rc_normalise || rcInput,
                    activite: data.activite || selectedClient.activite,
                    adresse: data.adresse || selectedClient.adresse,
                };

                onUpdateClient(updatedClient, true); // true = editing
                setSelectedClient(null);
                setRcInput("");
                setRcDetailData(data);
                setShowRcDetails(true);
                toast.success(`RC mis à jour pour ${updatedClient.nom}`);
            } else {
                toast.error(data.error || "RC introuvable");
            }
        } catch (error) {
            console.error("Erreur lors de la mise à jour RC:", error);
            toast.error("Erreur de connexion au service RC");
        } finally {
            setUpdating(false);
        }
    };

    if (clientsWithoutRC.length === 0) {
        return (
            <div style={{ padding: 12, background: "#e8f5e8", border: "1px solid #4caf50", borderRadius: 4 }}>
                <div style={{ color: "#2e7d32", fontWeight: "bold" }}>
                    ✓ Tous les clients ont des RC valides !
                </div>
            </div>
        );
    }

    return (
        <div style={{ background: "#f9f9f9", border: "1px solid var(--border)", borderRadius: 8, padding: 16 }}>
            <div style={{ marginBottom: 12 }}>
                <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>
                    Sélectionner un client à corriger :
                </label>
                <select
                    value={selectedClient?.id || ""}
                        onChange={e => {
                            const client = clients.find(c => String(c.id) === e.target.value);
                            setSelectedClient(client || null);
                            setRcInput("");
                        }}
                    style={{ width: "100%", padding: 8, border: "1px solid var(--border)", borderRadius: 4 }}
                >
                    <option value="">-- Choisir un client --</option>
                    {clientsWithoutRC.map(client => (
                        <option key={client.id} value={client.id}>
                            {client.nom} (RC: {client.rc || 'N/A'})
                        </option>
                    ))}
                </select>
            </div>

            {selectedClient && (
                <div style={{ marginBottom: 12 }}>
                    <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>
                        RC pour {selectedClient.nom} :
                    </label>
                    <div style={{ display: "flex", gap: 8 }}>
                        <input
                            value={rcInput}
                            onChange={e => setRcInput(e.target.value)}
                            placeholder="Ex: 16/00-123456B12"
                            style={{ flex: 1, padding: 8, border: "1px solid var(--border)", borderRadius: 4 }}
                            onKeyDown={e => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    lookupAndUpdateRC();
                                }
                            }}
                        />
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={lookupAndUpdateRC}
                            disabled={updating}
                        >
                            {updating ? "⟳ Mise à jour..." : "🔍 Vérifier & Mettre à jour"}
                        </button>
                    </div>
                </div>
            )}

            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                💡 Saisissez le numéro RC, cliquez sur "Vérifier & Mettre à jour" pour auto-remplir les informations depuis Sidjilcom.
            </div>

            {/* Modal des détails RC pour le updater (portée locale) */}
            <RCDetailModal data={rcDetailData} isOpen={showRcDetails} onClose={() => setShowRcDetails(false)} />
        </div>
    );
}


export default function CompanySettings({ seller, onSave, toast, onImportClients, clients, onUpdateClient }) {
    const [formData, setFormData] = useState({ ...seller });
    const [importing, setImporting] = useState(false);
    const [showSidjil, setShowSidjil] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
        toast.success("Informations de l'entreprise mises à jour !");
    };

    const handleImportClients = async () => {
        setImporting(true);
        try {
            const response = await fetch('/clients.json');
            if (!response.ok) throw new Error('Impossible de charger les clients');
            const data = await response.json();
            if (data.clients && Array.isArray(data.clients)) {
                onImportClients(data.clients);
                toast.success(`✓ ${data.clients.length} clients importés avec succès!`);
            } else {
                throw new Error('Format de données invalide');
            }
        } catch (error) {
            console.error('Erreur lors de l\'import:', error);
            toast.error('Erreur: Impossible d\'importer les clients. Vérifiez que clients.json existe.');
        } finally {
            setImporting(false);
        }
    };

    return (
        <div>
            <div className="page-header">
                <h2>Paramètres de l'Entreprise</h2>
                <p>Modifiez les informations qui apparaissent sur vos factures</p>
            </div>

            <div className="card">
                <div className="card-header">
                    <h3>En-tête de Facture</h3>
                </div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-grid">
                            <div className="form-group full">
                                <label>Nom de l'Entreprise</label>
                                <input name="nom" value={formData.nom} onChange={handleChange} required />
                            </div>
                            <div className="form-group full">
                                <label>Adresse Complète</label>
                                <input name="adresse" value={formData.adresse} onChange={handleChange} required />
                            </div>
                            <div className="form-group">
                                <label>Téléphone</label>
                                <input name="tel" value={formData.tel} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Fax</label>
                                <input name="fax" value={formData.fax} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Email / Autre</label>
                                <input name="email" value={formData.email || ""} onChange={handleChange} placeholder="Ex: contact@lazreg-feed.com" />
                            </div>
                            <div className="form-divider" />
                            <div className="form-group">
                                <label>NIF</label>
                                <input name="nif" value={formData.nif} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>RC</label>
                                <input name="rc" value={formData.rc} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Article Imposition (AI)</label>
                                <input name="ai" value={formData.ai} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>NIS</label>
                                <input name="nis" value={formData.nis} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Capital Social</label>
                                <input name="capital" value={formData.capital} onChange={handleChange} />
                            </div>
                        </div>

                        <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
                            <button type="submit" className="btn btn-primary">
                                <Icon name="invoice" size={16} /> Enregistrer les modifications
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <h3>Gestion des Données</h3>
                </div>
                <div className="card-body">
                    <p style={{ marginBottom: 16, color: "var(--text-secondary)" }}>
                        Importez les 36 clients depuis la base de données LAZREG FEED
                    </p>
                    <button 
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleImportClients}
                        disabled={importing}
                    >
                        <Icon name="download" size={16} /> 
                        {importing ? "Importation en cours..." : "Importer 36 Clients"}
                    </button>

                    <div style={{ marginTop: 14 }}>
                        <button type="button" className="btn btn-ghost" onClick={() => setShowSidjil(s => !s)}>
                            <Icon name="search" size={14} /> {showSidjil ? "Masquer" : "Ouvrir"} vérification Sidjilcom
                        </button>
                    </div>

                    {showSidjil && (
                        <div style={{ marginTop: 12 }}>
                            <RCLookupInvoice apiBaseUrl={RC_API_BASE} />
                        </div>
                    )}

                    {/* Section Mise à jour RC */}
                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                        <h4 style={{ marginBottom: 8 }}>🔧 Mise à jour des RC manquants</h4>
                        <p style={{ marginBottom: 12, color: "var(--text-secondary)", fontSize: 14 }}>
                            {clients.filter(c => !c.rc || c.rc === 'N').length} clients ont des RC manquants ou invalides.
                            Utilisez l'outil ci-dessous pour les corriger.
                        </p>
                        <RCUpdater clients={clients} onUpdateClient={onUpdateClient} toast={toast} />
                    </div>
                </div>
            </div>
        </div>
    );
}

