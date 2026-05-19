// RCLookupInvoice.jsx
// ════════════════════════════════════════════════════════
//  Composant React : Recherche RC Sidjilcom + Facture Auto
//  À intégrer dans votre application React existante.
//
//  Props :
//    apiBaseUrl  (string) : URL de votre backend Python
//                           ex: "http://localhost:5000"
//                           ex: "https://api.votre-site.dz"
//
//  Dépendances : aucune bibliothèque externe requise
//  (React + CSS-in-JS inline uniquement)
// ════════════════════════════════════════════════════════

import { useState, useCallback, useRef } from "react";
import { RC_API_BASE } from "../utils";

// ── Palette & tokens ──────────────────────────────────
const C = {
  bg:       "#0b0c0e",
  surface:  "#13141a",
  card:     "#1a1b23",
  border:   "#252630",
  accent:   "#d4a843",
  accentLt: "#f0c96a",
  green:    "#3ecf8e",
  red:      "#f06060",
  text:     "#eceae4",
  muted:    "#6b6a72",
  dim:      "#a09fa8",
};

const S = {
  // Layout
  wrap: {
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    background: C.bg,
    minHeight: "100vh",
    color: C.text,
    padding: "2rem",
  },
  card: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: "14px",
    padding: "1.75rem",
    marginBottom: "1.5rem",
  },
  sectionLabel: {
    fontSize: "0.68rem",
    textTransform: "uppercase",
    letterSpacing: "0.14em",
    color: C.accent,
    fontFamily: "'DM Mono', monospace",
    marginBottom: "1.25rem",
    paddingBottom: "0.6rem",
    borderBottom: `1px solid ${C.border}`,
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontSize: "0.75rem", color: C.muted, fontWeight: 500 },
  input: {
    background: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: "8px",
    padding: "0.6rem 0.85rem",
    color: C.text,
    fontSize: "0.875rem",
    fontFamily: "inherit",
    width: "100%",
    outline: "none",
    transition: "border-color 0.18s",
    boxSizing: "border-box",
  },
  inputFocus: { borderColor: C.accent },
  inputFilled: { borderColor: C.green, background: "#0f1f18" },
  btn: {
    padding: "0.6rem 1.4rem",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "0.875rem",
    fontWeight: 600,
    transition: "all 0.18s",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.45rem",
  },
  btnAccent: { background: C.accent, color: "#0b0c0e" },
  btnGhost: {
    background: "transparent",
    color: C.dim,
    border: `1px solid ${C.border}`,
  },
  btnDanger: {
    background: "rgba(240,96,96,0.1)",
    color: C.red,
    border: `1px solid rgba(240,96,96,0.2)`,
  },
};

// ── Composant champ avec focus styling ──────────────────
function Field({ label, id, value, onChange, type = "text", placeholder = "", readOnly = false, filled = false, colSpan }) {
  const [focused, setFocused] = useState(false);
  const borderColor = filled ? C.green : focused ? C.accent : C.border;
  const bg          = filled ? "#0d1f15" : C.surface;

  return (
    <div style={{ ...S.field, gridColumn: colSpan ? `span ${colSpan}` : undefined }}>
      <label style={S.label} htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ ...S.input, borderColor, background: bg, cursor: readOnly ? "default" : "text" }}
      />
    </div>
  );
}

// ── Badge statut RC ──────────────────────────────────────
function RCStatusBadge({ status }) {
  const colors = {
    idle:     { bg: "transparent",           color: C.muted,  label: "" },
    loading:  { bg: "rgba(212,168,67,0.1)",  color: C.accent, label: "⟳ Vérification..." },
    success:  { bg: "rgba(62,207,142,0.1)",  color: C.green,  label: "✓ RC Valide & Vérifié" },
    error:    { bg: "rgba(240,96,96,0.1)",   color: C.red,    label: "✗ RC non trouvé" },
    notfound: { bg: "rgba(240,96,96,0.1)",   color: C.red,    label: "✗ RC introuvable dans Sidjilcom" },
  };
  const cfg = colors[status] || colors.idle;
  if (!cfg.label) return null;

  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: "0.4rem",
      background: cfg.bg, color: cfg.color,
      border: `1px solid ${cfg.color}33`,
      borderRadius: "6px", padding: "0.3rem 0.8rem",
      fontSize: "0.78rem", fontFamily: "'DM Mono', monospace",
      marginTop: "0.5rem",
      animation: status === "loading" ? "pulse 1.2s ease-in-out infinite" : "none",
    }}>
      {cfg.label}
    </div>
  );
}

// ── Ligne de facture ─────────────────────────────────────
function InvoiceLine({ line, onChange, onDelete }) {
  const total = (line.qty * line.pu).toFixed(2);
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "3fr 1fr 1.2fr 1.2fr 1fr auto",
      gap: "0.5rem", alignItems: "center",
      padding: "0.4rem 0",
      borderBottom: `1px solid ${C.border}`,
    }}>
      {["description", "qty", "unite", "pu"].map(k => (
        <input
          key={k}
          type={["qty", "pu"].includes(k) ? "number" : "text"}
          value={line[k]}
          placeholder={k === "description" ? "Désignation..." : k === "unite" ? "U" : "0"}
          min="0"
          step={k === "pu" ? "0.01" : "1"}
          onChange={e => onChange(k, e.target.value)}
          style={{
            ...S.input,
            padding: "0.45rem 0.6rem",
            fontSize: "0.83rem",
            textAlign: ["qty", "pu"].includes(k) ? "right" : "left",
          }}
        />
      ))}
      <div style={{
        fontFamily: "'DM Mono', monospace",
        color: C.accent, fontSize: "0.83rem",
        textAlign: "right", paddingRight: "0.4rem",
      }}>
        {parseFloat(total).toLocaleString("fr-DZ", { minimumFractionDigits: 2 })}
      </div>
      <button onClick={onDelete} style={{ ...S.btn, padding: "0.35rem 0.6rem", ...S.btnDanger, fontSize: "1rem" }}>×</button>
    </div>
  );
}


// ══════════════════════════════════════════════════════════
//  COMPOSANT PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function RCLookupInvoice({ apiBaseUrl = RC_API_BASE }) {

  // ── État RC lookup ──
  const [rcInput,    setRcInput]    = useState("");
  const [rcStatus,   setRcStatus]   = useState("idle"); // idle | loading | success | error | notfound
  const [rcError,    setRcError]    = useState("");

  // ── Données émetteur (votre société) ──
  const [emetteur, setEmetteur] = useState({
    raison_sociale: "", rc: "", nif: "", nis: "", num_article: "",
    adresse: "", wilaya: "", telephone: "", email: "",
  });

  // ── Données client (remplies auto depuis Sidjilcom) ──
  const [client, setClient] = useState({
    raison_sociale: "", rc: "", nif: "", nis: "", num_article: "",
    adresse: "", wilaya: "", telephone: "", email: "",
  });
  const [clientFilled, setClientFilled] = useState(false);

  // ── Infos facture ──
  const today = new Date().toISOString().split("T")[0];
  const dueDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
  const [invoice, setInvoice] = useState({
    numero: "FAC-2025-001",
    date: today,
    echeance: dueDate,
    devise: "DZD",
    tva: "19",
    remise: "0",
    notes: "Paiement par virement bancaire sous 30 jours.\nMerci pour votre confiance.",
  });

  // ── Lignes de facture ──
  const [lines, setLines] = useState([
    { id: 1, description: "", qty: 1, unite: "U", pu: 0 },
    { id: 2, description: "", qty: 1, unite: "U", pu: 0 },
  ]);
  const nextId = useRef(3);

  // ─────────────────────────────────────────────
  //  LOOKUP RC → Appel backend Python
  // ─────────────────────────────────────────────
  const handleRCLookup = useCallback(async () => {
    const rc = rcInput.trim();
    if (!rc) return;

    setRcStatus("loading");
    setRcError("");
    setClientFilled(false);

    try {
      const res  = await fetch(`${apiBaseUrl}/api/rc/lookup?rc=${encodeURIComponent(rc)}`);
      const json = await res.json();

      if (json.found) {
        setClient({
          raison_sociale: json.raison_sociale || [json.nom, json.prenom].filter(Boolean).join(" ") || "",
          rc:             json.rc_normalise    || rc,
          nif:            json.nif             || "",
          nis:            json.nis             || "",
          num_article:    json.ai              || "",
          adresse:        json.adresse         || "",
          wilaya:         json.wilaya          || "",
          telephone:      json.telephone       || "",
          email:          json.email           || "",
        });
        setClientFilled(true);
        setRcStatus("success");
      } else {
        setRcStatus("notfound");
        setRcError(json.error || "RC introuvable");
      }
    } catch (err) {
      setRcStatus("error");
      setRcError("Impossible de joindre le serveur. Vérifiez que votre backend Python est démarré.");
    }
  }, [rcInput, apiBaseUrl]);

  // ─────────────────────────────────────────────
  //  GESTION LIGNES
  // ─────────────────────────────────────────────
  const addLine = () => {
    setLines(l => [...l, { id: nextId.current++, description: "", qty: 1, unite: "U", pu: 0 }]);
  };
  const updateLine = (id, key, val) => {
    setLines(l => l.map(ln => ln.id === id ? { ...ln, [key]: ["qty","pu"].includes(key) ? parseFloat(val)||0 : val } : ln));
  };
  const deleteLine = (id) => setLines(l => l.filter(ln => ln.id !== id));

  // ─────────────────────────────────────────────
  //  CALCULS
  // ─────────────────────────────────────────────
  const subTotal  = lines.reduce((a, l) => a + l.qty * l.pu, 0);
  const remise    = subTotal * (parseFloat(invoice.remise) / 100 || 0);
  const base      = subTotal - remise;
  const tvaAmt    = base * (parseFloat(invoice.tva) / 100 || 0);
  const total     = base + tvaAmt;
  const curr      = invoice.devise;

  const fmt = n => n.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ─────────────────────────────────────────────
  //  RENDER
  // ─────────────────────────────────────────────
  return (
    <div style={S.wrap}>
      <style>{`
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        input::placeholder { color: #3a3a44; }
        @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.5 } }
      `}</style>

      {/* ── Header ── */}
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontFamily: "'DM Mono', monospace", fontSize: "1.5rem", color: C.accent, marginBottom: "0.3rem" }}>
          Facture + Vérification RC
        </h1>
        <p style={{ color: C.muted, fontSize: "0.85rem" }}>
          Remplissage automatique via votre abonnement Sidjilcom (CNRC)
        </p>
      </div>

      {/* ══ BLOC 1 : Recherche RC Client ══ */}
      <div style={S.card}>
        <div style={S.sectionLabel}>
          <span>🔍</span> Vérification RC Client — Sidjilcom
        </div>

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: "220px" }}>
            <label style={{ ...S.label, display: "block", marginBottom: "0.35rem" }}>
              Numéro RC à vérifier
            </label>
            <input
              type="text"
              placeholder="Ex: 16/00-123456B12"
              value={rcInput}
              onChange={e => setRcInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleRCLookup()}
              style={{ ...S.input, fontFamily: "'DM Mono', monospace", letterSpacing: "0.04em" }}
            />
          </div>
          <button
            onClick={handleRCLookup}
            disabled={rcStatus === "loading" || !rcInput.trim()}
            style={{
              ...S.btn, ...S.btnAccent,
              opacity: rcStatus === "loading" || !rcInput.trim() ? 0.6 : 1,
              cursor: rcStatus === "loading" || !rcInput.trim() ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {rcStatus === "loading" ? "⟳ Recherche..." : "Vérifier & Remplir"}
          </button>
        </div>

        <RCStatusBadge status={rcStatus} />
        {rcError && <p style={{ color: C.red, fontSize: "0.8rem", marginTop: "0.5rem" }}>{rcError}</p>}
      </div>

      {/* ══ BLOC 2 : Parties ══ */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.5rem" }}>

        {/* Émetteur */}
        <div style={S.card}>
          <div style={S.sectionLabel}><span>🏢</span> Votre Société (Émetteur)</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
            {[
              { label: "Raison Sociale",       id: "e_rs",  key: "raison_sociale",  colSpan: 2 },
              { label: "N° RC",                id: "e_rc",  key: "rc"             },
              { label: "NIF",                   id: "e_nif", key: "nif"            },
              { label: "NIS",                   id: "e_nis", key: "nis"            },
              { label: "N° Article",            id: "e_ai",  key: "num_article"    },
              { label: "Adresse",               id: "e_ad",  key: "adresse",        colSpan: 2 },
              { label: "Wilaya",                id: "e_wi",  key: "wilaya"         },
              { label: "Téléphone",             id: "e_te",  key: "telephone"      },
              { label: "Email",                 id: "e_em",  key: "email",          colSpan: 2 },
            ].map(f => (
              <Field
                key={f.id}
                {...f}
                value={emetteur[f.key]}
                onChange={v => setEmetteur(p => ({ ...p, [f.key]: v }))}
              />
            ))}
          </div>
        </div>

        {/* Client — rempli auto */}
        <div style={{ ...S.card, borderColor: clientFilled ? `${C.green}44` : C.border }}>
          <div style={S.sectionLabel}>
            <span>👤</span> Client (auto-rempli depuis Sidjilcom)
            {clientFilled && <span style={{ color: C.green, fontSize: "0.72rem" }}>✓ Données vérifiées</span>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
            {[
              { label: "Raison Sociale",  id: "c_rs",  key: "raison_sociale", colSpan: 2 },
              { label: "N° RC",           id: "c_rc",  key: "rc"             },
              { label: "NIF",              id: "c_nif", key: "nif"            },
              { label: "NIS",              id: "c_nis", key: "nis"            },
              { label: "N° Article",       id: "c_ai",  key: "num_article"    },
              { label: "Adresse",          id: "c_ad",  key: "adresse",        colSpan: 2 },
              { label: "Wilaya",           id: "c_wi",  key: "wilaya"         },
              { label: "Téléphone",        id: "c_te",  key: "telephone"      },
              { label: "Email",            id: "c_em",  key: "email",          colSpan: 2 },
            ].map(f => (
              <Field
                key={f.id}
                {...f}
                value={client[f.key]}
                filled={clientFilled && !!client[f.key]}
                onChange={v => setClient(p => ({ ...p, [f.key]: v }))}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ══ BLOC 3 : Infos Facture ══ */}
      <div style={S.card}>
        <div style={S.sectionLabel}><span>📄</span> Informations Facture</div>
        <div style={S.grid3}>
          <Field label="N° Facture"       id="inv_num"   value={invoice.numero}   onChange={v => setInvoice(p=>({...p,numero:v}))}   placeholder="FAC-2025-001" />
          <Field label="Date d'émission"  id="inv_date"  value={invoice.date}     onChange={v => setInvoice(p=>({...p,date:v}))}     type="date" />
          <Field label="Date d'échéance"  id="inv_due"   value={invoice.echeance} onChange={v => setInvoice(p=>({...p,echeance:v}))} type="date" />
          <div style={S.field}>
            <label style={S.label}>Devise</label>
            <select value={invoice.devise} onChange={e => setInvoice(p=>({...p,devise:e.target.value}))}
              style={{ ...S.input }}>
              {["DZD","EUR","USD","MAD","TND"].map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <Field label="TVA (%)"    id="inv_tva"     value={invoice.tva}    onChange={v => setInvoice(p=>({...p,tva:v}))}    type="number" placeholder="19" />
          <Field label="Remise (%)" id="inv_remise"  value={invoice.remise} onChange={v => setInvoice(p=>({...p,remise:v}))} type="number" placeholder="0" />
        </div>
      </div>

      {/* ══ BLOC 4 : Lignes ══ */}
      <div style={S.card}>
        <div style={S.sectionLabel}><span>📦</span> Lignes de Facturation</div>

        {/* En-têtes */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "3fr 1fr 1.2fr 1.2fr 1fr auto",
          gap: "0.5rem",
          paddingBottom: "0.5rem",
          borderBottom: `1px solid ${C.border}`,
          fontSize: "0.68rem",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          color: C.muted,
          fontFamily: "'DM Mono', monospace",
        }}>
          <span>Description</span><span>Qté</span><span>Unité</span><span>Prix U.</span>
          <span style={{ textAlign: "right" }}>Total</span><span></span>
        </div>

        {lines.map(ln => (
          <InvoiceLine
            key={ln.id}
            line={ln}
            onChange={(k, v) => updateLine(ln.id, k, v)}
            onDelete={() => deleteLine(ln.id)}
          />
        ))}

        <button onClick={addLine} style={{
          ...S.btn, ...S.btnGhost,
          marginTop: "0.75rem",
          border: `1px dashed ${C.border}`,
          fontSize: "0.82rem",
        }}>
          + Ajouter une ligne
        </button>

        {/* Totaux */}
        <div style={{
          marginTop: "1.5rem",
          marginLeft: "auto",
          width: "380px",
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: "10px",
          padding: "1rem 1.25rem",
        }}>
          {[
            { label: "Sous-total HT",     val: fmt(subTotal) },
            ...(remise > 0 ? [{ label: `Remise (${invoice.remise}%)`, val: `- ${fmt(remise)}` }] : []),
            { label: "Base taxable",      val: fmt(base) },
            { label: `TVA (${invoice.tva}%)`, val: fmt(tvaAmt) },
          ].map(r => (
            <div key={r.label} style={{
              display: "flex", justifyContent: "space-between",
              padding: "0.3rem 0", fontSize: "0.85rem", color: C.dim,
              borderBottom: `1px solid ${C.border}`,
            }}>
              <span>{r.label}</span>
              <span style={{ fontFamily: "'DM Mono', monospace" }}>{r.val} {curr}</span>
            </div>
          ))}
          <div style={{
            display: "flex", justifyContent: "space-between",
            padding: "0.65rem 0 0", fontSize: "1rem", fontWeight: 700, color: C.text,
          }}>
            <span>TOTAL TTC</span>
            <span style={{ fontFamily: "'DM Mono', monospace", color: C.accent, fontSize: "1.15rem" }}>
              {fmt(total)} {curr}
            </span>
          </div>
        </div>
      </div>

      {/* ══ BLOC 5 : Notes ══ */}
      <div style={S.card}>
        <div style={S.sectionLabel}><span>📝</span> Notes & Conditions de paiement</div>
        <textarea
          value={invoice.notes}
          onChange={e => setInvoice(p => ({ ...p, notes: e.target.value }))}
          rows={3}
          style={{ ...S.input, resize: "vertical", lineHeight: "1.6" }}
          placeholder="Modalités, RIB, conditions..."
        />
      </div>

      {/* ══ Actions ══ */}
      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
        <button style={{ ...S.btn, ...S.btnGhost }}>Enregistrer brouillon</button>
        <button style={{ ...S.btn, ...S.btnAccent }}>↓ Générer PDF</button>
      </div>

      {/* ── Note développeur ── */}
      <div style={{
        marginTop: "2rem",
        background: "rgba(212,168,67,0.06)",
        border: `1px solid rgba(212,168,67,0.2)`,
        borderRadius: "10px",
        padding: "1rem 1.25rem",
        fontSize: "0.78rem",
        color: C.muted,
        lineHeight: "1.7",
      }}>
        <strong style={{ color: C.accent }}>⚙️ Note d'intégration :</strong>
        {" "}Le bouton "Vérifier & Remplir" envoie une requête GET à{" "}
        <code style={{ color: C.accentLt, fontFamily: "'DM Mono', monospace" }}>
          {apiBaseUrl}/api/rc/lookup?rc=…
        </code>
        {" "}— votre backend Python (sidjilcom_scraper.py) se connecte à Sidjilcom avec votre
        abonnement et renvoie un JSON. Passez la prop{" "}
        <code style={{ color: C.accentLt }}>apiBaseUrl</code> pour pointer vers votre serveur en production.
      </div>
    </div>
  );
}
