import { useState, useEffect } from "react";
import Icon from "./Icon";
import InvoicePreview from "./InvoicePreview";
import { useRCLookup, RCDetailModal } from "../hooks/useRCLookup";
import { fmt, numberToFrench, getNextInvoiceNumber, makeId } from "../utils";

// Add one month to an ISO date string (YYYY-MM-DD), handling month overflow.
function addOneMonthISO(isoDate) {
    const d = isoDate ? new Date(isoDate) : new Date();
    const day = d.getDate();
    d.setMonth(d.getMonth() + 1);
    // If month overflowed and date rolled forward, set to last day of previous month
    if (d.getDate() !== day) {
        d.setDate(0); // last day of previous month
    }
    return d.toISOString().split("T")[0];
}

export default function InvoiceGenerator({ clients, products, invoices, onSave, onSaveClient, toast, editingInvoice, onCancelEdit, onSaveAndPrint }) {
    const newLine = () => ({ id: makeId("line"), code: "", designation: "", qte: "", prixHT: "" });
    const [clientSearch, setClientSearch] = useState("");
    const [selectedClient, setSelectedClient] = useState(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [lines, setLines] = useState([newLine()]);
    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [paymentMode, setPaymentMode] = useState("À terme");
    const [dueDate, setDueDate] = useState(() => addOneMonthISO());
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [savedInvoice, setSavedInvoice] = useState(null);

    // RC Lookup via Hook
    const { data: rcData, loading: sSearching, error: rcError, lookup: lookupRC_hook } = useRCLookup();
    const [rcInput, setRcInput] = useState("");
    const [saveRcClient, setSaveRcClient] = useState(true);
    const [showRcDetails, setShowRcDetails] = useState(false);
    const [rcAutoOpen, setRcAutoOpen] = useState(true);

    // Initial number logic
    const [invoiceNum, setInvoiceNum] = useState("");

    useEffect(() => {
        if (editingInvoice) {
            setInvoiceNum(editingInvoice.numero);
        } else {
            // Only generate if not editing
            setInvoiceNum(getNextInvoiceNumber(invoices));
        }
    }, [editingInvoice, invoices]);

    const isEditing = !!editingInvoice;

    // Pre-fill when editing
    useEffect(() => {
        if (editingInvoice) {
            setDate(editingInvoice.date);
            setPaymentMode(editingInvoice.paymentMode || "À terme");
            setDueDate(editingInvoice.dueDate || "");
            setClientSearch(editingInvoice.clientNom);
            const client = clients.find(c => c.id === editingInvoice.clientId) || editingInvoice.clientData;
            setSelectedClient(client);
            setLines(editingInvoice.lines.map(l => ({ ...l, id: l.id || makeId("line") })));
        }
    }, [editingInvoice]);

    const clientSuggestions = clients.filter(c => c.nom.toLowerCase().includes(clientSearch.toLowerCase()) && clientSearch);

    const selectClient = (c) => { setSelectedClient(c); setClientSearch(c.nom); setShowSuggestions(false); };

    // RC Lookup function
    const handleLookupRC = async () => {
        if (!rcInput.trim()) {
            toast.error("Veuillez saisir un numéro RC.");
            return;
        }
        const result = await lookupRC_hook(rcInput);
        if (result.success && rcAutoOpen) {
            setShowRcDetails(true);
        }
    };

    const fillClientFromRC = () => {
        if (!rcData) return;

        // Create client object from RC data
        const clientFromRC = {
            id: makeId("client"),
            nom: rcData.raison_sociale || rcData.nom_prenom || "Client RC",
            nif: rcData.nif || "",
            nis: rcData.nis || "",
            rc: rcData.numero_rc || rcInput,
            activite: rcData.activite || "",
            adresse: rcData.adresse || "",
            wilaya: rcData.wilaya || "",
            telephone: rcData.telephone || "",
            email: rcData.email || "",
        };

        setSelectedClient(clientFromRC);
        setClientSearch(clientFromRC.nom);

        // Save to database if checkbox is checked
        if (saveRcClient && onSaveClient) {
            onSaveClient(clientFromRC, false); // false = not editing
            toast.success("Client ajouté à la base de données et rempli automatiquement");
        } else {
            toast.success("Client rempli automatiquement depuis RC");
        }
    };

    const updateLine = (id, field, val) => setLines(lines.map(l => l.id === id ? { ...l, [field]: val } : l));

    const handleProductSelect = (id, productName) => {
        const product = products.find(p => p.designation === productName);
        if (product) {
            setLines(lines.map(l => l.id === id ? { ...l, designation: product.designation, prixHT: product.prixHT } : l));
        } else {
            updateLine(id, "designation", productName);
        }
    };

    const addLine = () => setLines([...lines, newLine()]);
    const removeLine = (id) => { if (lines.length > 1) setLines(lines.filter(l => l.id !== id)); };

    const calcLine = (l) => {
        const q = parseFloat(l.qte) || 0;
        const p = parseFloat(l.prixHT) || 0;
        return q * p;
    };

    const totalHT = lines.reduce((a, l) => a + calcLine(l), 0);
    const tva = totalHT * 0.19;
    const totalTTC = totalHT + tva;

    const handleSave = () => {
        if (!selectedClient) {
            toast.error("Veuillez sélectionner un client.");
            return;
        }
        const validLines = lines.filter(l => l.designation && parseFloat(l.qte) > 0 && parseFloat(l.prixHT) > 0);
        if (validLines.length === 0) {
            toast.error("Ajoutez au moins une ligne de produit valide.");
            return;
        }

        const invoice = {
            id: isEditing ? editingInvoice.id : Date.now().toString(),
            numero: invoiceNum,
            date,
            paymentMode,
            dueDate,
            clientId: selectedClient.id,
            clientNom: selectedClient.nom,
            clientData: { ...selectedClient },
            lines: validLines,
            totalHT,
            totalTVA: tva,
            totalTTC,
            enLettres: numberToFrench(totalTTC),
        };
        onSave(invoice, isEditing);

        if (!isEditing) {
            // Show print modal for new invoices
            setSavedInvoice(invoice);
            setShowPrintModal(true);

            // Force recalculate next number after save
            // (Note: in a real app, invoices prop would update and trigger the effect, but better safe)
            setTimeout(() => setInvoiceNum(getNextInvoiceNumber([...invoices, invoice])), 50);

            setSelectedClient(null);
            setClientSearch("");
            setLines([newLine()]);
            setPaymentMode("À terme");
            setDueDate(addOneMonthISO());
            // Reset RC lookup state
            setRcInput("");
            setSaveRcClient(true);
            setShowRcDetails(false);
        }
        toast.success(isEditing ? "✅ Facture modifiée avec succès !" : "✅ Facture sauvegardée avec succès !");
    };

    const handleCancel = () => {
        if (onCancelEdit) onCancelEdit();
        setSelectedClient(null);
        setClientSearch("");
        setLines([newLine()]);
        setInvoiceNum(getNextInvoiceNumber(invoices));
        setPaymentMode("À terme");
        setDueDate(addOneMonthISO());
        // Reset RC lookup state
        setRcInput("");
        setSaveRcClient(true);
        setShowRcDetails(false);
    };

    const handlePrintYes = () => {
        setShowPrintModal(false);
        if (onSaveAndPrint && savedInvoice) {
            onSaveAndPrint(savedInvoice);
        }
    };

    const handlePrintNo = () => {
        setShowPrintModal(false);
        setSavedInvoice(null);
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2>{isEditing ? "Modifier la Facture" : "Générateur de Facture"}</h2>
                    <p>{isEditing ? `Modification de la facture ${editingInvoice.numero}` : "Créez une nouvelle facture en quelques clics"}</p>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    {isEditing && (
                        <button className="btn btn-secondary" onClick={handleCancel}>
                            <Icon name="x" size={14} /> Annuler
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={handleSave}>
                        <Icon name="invoice" size={14} /> {isEditing ? "Mettre à jour" : "Sauvegarder"}
                    </button>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
                <div className="card">
                    <div className="card-header"><h3>Informations Facture</h3></div>
                    <div className="card-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Numéro de Facture</label>
                                <input value={invoiceNum} onChange={e => setInvoiceNum(e.target.value)} placeholder="0001/2026" />
                            </div>
                            <div className="form-group">
                                <label>Date de Facturation</label>
                                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Mode de Paiement</label>
                                <select value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                                    <option value="À terme">À terme</option>
                                    <option value="Espèces">Espèces</option>
                                    <option value="Chèque">Chèque</option>
                                    <option value="Virement">Virement</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Echéance</label>
                                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header"><h3>Client</h3></div>
                    <div className="card-body">
                        {/* RC Lookup Section */}
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label>Recherche par numéro RC (Sidjilcom)</label>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <input
                                    value={rcInput}
                                    onChange={e => setRcInput(e.target.value)}
                                    placeholder="Ex: 16/00-123456B12"
                                    style={{ flex: 1 }}
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleLookupRC();
                                        }
                                    }}
                                />
                                <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={handleLookupRC}
                                    disabled={sSearching}
                                    style={{ whiteSpace: "nowrap" }}
                                >
                                    {sSearching ? (
                                        <>⟳ Recherche...</>
                                    ) : (
                                        <>🔍 Vérifier</>
                                    )}
                                </button>
                            </div>
                            {rcData && !sSearching && (
                                <div style={{ marginTop: 8, padding: 8, background: "#e8f5e8", border: "1px solid #4caf50", borderRadius: 4 }}>
                                    <div style={{ fontSize: 12, color: "#2e7d32", fontWeight: "bold" }}>
                                        ✓ RC Valide & Vérifié
                                    </div>
                                    <div style={{ fontSize: 11, color: "#388e3c", marginTop: 4 }}>
                                        {rcData.raison_sociale || rcData.nom_prenom}
                                        {rcData.nif && <div>NIF: {rcData.nif}</div>}
                                    </div>
                                    <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                                        <label style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                                            <input
                                                type="checkbox"
                                                checked={saveRcClient}
                                                onChange={e => setSaveRcClient(e.target.checked)}
                                                style={{ margin: 0 }}
                                            />
                                            Sauvegarder dans la base
                                        </label>
                                        <button
                                            className="btn btn-primary btn-xs"
                                            onClick={fillClientFromRC}
                                        >
                                            Remplir automatiquement
                                        </button>
                                        <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
                                            <input type="checkbox" checked={rcAutoOpen} onChange={e => setRcAutoOpen(e.target.checked)} />
                                            Ouvrir automatiquement la fenêtre de détails
                                        </label>
                                        <button className="btn btn-secondary btn-xs" onClick={() => setShowRcDetails(true)}>Voir détails</button>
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

                        <div style={{ marginBottom: 12, textAlign: "center", color: "var(--text-secondary)", fontSize: 12 }}>
                            ─── OU ───
                        </div>

                        <div className="form-group" style={{ marginBottom: 12 }}>
                            <label>Rechercher un client existant</label>
                            <div className="autocomplete-wrap">
                                <input
                                    value={clientSearch}
                                    onChange={e => { setClientSearch(e.target.value); setShowSuggestions(true); setSelectedClient(null); }}
                                    onFocus={() => setShowSuggestions(true)}
                                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                    placeholder="Tapez le nom du client..."
                                />
                                {showSuggestions && clientSuggestions.length > 0 && (
                                    <div className="autocomplete-list">
                                        {clientSuggestions.map(c => (
                                            <div key={c.id} className="autocomplete-item" onMouseDown={() => selectClient(c)}>
                                                <div>{c.nom}</div>
                                                {c.nif && <div className="sub">NIF: {c.nif}</div>}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        {selectedClient && (
                            <div style={{ background: "var(--gold-pale)", border: "1px solid #e0c882", borderRadius: 4, padding: "10px 14px", fontSize: 12 }}>
                                <strong>{selectedClient.nom}</strong>
                                {selectedClient.activite && <div style={{ color: "var(--ink-soft)", marginTop: 2 }}>{selectedClient.activite}</div>}
                                {selectedClient.nif && <div style={{ color: "var(--ink-muted)", marginTop: 2 }}>NIF: {selectedClient.nif}</div>}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-header">
                    <h3>Lignes de Produits</h3>
                    <button className="btn btn-secondary btn-sm" onClick={addLine}><Icon name="plus" size={13} /> Ajouter ligne</button>
                </div>
                <div className="card-body">
                    <div className="invoice-line header">
                        <div>N°</div>
                        <div>Désignation</div>
                        <div>Quantité</div>
                        <div>Prix Unit. HT</div>
                        <div style={{ textAlign: "right" }}>Montant HT</div>
                        <div></div>
                    </div>
                    {lines.map((line, i) => (
                        <div className="invoice-line" key={line.id}>
                            <div className="line-num">{i + 1}</div>

                            {/* Product Autocomplete / Input */}
                            <div style={{ position: "relative" }}>
                                <input
                                    value={line.designation}
                                    onChange={e => handleProductSelect(line.id, e.target.value)}
                                    placeholder="Désignation"
                                    list={`products-${line.id}`}
                                />
                                <datalist id={`products-${line.id}`}>
                                    {products.map(p => (
                                        <option key={p.id} value={p.designation} />
                                    ))}
                                </datalist>
                            </div>

                            <input value={line.qte} onChange={e => updateLine(line.id, "qte", e.target.value)} type="number" min="0" step="0.01" placeholder="Qté" />
                            <input value={line.prixHT} onChange={e => updateLine(line.id, "prixHT", e.target.value)} type="number" min="0" step="0.01" placeholder="0.00 DZD" />
                            <div className="line-total">{fmt(calcLine(line))} <span style={{ fontSize: 10, color: "var(--ink-muted)" }}>DZD</span></div>
                            <button className="btn btn-ghost" onClick={() => removeLine(line.id)} style={{ color: "var(--danger)", padding: "4px" }}>
                                <Icon name="x" size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 20, alignItems: "flex-start" }}>
                <div className="arrete-box" style={{ flex: 1 }}>
                    <div className="label">Arrêtée la présente facture à la somme de (en DZD) :</div>
                    <div className="text">{totalTTC > 0 ? numberToFrench(totalTTC) + " dinars algériens" : "—"}</div>
                </div>
                <div className="totals-section">
                    <div className="total-row ht">
                        <span className="lbl">Montant HT</span>
                        <span className="val">{fmt(totalHT)} DZD</span>
                    </div>
                    <div className="total-row">
                        <span className="lbl">TVA (19%)</span>
                        <span className="val">{fmt(tva)} DZD</span>
                    </div>
                    <div className="total-row ttc">
                        <span className="lbl">Montant TTC</span>
                        <span className="val">{fmt(totalTTC)} DZD</span>
                    </div>
                </div>
            </div>

            {showPrintModal && (
                <div className="modal-overlay" onClick={() => setShowPrintModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Imprimer la Facture?</h3>
                            <button className="btn btn-ghost" onClick={handlePrintNo}><Icon name="x" /></button>
                        </div>
                        <div className="modal-body">
                            <p>La facture <strong>{savedInvoice?.numero}</strong> a été créée avec succès.</p>
                            <p style={{ marginTop: 12, color: "var(--text-secondary)" }}>Voulez-vous imprimer cette facture maintenant?</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={handlePrintNo}>Non, plus tard</button>
                            <button className="btn btn-primary" onClick={handlePrintYes}>
                                <Icon name="print" size={14} /> Imprimer maintenant
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* RC details modal */}
            <RCDetailModal data={rcData} isOpen={showRcDetails} onClose={() => setShowRcDetails(false)} />
        </div>
    );
}
