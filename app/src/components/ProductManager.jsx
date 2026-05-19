import { useState } from "react";
import Icon from "./Icon";
import { fmt } from "../utils";

export default function ProductManager({ products, onSave, onDelete }) {
    const [editingProduct, setEditingProduct] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formData, setFormData] = useState({ designation: "", prixHT: "" });

    const openForm = (product = null) => {
        setEditingProduct(product);
        setFormData(product ? { designation: product.designation, prixHT: product.prixHT } : { designation: "", prixHT: "" });
        setIsFormOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const product = {
            id: editingProduct ? editingProduct.id : Date.now().toString(),
            designation: formData.designation,
            prixHT: parseFloat(formData.prixHT),
        };
        onSave(product, !!editingProduct);
        setIsFormOpen(false);
    };

    return (
        <div>
            <div className="page-header">
                <h2>Gestion des Produits</h2>
                <button className="btn btn-primary" onClick={() => openForm()}><Icon name="plus" size={16} /> Nouveau Produit</button>
            </div>

            {isFormOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>{editingProduct ? "Modifier le produit" : "Nouveau produit"}</h3>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Désignation</label>
                                <input
                                    value={formData.designation}
                                    onChange={e => setFormData({ ...formData, designation: e.target.value })}
                                    required
                                    placeholder="Ex: MAÏS"
                                />
                            </div>
                            <div className="form-group">
                                <label>Prix Unitaire HT (DZD)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.prixHT}
                                    onChange={e => setFormData({ ...formData, prixHT: e.target.value })}
                                    required
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setIsFormOpen(false)}>Annuler</button>
                                <button type="submit" className="btn btn-primary">Enregistrer</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Désignation</th>
                            <th style={{ textAlign: "right" }}>Prix Unitaire HT</th>
                            <th style={{ textAlign: "right", width: 100 }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map(p => (
                            <tr key={p.id}>
                                <td>{p.designation}</td>
                                <td align="right">{fmt(p.prixHT)} DZD</td>
                                <td align="right">
                                    <div style={{ display: "flex", gap: 5, justifyContent: "flex-end" }}>
                                        <button className="icon-btn" onClick={() => openForm(p)}><Icon name="edit" size={14} /></button>
                                        <button className="icon-btn danger" onClick={() => { if (confirm("Supprimer ce produit ?")) onDelete(p.id); }}><Icon name="trash" size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {products.length === 0 && (
                            <tr><td colSpan="3" style={{ textAlign: "center", padding: 20 }}>Aucun produit enregistré.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
