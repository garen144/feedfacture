import { useState, useEffect, useRef } from "react";
import { makeId } from "../utils";

// ─── UTILITY: Number to French words ─────────────────────────────────────────
const units = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const tens = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];

function belowHundred(n) {
  if (n < 20) return units[n];
  const t = Math.floor(n / 10), u = n % 10;
  if (t === 7) return u === 1 ? "soixante et onze" : `soixante-${units[10 + u]}`;
  if (t === 9) return u === 0 ? "quatre-vingts" : `quatre-vingt-${units[u]}`;
  if (u === 0) return tens[t] + (t === 8 ? "s" : "");
  if (u === 1 && t !== 8) return `${tens[t]} et un`;
  return `${tens[t]}-${units[u]}`;
}

function belowThousand(n) {
  if (n < 100) return belowHundred(n);
  const h = Math.floor(n / 100), r = n % 100;
  if (h === 1) return r === 0 ? "cent" : `cent ${belowHundred(r)}`;
  return r === 0 ? `${units[h]} cents` : `${units[h]} cent ${belowHundred(r)}`;
}

function numberToFrench(num) {
  if (num === 0) return "zéro";
  if (num < 0) return `moins ${numberToFrench(-num)}`;
  const intPart = Math.floor(num);
  const decPart = Math.round((num - intPart) * 100);
  let result = "";
  if (intPart >= 1000000) {
    const m = Math.floor(intPart / 1000000);
    result += (m === 1 ? "un million" : `${belowThousand(m)} millions`);
    if (intPart % 1000000 > 0) result += " ";
  }
  const rem = intPart % 1000000;
  if (rem >= 1000) {
    const k = Math.floor(rem / 1000);
    result += (k === 1 ? "mille" : `${belowThousand(k)} mille`);
    if (rem % 1000 > 0) result += " ";
  }
  if (rem % 1000 > 0) result += belowThousand(rem % 1000);
  if (decPart > 0) result += ` virgule ${belowHundred(decPart)}`;
  return result.trim();
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --ink: #1a1410;
    --ink-soft: #3d3530;
    --ink-muted: #7a6e68;
    --cream: #faf7f2;
    --cream-deep: #f2ede4;
    --gold: #b8922e;
    --gold-light: #d4af5a;
    --gold-pale: #f5edd8;
    --line: #e0d8cc;
    --success: #3a7d5a;
    --danger: #b54040;
    --radius: 4px;
    --shadow: 0 2px 20px rgba(26,20,16,.08), 0 1px 4px rgba(26,20,16,.04);
    --shadow-lg: 0 8px 40px rgba(26,20,16,.14);
  }

  body {
    font-family: 'DM Sans', sans-serif;
    background: var(--cream);
    color: var(--ink);
    font-size: 14px;
    line-height: 1.6;
    min-height: 100vh;
  }

  h1,h2,h3,h4 { font-family: 'Cormorant Garamond', serif; font-weight: 600; }

  button { cursor: pointer; border: none; outline: none; font-family: inherit; }

  input, select, textarea {
    font-family: inherit;
    font-size: 14px;
    outline: none;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 8px 12px;
    background: #fff;
    color: var(--ink);
    transition: border-color .2s;
    width: 100%;
  }
  input:focus, select:focus, textarea:focus { border-color: var(--gold); }
  input::placeholder { color: var(--ink-muted); }

  /* ── App Shell ── */
  .app { display: flex; min-height: 100vh; }

  .sidebar {
    width: 240px;
    min-height: 100vh;
    background: var(--ink);
    display: flex;
    flex-direction: column;
    padding: 0;
    position: fixed;
    top: 0; left: 0; bottom: 0;
    z-index: 100;
  }

  .sidebar-logo {
    padding: 28px 24px 20px;
    border-bottom: 1px solid rgba(255,255,255,.1);
  }
  .sidebar-logo h1 { color: var(--gold-light); font-size: 22px; letter-spacing: .5px; }
  .sidebar-logo p { color: rgba(255,255,255,.4); font-size: 11px; margin-top: 2px; font-family: 'DM Sans'; }

  .sidebar-nav { flex: 1; padding: 16px 0; }
  .nav-item {
    display: flex; align-items: center; gap: 12px;
    padding: 11px 24px;
    color: rgba(255,255,255,.55);
    font-size: 13.5px; font-weight: 400;
    cursor: pointer;
    transition: all .15s;
    border-left: 3px solid transparent;
  }
  .nav-item:hover { color: #fff; background: rgba(255,255,255,.05); }
  .nav-item.active { color: var(--gold-light); border-left-color: var(--gold-light); background: rgba(184,146,46,.08); }
  .nav-item svg { opacity: .7; flex-shrink: 0; }
  .nav-item.active svg { opacity: 1; }

  .sidebar-footer {
    padding: 16px 24px;
    border-top: 1px solid rgba(255,255,255,.1);
    color: rgba(255,255,255,.3);
    font-size: 11px;
  }

  .main-content {
    margin-left: 240px;
    flex: 1;
    padding: 36px 40px;
    min-height: 100vh;
  }

  /* ── Page Header ── */
  .page-header {
    display: flex; align-items: flex-end; justify-content: space-between;
    margin-bottom: 32px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--line);
  }
  .page-header h2 { font-size: 32px; color: var(--ink); }
  .page-header p { color: var(--ink-muted); font-size: 13px; margin-top: 2px; }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 9px 18px; border-radius: var(--radius);
    font-size: 13.5px; font-weight: 500;
    transition: all .15s;
  }
  .btn-primary {
    background: var(--gold);
    color: #fff;
  }
  .btn-primary:hover { background: #a07a22; }

  .btn-secondary {
    background: #fff;
    color: var(--ink-soft);
    border: 1px solid var(--line);
  }
  .btn-secondary:hover { background: var(--cream-deep); border-color: #ccc; }

  .btn-danger {
    background: transparent;
    color: var(--danger);
    border: 1px solid #e8c0c0;
  }
  .btn-danger:hover { background: #fdf0f0; }

  .btn-ghost {
    background: transparent;
    color: var(--ink-muted);
    padding: 6px 10px;
  }
  .btn-ghost:hover { color: var(--ink); }

  .btn-sm { padding: 6px 12px; font-size: 12.5px; }

  /* ── Cards ── */
  .card {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: var(--shadow);
  }
  .card-header {
    padding: 18px 22px 14px;
    border-bottom: 1px solid var(--line);
    display: flex; align-items: center; justify-content: space-between;
  }
  .card-header h3 { font-size: 18px; }
  .card-body { padding: 22px; }

  /* ── Dashboard ── */
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
    margin-bottom: 32px;
  }
  .stat-card {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 20px 22px;
    box-shadow: var(--shadow);
  }
  .stat-card .label { font-size: 11.5px; text-transform: uppercase; letter-spacing: .8px; color: var(--ink-muted); font-weight: 500; }
  .stat-card .value { font-family: 'Cormorant Garamond'; font-size: 28px; font-weight: 600; color: var(--ink); margin: 6px 0 0; }
  .stat-card .sub { font-size: 12px; color: var(--ink-muted); margin-top: 2px; }
  .stat-card.gold-accent { border-left: 3px solid var(--gold); }

  .invoice-table { width: 100%; border-collapse: collapse; }
  .invoice-table th {
    text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .7px;
    color: var(--ink-muted); font-family: 'DM Sans'; font-weight: 500;
    padding: 10px 16px; background: var(--cream);
    border-bottom: 1px solid var(--line);
  }
  .invoice-table td { padding: 13px 16px; border-bottom: 1px solid var(--cream-deep); font-size: 13.5px; }
  .invoice-table tr:last-child td { border-bottom: none; }
  .invoice-table tr:hover td { background: var(--cream); cursor: pointer; }
  .badge {
    display: inline-block; padding: 2px 9px; border-radius: 20px;
    font-size: 11px; font-weight: 500;
  }
  .badge-ok { background: #e8f5ee; color: #2d7a52; }
  .badge-new { background: var(--gold-pale); color: #8a6010; }

  /* ── Client Form ── */
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .form-group { display: flex; flex-direction: column; gap: 5px; }
  .form-group.full { grid-column: 1/-1; }
  .form-group label { font-size: 12px; font-weight: 500; color: var(--ink-soft); text-transform: uppercase; letter-spacing: .5px; }
  .form-divider { grid-column: 1/-1; height: 1px; background: var(--line); margin: 8px 0; }

  .client-list { display: flex; flex-direction: column; gap: 10px; margin-top: 24px; }
  .client-card-item {
    background: #fff; border: 1px solid var(--line);
    border-radius: 5px; padding: 14px 18px;
    display: flex; align-items: center; justify-content: space-between;
    transition: box-shadow .15s;
  }
  .client-card-item:hover { box-shadow: var(--shadow); }
  .client-card-item h4 { font-size: 15px; margin-bottom: 2px; }
  .client-card-item p { font-size: 12px; color: var(--ink-muted); }

  /* ── Invoice Generator ── */
  .invoice-line {
    display: grid;
    grid-template-columns: 40px 1fr 100px 130px 140px 36px;
    gap: 8px; align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid var(--cream-deep);
  }
  .invoice-line.header {
    font-size: 11px; text-transform: uppercase; letter-spacing: .6px;
    color: var(--ink-muted); font-weight: 500; padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .invoice-line input { padding: 7px 10px; }
  .invoice-line .line-num { text-align: center; color: var(--ink-muted); font-size: 13px; }
  .invoice-line .line-total { font-weight: 500; text-align: right; padding-right: 4px; color: var(--ink-soft); }

  .totals-section {
    background: var(--cream);
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 18px 22px;
    min-width: 300px;
    align-self: flex-end;
  }
  .total-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; font-size: 14px; }
  .total-row.ht { border-bottom: 1px solid var(--line); padding-bottom: 10px; margin-bottom: 4px; }
  .total-row.ttc {
    font-size: 17px; font-weight: 600;
    border-top: 2px solid var(--ink);
    margin-top: 8px; padding-top: 10px;
    color: var(--ink);
  }
  .total-row .lbl { color: var(--ink-muted); }
  .total-row .val { font-family: 'DM Sans'; font-weight: 500; }
  .total-row.ttc .val { font-family: 'Cormorant Garamond'; font-size: 22px; font-weight: 600; color: var(--gold); }

  .arrete-box {
    margin-top: 20px;
    background: var(--gold-pale);
    border: 1px solid #e0c882;
    border-radius: 5px;
    padding: 14px 18px;
  }
  .arrete-box .label { font-size: 11px; color: var(--gold); text-transform: uppercase; letter-spacing: .7px; font-weight: 600; margin-bottom: 4px; }
  .arrete-box .text { font-family: 'Cormorant Garamond'; font-style: italic; font-size: 15px; color: var(--ink-soft); line-height: 1.5; }

  /* ── Invoice Preview (Print) ── */
  .preview-wrapper {
    background: #777; padding: 30px;
    min-height: 100vh;
  }
  .invoice-doc {
    background: #fff;
    width: 794px;
    margin: 0 auto;
    padding: 48px 52px;
    box-shadow: 0 4px 40px rgba(0,0,0,.3);
    min-height: 1123px;
    display: flex;
    flex-direction: column;
    font-family: 'DM Sans', sans-serif;
    font-size: 12px;
    color: #111;
  }
  .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 36px;
    padding-bottom: 24px;
    border-bottom: 2px solid #1a1410;
  }
  .doc-company h1 { font-family: 'Cormorant Garamond'; font-size: 28px; font-weight: 600; color: #1a1410; }
  .doc-company p { font-size: 10px; color: #555; margin-top: 2px; line-height: 1.7; }
  .doc-invoice-info { text-align: right; }
  .doc-invoice-info h2 { font-family: 'Cormorant Garamond'; font-size: 22px; font-weight: 600; color: #b8922e; letter-spacing: 2px; }
  .doc-invoice-info table { margin-top: 8px; font-size: 11px; text-align: right; }
  .doc-invoice-info td { padding: 1px 0 1px 20px; color: #333; }
  .doc-invoice-info td:first-child { color: #777; }

  .doc-client-section {
    background: #f9f6f1;
    border: 1px solid #e0d8cc;
    border-radius: 4px;
    padding: 14px 18px;
    margin-bottom: 28px;
  }
  .doc-client-section h4 { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #b8922e; font-family: 'DM Sans'; font-weight: 600; margin-bottom: 8px; }
  .doc-client-name { font-family: 'Cormorant Garamond'; font-size: 18px; font-weight: 600; }
  .doc-client-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 8px; font-size: 10.5px; color: #555; }
  .doc-client-meta span strong { color: #333; }

  .doc-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  .doc-table th {
    background: #1a1410; color: #fff;
    font-family: 'DM Sans'; font-size: 10px;
    text-transform: uppercase; letter-spacing: .8px;
    padding: 8px 12px; text-align: left;
    font-weight: 500;
  }
  .doc-table th:last-child, .doc-table th:nth-last-child(2), .doc-table th:nth-last-child(3) { text-align: right; }
  .doc-table td { padding: 10px 12px; font-size: 12px; border-bottom: 1px solid #f0ebe3; }
  .doc-table td:last-child, .doc-table td:nth-last-child(2), .doc-table td:nth-last-child(3) { text-align: right; }
  .doc-table tr:nth-child(even) td { background: #faf7f2; }

  .doc-totals {
    display: flex; justify-content: flex-end;
    margin-bottom: 24px;
  }
  .doc-totals-box { min-width: 280px; }
  .doc-total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
  .doc-total-row.ht-row { border-bottom: 1px solid #e0d8cc; padding-bottom: 8px; margin-bottom: 4px; }
  .doc-total-row.ttc-row {
    font-size: 14px; font-weight: 700;
    border-top: 2px solid #1a1410;
    margin-top: 6px; padding-top: 8px;
  }
  .doc-total-row .lbl { color: #555; }
  .doc-total-row .val { font-weight: 600; }
  .doc-total-row.ttc-row .val { color: #b8922e; }

  .doc-arrete {
    background: #fdf9f0;
    border: 1px solid #e0c882;
    border-radius: 4px;
    padding: 12px 16px;
    margin-bottom: 24px;
    font-size: 11px;
  }
  .doc-arrete .top-label { font-size: 9.5px; text-transform: uppercase; letter-spacing: .8px; color: #b8922e; font-weight: 600; margin-bottom: 4px; }
  .doc-arrete .words { font-family: 'Cormorant Garamond'; font-style: italic; font-size: 13px; }

  .doc-footer {
    margin-top: auto;
    padding-top: 20px;
    border-top: 1px solid #e0d8cc;
    font-size: 9.5px;
    color: #777;
    text-align: center;
    line-height: 1.8;
  }
  .doc-merci { text-align: center; font-family: 'Cormorant Garamond'; font-style: italic; font-size: 16px; color: #b8922e; margin-top: 16px; }

  /* ── Autocomplete ── */
  .autocomplete-wrap { position: relative; }
  .autocomplete-list {
    position: absolute; top: calc(100% + 4px); left: 0; right: 0;
    background: #fff; border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);
    z-index: 200; max-height: 220px; overflow-y: auto;
  }
  .autocomplete-item { padding: 10px 14px; cursor: pointer; font-size: 13.5px; }
  .autocomplete-item:hover { background: var(--cream); }
  .autocomplete-item .sub { font-size: 11px; color: var(--ink-muted); }

  /* ── Print ── */
  @media print {
    .sidebar, .main-content > *:not(.print-area), .preview-controls { display: none !important; }
    .preview-wrapper { background: none; padding: 0; }
    .invoice-doc { box-shadow: none; width: 100%; margin: 0; }
    body { background: #fff; }
    .main-content { margin: 0; padding: 0; }
  }

  .empty-state { text-align: center; padding: 60px 20px; color: var(--ink-muted); }
  .empty-state svg { margin-bottom: 16px; opacity: .3; }
  .empty-state p { font-size: 15px; }

  .modal-overlay {
    position: fixed; inset: 0;
    background: rgba(26,20,16,.5);
    display: flex; align-items: center; justify-content: center;
    z-index: 1000; padding: 20px;
  }
  .modal {
    background: #fff; border-radius: 8px;
    box-shadow: var(--shadow-lg);
    width: 100%; max-width: 600px;
    max-height: 90vh; overflow-y: auto;
  }
  .modal-header {
    padding: 20px 24px 16px;
    border-bottom: 1px solid var(--line);
    display: flex; justify-content: space-between; align-items: center;
  }
  .modal-header h3 { font-size: 20px; }
  .modal-body { padding: 24px; }
  .modal-footer { padding: 16px 24px; border-top: 1px solid var(--line); display: flex; gap: 10px; justify-content: flex-end; }

  .tag { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 3px; font-size: 11px; background: var(--cream-deep); color: var(--ink-muted); }
`;

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 16 }) => {
  const icons = {
    dashboard: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    clients: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    invoice: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    eye: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    print: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    back: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  };
  return icons[name] || null;
};

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const CLIENTS_KEY = "feedfacture_clients_v1";
const INVOICES_KEY = "feedfacture_invoices_v1";

function loadClients() {
  try { return JSON.parse(localStorage.getItem(CLIENTS_KEY)) || []; } catch { return []; }
}
function saveClients(c) { localStorage.setItem(CLIENTS_KEY, JSON.stringify(c)); }
function loadInvoices() {
  try { return JSON.parse(localStorage.getItem(INVOICES_KEY)) || []; } catch { return []; }
}
function saveInvoices(i) { localStorage.setItem(INVOICES_KEY, JSON.stringify(i)); }

// ─── INITIAL DATA pre-populated from Excel ───────────────────────────────────
const INITIAL_CLIENTS = [
  { id: "c1", nom: "SARL MERAD", adresse: "Oran, Algérie", nif: "", nis: "", rc: "", ai: "" },
  { id: "c2", nom: "ENNADJAH", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c3", nom: "BENDAHMANE", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c4", nom: "DAHRA", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c5", nom: "AVIBER", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c6", nom: "saadi ahmed", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c7", nom: "SARL ALF OUASSAT", adresse: "", nif: "", nis: "", rc: "", ai: "" },
  { id: "c8", nom: "Bendenoun", adresse: "", nif: "", nis: "", rc: "", ai: "" },
];

// ─── SELLER INFO ──────────────────────────────────────────────────────────────
const SELLER = {
  nom: "LAZREG FEED",
  adresse: "Wilaya d'Oran, Algérie",
  tel: "027448716",
  fax: "027448716",
  nif: "002302090749021",
  nis: "002302090002373",
  rc: "02/00 - 0907490 B 23",
  ai: "02090072703",
  capital: "100'000'000 DA",
};

const fmt = (n) =>
  Number(n).toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Dashboard({ invoices, clients, onNewInvoice, onViewInvoice }) {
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
          <div className="value">{fmt(totalHT)} <span style={{fontSize:14}}>DZD</span></div>
          <div className="sub">Hors taxes</div>
        </div>
        <div className="stat-card gold-accent">
          <div className="label">Montant TTC Total</div>
          <div className="value">{fmt(total)} <span style={{fontSize:14}}>DZD</span></div>
          <div className="sub">Toutes taxes comprises</div>
        </div>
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
                  <td><strong style={{color:"var(--gold)"}}>{fmt(inv.totalTTC)} DZD</strong></td>
                  <td onClick={e => e.stopPropagation()}>
                    <button className="btn btn-ghost btn-sm" onClick={() => onViewInvoice(inv)} title="Voir">
                      <Icon name="eye" size={14} />
                    </button>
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

// ─── Client Manager ───────────────────────────────────────────────────────────
function ClientManager({ clients, onSave, onDelete }) {
  const empty = { id: "", nom: "", adresse: "", nif: "", nis: "", rc: "", ai: "" };
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const openNew = () => { setForm({ ...empty, id: Date.now().toString() }); setEditing(false); setShowModal(true); };
  const openEdit = (c) => { setForm({ ...c }); setEditing(true); setShowModal(true); };
  const handleSave = () => {
    if (!form.nom.trim()) return alert("Le nom est obligatoire.");
    onSave(form, editing);
    setShowModal(false);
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
                <p>{[c.adresse, c.nif && `NIF: ${c.nif}`, c.nis && `NIS: ${c.nis}`].filter(Boolean).join(" · ") || "Aucune information supplémentaire"}</p>
              </div>
              <div style={{display:"flex", gap:8}}>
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
                <div className="form-divider" />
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
    </div>
  );
}

// ─── Invoice Generator ────────────────────────────────────────────────────────
function InvoiceGenerator({ clients, invoices, onSave }) {
  const newLine = () => ({ id: makeId("legacy-line"), code: "PH/M", designation: "PHOSPHATE MONOCALCIQUE (MCP) MFI", qte: "", prixHT: "" });
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [lines, setLines] = useState([newLine()]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [invoiceNum, setInvoiceNum] = useState(() => `FF-${String(invoices.length + 1).padStart(3, "0")}`);

  const suggestions = clients.filter(c => c.nom.toLowerCase().includes(clientSearch.toLowerCase()) && clientSearch);

  const selectClient = (c) => { setSelectedClient(c); setClientSearch(c.nom); setShowSuggestions(false); };

  const updateLine = (id, field, val) => setLines(lines.map(l => l.id === id ? { ...l, [field]: val } : l));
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
    if (!selectedClient) return alert("Veuillez sélectionner un client.");
    const validLines = lines.filter(l => l.designation && parseFloat(l.qte) > 0 && parseFloat(l.prixHT) > 0);
    if (validLines.length === 0) return alert("Ajoutez au moins une ligne de produit valide.");

    const invoice = {
      id: Date.now().toString(),
      numero: invoiceNum,
      date,
      clientId: selectedClient.id,
      clientNom: selectedClient.nom,
      clientData: { ...selectedClient },
      lines: validLines,
      totalHT,
      totalTVA: tva,
      totalTTC,
      enLettres: numberToFrench(totalTTC),
    };
    onSave(invoice);
    setInvoiceNum(`FF-${String(invoices.length + 2).padStart(3, "0")}`);
    setSelectedClient(null);
    setClientSearch("");
    setLines([newLine()]);
    alert("✅ Facture sauvegardée avec succès !");
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Générateur de Facture</h2>
          <p>Créez une nouvelle facture en quelques clics</p>
        </div>
        <div style={{display:"flex",gap:10}}>
          <button className="btn btn-secondary" onClick={handleSave}><Icon name="invoice" size={14}/> Sauvegarder</button>
        </div>
      </div>

      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:20}}>
        <div className="card">
          <div className="card-header"><h3>Informations Facture</h3></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Numéro de Facture</label>
                <input value={invoiceNum} onChange={e => setInvoiceNum(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Client</h3></div>
          <div className="card-body">
            <div className="form-group" style={{marginBottom: 12}}>
              <label>Rechercher un client</label>
              <div className="autocomplete-wrap">
                <input
                  value={clientSearch}
                  onChange={e => { setClientSearch(e.target.value); setShowSuggestions(true); setSelectedClient(null); }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Tapez le nom du client..."
                />
                {showSuggestions && suggestions.length > 0 && (
                  <div className="autocomplete-list">
                    {suggestions.map(c => (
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
              <div style={{background:"var(--gold-pale)", border:"1px solid #e0c882", borderRadius:4, padding:"10px 14px", fontSize:12}}>
                <strong>{selectedClient.nom}</strong>
                {selectedClient.nif && <div style={{color:"var(--ink-muted)",marginTop:2}}>NIF: {selectedClient.nif}</div>}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{marginBottom:20}}>
        <div className="card-header">
          <h3>Lignes de Produits</h3>
          <button className="btn btn-secondary btn-sm" onClick={addLine}><Icon name="plus" size={13}/> Ajouter ligne</button>
        </div>
        <div className="card-body">
          <div className="invoice-line header">
            <div>N°</div>
            <div>Désignation</div>
            <div>Quantité</div>
            <div>Prix Unit. HT</div>
            <div style={{textAlign:"right"}}>Montant HT</div>
            <div></div>
          </div>
          {lines.map((line, i) => (
            <div className="invoice-line" key={line.id}>
              <div className="line-num">{i + 1}</div>
              <input value={line.designation} onChange={e => updateLine(line.id, "designation", e.target.value)} placeholder="Désignation" />
              <input value={line.qte} onChange={e => updateLine(line.id, "qte", e.target.value)} type="number" min="0" placeholder="Qté" />
              <input value={line.prixHT} onChange={e => updateLine(line.id, "prixHT", e.target.value)} type="number" min="0" placeholder="0.00 DZD" />
              <div className="line-total">{fmt(calcLine(line))} <span style={{fontSize:10, color:"var(--ink-muted)"}}>DZD</span></div>
              <button className="btn btn-ghost" onClick={() => removeLine(line.id)} style={{color:"var(--danger)", padding:"4px"}}>
                <Icon name="x" size={14}/>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div style={{display:"flex", justifyContent:"flex-end", gap:20, alignItems:"flex-start"}}>
        <div className="arrete-box" style={{flex:1}}>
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
    </div>
  );
}

// ─── Invoice Preview ──────────────────────────────────────────────────────────
function InvoicePreview({ invoice, onBack }) {
  const handlePrint = () => window.print();
  const c = invoice.clientData || {};

  return (
    <div>
      <div className="page-header preview-controls" style={{marginBottom:20}}>
        <button className="btn btn-secondary" onClick={onBack}><Icon name="back" size={15}/> Retour</button>
        <button className="btn btn-primary" onClick={handlePrint}><Icon name="print" size={15}/> Imprimer</button>
      </div>

      <div className="preview-wrapper print-area">
        <div className="invoice-doc">
          {/* Header */}
          <div className="doc-header">
            <div className="doc-company">
              <h1>{SELLER.nom}</h1>
              <p>
                {SELLER.adresse}<br/>
                Tél: {SELLER.tel} | Fax: {SELLER.fax}<br/>
                RC: {SELLER.rc} | NIF: {SELLER.nif}<br/>
                AI: {SELLER.ai} | NIS: {SELLER.nis}<br/>
                Capital Social: {SELLER.capital}
              </p>
            </div>
            <div className="doc-invoice-info">
              <h2>FACTURE</h2>
              <table>
                <tbody>
                  <tr><td>Numéro</td><td><strong>{invoice.numero}</strong></td></tr>
                  <tr><td>Date</td><td><strong>{invoice.date}</strong></td></tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Client */}
          <div className="doc-client-section">
            <h4>Facturé à</h4>
            <div className="doc-client-name">{invoice.clientNom}</div>
            {(c.adresse || c.nif || c.nis || c.rc || c.ai) && (
              <div className="doc-client-meta">
                {c.adresse && <span><strong>Adresse:</strong> {c.adresse}</span>}
                {c.nif && <span><strong>NIF:</strong> {c.nif}</span>}
                {c.nis && <span><strong>NIS:</strong> {c.nis}</span>}
                {c.rc && <span><strong>RC:</strong> {c.rc}</span>}
                {c.ai && <span><strong>Art. Imposition:</strong> {c.ai}</span>}
              </div>
            )}
          </div>

          {/* Table */}
          <table className="doc-table">
            <thead>
              <tr>
                <th style={{width:36}}>N°</th>
                <th style={{width:60}}>Code</th>
                <th>Désignation</th>
                <th style={{width:80}}>Qté</th>
                <th style={{width:110}}>Prix Unit. HT</th>
                <th style={{width:120}}>Montant HT</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((l, i) => (
                <tr key={l.id}>
                  <td>{i + 1}</td>
                  <td>{l.code || "PH/M"}</td>
                  <td>{l.designation}</td>
                  <td style={{textAlign:"right"}}>{l.qte}</td>
                  <td style={{textAlign:"right"}}>{fmt(l.prixHT)}</td>
                  <td style={{textAlign:"right"}}><strong>{fmt(parseFloat(l.qte) * parseFloat(l.prixHT))}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="doc-totals">
            <div className="doc-totals-box">
              <div className="doc-total-row ht-row">
                <span className="lbl">Montant HT</span>
                <span className="val">{fmt(invoice.totalHT)} DZD</span>
              </div>
              <div className="doc-total-row">
                <span className="lbl">TVA (19%)</span>
                <span className="val">{fmt(invoice.totalTVA)} DZD</span>
              </div>
              <div className="doc-total-row ttc-row">
                <span className="lbl">Montant TTC</span>
                <span className="val">{fmt(invoice.totalTTC)} DZD</span>
              </div>
            </div>
          </div>

          {/* Arrêtée */}
          <div className="doc-arrete">
            <div className="top-label">Arrêtée la présente facture à la somme de (en DZD) :</div>
            <div className="words">{invoice.enLettres} dinars algériens</div>
          </div>

          {/* Footer */}
          <div className="doc-footer">
            TELE: {SELLER.tel} | FAX: {SELLER.fax}<br/>
            RC N°: {SELLER.rc} | NIF: {SELLER.nif} | AI: {SELLER.ai} | NIS: {SELLER.nis} | Capital: {SELLER.capital}
          </div>
          <div className="doc-merci">Merci de Votre Confiance</div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
function LegacyFeedFactureApp() {
  const [page, setPage] = useState("dashboard");
  const [clients, setClients] = useState(() => {
    const stored = loadClients();
    return stored.length > 0 ? stored : INITIAL_CLIENTS;
  });
  const [invoices, setInvoices] = useState(loadInvoices);
  const [viewingInvoice, setViewingInvoice] = useState(null);

  useEffect(() => { saveClients(clients); }, [clients]);
  useEffect(() => { saveInvoices(invoices); }, [invoices]);

  const handleSaveClient = (client, editing) => {
    if (editing) setClients(clients.map(c => c.id === client.id ? client : c));
    else setClients([...clients, client]);
  };

  const handleDeleteClient = (id) => {
    if (window.confirm("Supprimer ce client ?")) setClients(clients.filter(c => c.id !== id));
  };

  const handleSaveInvoice = (invoice) => setInvoices([...invoices, invoice]);

  const handleViewInvoice = (inv) => { setViewingInvoice(inv); setPage("preview"); };

  if (page === "preview" && viewingInvoice) {
    return (
      <>
        <style>{globalStyle}</style>
        <div className="app">
          <nav className="sidebar">
            <div className="sidebar-logo">
              <h1>FeedFacture</h1>
              <p>LAZREG FEED — Système de Facturation</p>
            </div>
            <div className="sidebar-nav">
              {[
                { key: "dashboard", icon: "dashboard", label: "Tableau de Bord" },
                { key: "clients", icon: "clients", label: "Clients" },
                { key: "generator", icon: "invoice", label: "Nouvelle Facture" },
              ].map(n => (
                <div key={n.key} className={`nav-item ${page === n.key ? "active" : ""}`} onClick={() => { setPage(n.key); setViewingInvoice(null); }}>
                  <Icon name={n.icon} size={16} />{n.label}
                </div>
              ))}
            </div>
            <div className="sidebar-footer">© 2025 LAZREG FEED · v1.0</div>
          </nav>
          <main className="main-content">
            <InvoicePreview invoice={viewingInvoice} onBack={() => { setPage("dashboard"); setViewingInvoice(null); }} />
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{globalStyle}</style>
      <div className="app">
        <nav className="sidebar">
          <div className="sidebar-logo">
            <h1>FeedFacture</h1>
            <p>LAZREG FEED — Système de Facturation</p>
          </div>
          <div className="sidebar-nav">
            {[
              { key: "dashboard", icon: "dashboard", label: "Tableau de Bord" },
              { key: "clients", icon: "clients", label: "Clients" },
              { key: "generator", icon: "invoice", label: "Nouvelle Facture" },
            ].map(n => (
              <div key={n.key} className={`nav-item ${page === n.key ? "active" : ""}`} onClick={() => setPage(n.key)}>
                <Icon name={n.icon} size={16} />{n.label}
              </div>
            ))}
          </div>
          <div className="sidebar-footer">© 2025 LAZREG FEED · v1.0</div>
        </nav>
        <main className="main-content">
          {page === "dashboard" && (
            <Dashboard invoices={invoices} clients={clients} onNewInvoice={() => setPage("generator")} onViewInvoice={handleViewInvoice} />
          )}
          {page === "clients" && (
            <ClientManager clients={clients} onSave={handleSaveClient} onDelete={handleDeleteClient} />
          )}
          {page === "generator" && (
            <InvoiceGenerator clients={clients} invoices={invoices} onSave={handleSaveInvoice} />
          )}
        </main>
      </div>
    </>
  );
}
