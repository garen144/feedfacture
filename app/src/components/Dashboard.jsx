import Icon from "./Icon";
import { fmt } from "../utils";
import ImportClients from "./ImportClients";

export default function Dashboard({ invoices, clients, onNewInvoice, onViewInvoice, onDeleteInvoice, onEditInvoice, onImportClients }) {
    const total = invoices.reduce((a, i) => a + (i.totalTTC || 0), 0);
    const totalHT = invoices.reduce((a, i) => a + (i.totalHT || 0), 0);

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2>Tableau de Bord</h2>
                    <p>Vue d'ensemble de votre activité de facturation</p>
                </div>
                <button className="btn btn-primary" onClick={onNewInvoice}>
                    <Icon name="plus" size={15} /> Nouvelle Facture
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card gold-accent">
                    <div className="label">Factures Émises</div>
                    <div className="value">{invoices.length}</div>
                    <div className="sub">Total des factures</div>
                </div>
                <div className="stat-card gold-accent">
                    <div className="label">Chiffre d'Affaires HT</div>
                    <div className="value">{fmt(totalHT)} <span style={{ fontSize: 14 }}>DZD</span></div>
                    <div className="sub">Hors taxes</div>
                </div>
                <div className="stat-card gold-accent">
                    <div className="label">Montant TTC Total</div>
                    <div className="value">{fmt(total)} <span style={{ fontSize: 14 }}>DZD</span></div>
                    <div className="sub">Toutes taxes comprises</div>
                </div>
            </div>

            {/* Importer les clients extraits */}
            <div style={{ marginTop: 18 }}>
                <ImportClients totalCurrentClients={clients.length} onImportSuccess={onImportClients} />
            </div>

            <div className="card">
                <div className="card-header">
                    <h3>Factures Récentes</h3>
                    <span className="tag">{invoices.length} factures</span>
                </div>
                {invoices.length === 0 ? (
                    <div className="empty-state">
                        <Icon name="invoice" size={40} />
                        <p>Aucune facture pour l'instant. Créez votre première facture !</p>
                    </div>
                ) : (
                    <table className="invoice-table">
                        <thead>
                            <tr>
                                <th>N° Facture</th>
                                <th>Client</th>
                                <th>Date</th>
                                <th>Montant HT</th>
                                <th>TVA 19%</th>
                                <th>Total TTC</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...invoices].reverse().map((inv) => (
                                <tr key={inv.id} onClick={() => onViewInvoice(inv)}>
                                    <td><strong>{inv.numero}</strong></td>
                                    <td>{inv.clientNom}</td>
                                    <td>{inv.date}</td>
                                    <td>{fmt(inv.totalHT)} DZD</td>
                                    <td>{fmt(inv.totalTVA)} DZD</td>
                                    <td><strong style={{ color: "var(--gold)" }}>{fmt(inv.totalTTC)} DZD</strong></td>
                                    <td onClick={e => e.stopPropagation()}>
                                        <div style={{ display: "flex", gap: 4 }}>
                                            <button className="btn btn-ghost btn-sm" onClick={() => onViewInvoice(inv)} title="Voir">
                                                <Icon name="eye" size={14} />
                                            </button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => onEditInvoice(inv)} title="Modifier">
                                                <Icon name="edit" size={14} />
                                            </button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => onDeleteInvoice(inv.id)} title="Supprimer" style={{ color: "var(--danger)" }}>
                                                <Icon name="trash" size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
