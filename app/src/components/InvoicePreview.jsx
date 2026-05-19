import { useRef } from "react";
import Icon from "./Icon";
import { fmt } from "../utils";

export default function InvoicePreview({ invoice, seller, onBack }) {
    const docRef = useRef(null);

    const handlePrint = () => window.print();

    const handlePDF = async () => {
        const element = docRef.current;
        if (!element) return;
        try {
            const html2pdf = (await import("html2pdf.js")).default;
            const opt = {
                margin: 0,
                filename: `${invoice.numero || "facture"}.pdf`,
                image: { type: "jpeg", quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
            };
            html2pdf().set(opt).from(element).save();
        } catch (err) {
            console.error("PDF export error:", err);
        }
    };

    const c = invoice.clientData || {};

    return (
        <>
            <div className="page-header preview-controls" style={{ marginBottom: 20 }}>
                <button className="btn btn-secondary" onClick={onBack}><Icon name="back" size={15} /> Retour</button>
                <div style={{ display: "flex", gap: 10 }}>
                    <button className="btn btn-secondary" onClick={handlePDF}><Icon name="download" size={15} /> Exporter PDF</button>
                    <button className="btn btn-primary" onClick={handlePrint}><Icon name="print" size={15} /> Imprimer</button>
                </div>
            </div>
            <div className="invoice-doc excel-theme print-area" ref={docRef}>
                {/* Header: Company Info */}
                <header className="excel-header-modern">
                    <div className="company-branding">
                        <h1 className="company-title">{seller.nom}</h1>
                        <div className="company-activity">Importation d'aliments pour volailles et oiseaux</div>
                        <div className="company-contact-list">
                            <div className="contact-item">
                                <span className="icon">📞</span> {seller.tel}
                            </div>
                            {seller.email && (
                                <div className="contact-item">
                                    <span className="icon">✉️</span> {seller.email}
                                </div>
                            )}
                            <div className="contact-item">
                                <span className="icon">📍</span> {seller.adresse}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Big Title */}
                <div className="invoice-big-title">FACTURE</div>

                {/* Info Columns: Client (Left) vs Invoice Meta (Right) */}
                <div className="info-columns">
                    <div className="info-col client-col">
                        <div className="field-label">Doit:</div>
                        <div className="client-name">{invoice.clientNom}</div>
                        <div className="client-address-line">
                            {c.activite && <div>{c.activite}</div>}
                            <div><span style={{ fontWeight: 'bold' }}>Adresse:</span> {c.adresse || "—"}</div>
                        </div>

                        <div className="client-legal-info">
                            <div><span className="lbl">RC:</span> {c.rc || "—"}</div>
                            <div><span className="lbl">NIF:</span> {c.nif || "—"}</div>
                            <div><span className="lbl">AI:</span> {c.ai || "—"}</div>
                            <div><span className="lbl">NIS:</span> {c.nis || "—"}</div>
                        </div>
                    </div>

                    <div className="info-col meta-col">
                        <div className="meta-row">
                            <span className="lbl">N° de facture :</span>
                            <span className="val">{invoice.numero || invoice.id}</span>
                        </div>
                        <div className="meta-row">
                            <span className="lbl">Date de facturation :</span>
                            <span className="val">{new Date(invoice.date).toLocaleDateString('fr-FR')}</span>
                        </div>
                        <div className="meta-row">
                            <span className="lbl">Mode de Paiement :</span>
                            <span className="val">{invoice.paymentMode || "À terme"}</span>
                        </div>
                        <div className="meta-row">
                            <span className="lbl">Echéance :</span>
                            <span className="val">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('fr-FR') : "—"}</span>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <table className="excel-table-modern">
                    <thead>
                        <tr>
                            <th style={{ width: '40px' }}>N°</th>
                            <th style={{ width: '80px' }}>Code</th>
                            <th>Désignation</th>
                            <th style={{ width: '60px' }}>Qté(Qnt)</th>
                            <th style={{ width: '100px' }}>PRIX UNIT HT</th>
                            <th style={{ width: '110px' }}>MONTANT HT</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.lines.map((l, i) => (
                            <tr key={l.id || i}>
                                <td className="center">{String(i + 1).padStart(2, '0')}</td>
                                <td className="center">{l.code || "PH/M"}</td>
                                <td className="left uppercase">{l.designation}</td>
                                <td className="center">{fmt(l.qte).replace(",00", "")}</td>
                                <td className="right">{fmt(l.prixHT)} DZD</td>
                                <td className="right bold">{fmt(parseFloat(l.qte) * parseFloat(l.prixHT))} DZD</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Totals & Arrete */}
                <div className="invoice-footer-section">
                    {/* Totals (Right side, but floated or flexed) */}
                    <div className="totals-block">
                        <div className="t-row">
                            <div className="t-lbl">Montant HT</div>
                            <div className="t-val">{fmt(invoice.totalHT)} DZD</div>
                        </div>
                        <div className="t-row">
                            <div className="t-lbl">TVA (19%)</div>
                            <div className="t-val">{fmt(invoice.totalTVA)} DZD</div>
                        </div>
                        <div className="t-row black">
                            <div className="t-lbl">Montant TTC</div>
                            <div className="t-val">{fmt(invoice.totalTTC)} DZD</div>
                        </div>
                    </div>

                    {/* Arrete (Left side) */}
                    <div className="arrete-block">
                        <div className="arrete-lbl">Arrêtée la présente facture à la somme de (en DZD) : </div>
                        <div className="arrete-val">
                            {invoice.enLettres || numberToFrench(invoice.totalTTC)}
                        </div>
                    </div>
                </div>

                {/* Footer Legal */}
                <footer className="excel-footer-modern">
                    <div className="f-line-contact">
                        TELE: {seller.tel} | FAX : {seller.fax}
                    </div>
                    <div className="f-line-legal">
                        RC N : {seller.rc} | NIF : {seller.nif} | AI : {seller.ai} | NIS : {seller.nis} | Capital: {seller.capital}
                    </div>
                    <div className="f-line-thanks">
                        Merci de Votre Confiance
                    </div>
                </footer>
            </div>
        </>
    );
}
