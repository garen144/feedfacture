import Icon from "./Icon";

const NAV_ITEMS = [
    { key: "dashboard", icon: "dashboard", label: "Tableau de Bord" },
    { key: "clients", icon: "clients", label: "Clients" },
    { key: "products", icon: "box", label: "Produits" },
    { key: "generator", icon: "invoice", label: "Nouvelle Facture" },
    { key: "settings", icon: "settings", label: "Paramètres" },
];

export default function Sidebar({ page, onNavigate }) {
    return (
        <nav className="sidebar">
            <div className="sidebar-logo">
                <h1>FeedFacture</h1>
                <p>LAZREG FEED — Système de Facturation</p>
            </div>
            <div className="sidebar-nav">
                {NAV_ITEMS.map(n => (
                    <div
                        key={n.key}
                        className={`nav-item ${page === n.key ? "active" : ""}`}
                        onClick={() => onNavigate(n.key)}
                    >
                        <Icon name={n.icon} size={16} />{n.label}
                    </div>
                ))}
            </div>
            <div className="sidebar-footer">© 2025 LAZREG FEED · v2.0</div>
        </nav>
    );
}
