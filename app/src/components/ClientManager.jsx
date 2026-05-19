import { useState } from "react";
import Icon from "./Icon";
import { useRCLookup, RCDetailModal } from "../hooks/useRCLookup";

export default function ClientManager({ clients, onSave, onDelete, toast }) {
    const empty = { id: "", nom: "", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" };
    const [form, setForm] = useState(empty);
    const [editing, setEditing] = useState(false);
    const [showModal, setShowModal] = useState(false);

    // RC Lookup via Hook
    const { data: rcDetailData, loading: rcLoading, error: rcError, lookup: lookupRC_hook } = useRCLookup();
    const [rcLookupInput, setRcLookupInput] = useState("");
    const [showRcDetails, setShowRcDetails] = useState(false);
    const [rcAutoOpen, setRcAutoOpen] = useState(true);

    const openNew = () => { setForm({ ...empty, id: Date.now().toString() }); setEditing(false); setShowModal(true); };
    const openEdit = (c) => { setForm({ ...c }); setEditing(true); setShowModal(true); };
    const handleSave = () => {
        if (!form.nom.trim()) {
            toast.error("Le nom est obligatoire.");
            return;
        }
        onSave(form, editing);
        setShowModal(false);
        toast.success(editing ? "Client modifié avec succès." : "Client créé avec succès.");
    };

    // RC Lookup function
    const lookupRC = async () => {
        if (!rcLookupInput.trim()) {
            toast.error("Veuillez saisir un numéro RC.");
            return;
        }

        const result = await lookupRC_hook(rcLookupInput.trim());

        if (result.success) {
            if (rcAutoOpen) setShowRcDetails(true);

            // Auto-fill the form with RC data
            setForm({
                ...form,
                nom: result.data.raison_sociale || result.data.nom_prenom || form.nom,
                nif: result.data.nif || form.nif,
                nis: result.data.nis || form.nis,
                rc: result.data.numero_rc || rcLookupInput,
                activite: result.data.activite || form.activite,
                adresse: result.data.adresse || form.adresse,
            });
            toast.success("RC trouvé ! Formulaire rempli automatiquement.");
        }
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2>Gestion des Clients</h2>
                    <p>{clients.length} client{clients.length !== 1 ? "s" : ""} enregistré{clients.length !== 1 ? "s" : ""}</p>
                </div>
                <button className="btn btn-primary" onClick={openNew}>
                    <Icon name="plus" size={15} /> Nouveau Client
                </button>
            </div>

            {clients.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <Icon name="clients" size={40} />
                        <p>Aucun client. Ajoutez votre premier client.</p>
                    </div>
                </div>
            ) : (
                <div className="client-list">
                    {clients.map(c => (
                        <div className="client-card-item" key={c.id}>
                            <div>
                                <h4>{c.nom}</h4>
                                <p>{c.activite && <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{c.activite}<br /></span>}
                                    {[c.adresse, c.nif && `NIF: ${c.nif}`, c.nis && `NIS: ${c.nis}`].filter(Boolean).join(" · ") || "Aucune information supplémentaire"}</p>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}><Icon name="edit" size={13} /> Modifier</button>
                                <button className="btn btn-danger btn-sm" onClick={() => onDelete(c.id)}><Icon name="trash" size={13} /></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editing ? "Modifier le Client" : "Nouveau Client"}</h3>
                            <button className="btn btn-ghost" onClick={() => setShowModal(false)}><Icon name="x" /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-grid">
                                <div className="form-group full">
                                    <label>Nom / Raison Sociale *</label>
                                    <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} placeholder="Ex: SARL MERAD" />
                                </div>
                                <div className="form-group full">
                                    <label>Adresse</label>
                                    <input value={form.adresse} onChange={e => setForm({ ...form, adresse: e.target.value })} placeholder="Adresse complète" />
                                </div>
                                <div className="form-group full">
                                    <label>Activité</label>
                                    <input value={form.activite} onChange={e => setForm({ ...form, activite: e.target.value })} placeholder="Ex: Commerce de gros..." />
                                </div>
                                <div className="form-divider" />

                                {/* RC Lookup Section */}
                                <div className="form-group full" style={{ marginBottom: 16 }}>
                                    <label>Recherche RC Sidjilcom (optionnel)</label>
                                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                        <input
                                            value={rcLookupInput}
                                            onChange={e => setRcLookupInput(e.target.value)}
                                            placeholder="Ex: 16/00-123456B12"
                                            style={{ flex: 1 }}
                                            onKeyDown={e => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    lookupRC();
                                                }
                                            }}
                                        />
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={lookupRC}
                                            disabled={rcLoading}
                                            style={{ whiteSpace: "nowrap" }}
                                        >
                                            {rcLoading ? (
                                                <>⟳ Recherche...</>
                                            ) : (
                                                <>🔍 Vérifier</>
                                            )}
                                        </button>
                                    </div>
                                    {rcDetailData && !rcLoading && (
                                        <div style={{ marginTop: 8, padding: 8, background: "#e8f5e8", border: "1px solid #4caf50", borderRadius: 4 }}>
                                            <div style={{ fontSize: 12, color: "#2e7d32", fontWeight: "bold" }}>
                                                ✓ RC Valide & Vérifié - Formulaire rempli !
                                            </div>
                                            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
                                                <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <input type="checkbox" checked={rcAutoOpen} onChange={e => setRcAutoOpen(e.target.checked)} />
                                                    <span>Ouvrir automatiquement la fenêtre de détails</span>
                                                </label>
                                                <button className="btn btn-primary btn-xs" onClick={() => setShowRcDetails(true)}>
                                                    Voir les détails
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {rcError && (
                                        <div style={{ marginTop: 8, padding: 8, background: "#ffebee", border: "1px solid #f44336", borderRadius: 4 }}>
                                            <div style={{ fontSize: 12, color: "#c62828" }}>
                                                ✗ {rcError}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label>NIF</label>
                                    <input value={form.nif} onChange={e => setForm({ ...form, nif: e.target.value })} placeholder="Numéro d'Identification Fiscale" />
                                </div>
                                <div className="form-group">
                                    <label>NIS</label>
                                    <input value={form.nis} onChange={e => setForm({ ...form, nis: e.target.value })} placeholder="N° d'Identification Statistique" />
                                </div>
                                <div className="form-group">
                                    <label>RC (Registre du Commerce)</label>
                                    <input value={form.rc} onChange={e => setForm({ ...form, rc: e.target.value })} placeholder="Ex: 02/00-0907490 B 23" />
                                </div>
                                <div className="form-group">
                                    <label>Article d'Imposition</label>
                                    <input value={form.ai} onChange={e => setForm({ ...form, ai: e.target.value })} placeholder="Article d'imposition" />
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                            <button className="btn btn-primary" onClick={handleSave}>
                                {editing ? "Enregistrer" : "Créer le Client"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* RC details modal */}
            <RCDetailModal data={rcDetailData} isOpen={showRcDetails} onClose={() => setShowRcDetails(false)} />
        </div>
    );
}
