// ─── Number to French words ──────────────────────────────────────────────────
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

export function numberToFrench(num) {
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

// ─── Storage ─────────────────────────────────────────────────────────────────
export const CLIENTS_KEY = "feedfacture_clients_v1";
export const INVOICES_KEY = "feedfacture_invoices_v1";

export function loadClients() {
    try { return JSON.parse(localStorage.getItem(CLIENTS_KEY)) || []; } catch { return []; }
}
export function saveClients(c) { localStorage.setItem(CLIENTS_KEY, JSON.stringify(c)); }
export function loadInvoices() {
    try { return JSON.parse(localStorage.getItem(INVOICES_KEY)) || []; } catch { return []; }
}
export function saveInvoices(i) { localStorage.setItem(INVOICES_KEY, JSON.stringify(i)); }

// ─── Formatting ──────────────────────────────────────────────────────────────
export const fmt = (n) =>
    Number(n).toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Constants ───────────────────────────────────────────────────────────────
export const INITIAL_CLIENTS = [
    { id: "c1", nom: "SARL MERAD", adresse: "Oran, Algérie", activite: "Fabrication d'aliments pour animaux", nif: "", nis: "", rc: "", ai: "" },
    { id: "c2", nom: "ENNADJAH", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c3", nom: "BENDAHMANE", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c4", nom: "DAHRA", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c5", nom: "AVIBER", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c6", nom: "saadi ahmed", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c7", nom: "SARL ALF OUASSAT", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
    { id: "c8", nom: "Bendenoun", adresse: "", activite: "", nif: "", nis: "", rc: "", ai: "" },
];

export const SELLER = {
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

export const INITIAL_PRODUCTS = [
    { id: "p1", designation: "PHOSPHATE MONOCALCIQUE (MCP) MFI", prixHT: 12000.00 },
    { id: "p2", designation: "MÉTHIONINE", prixHT: 850.00 },
    { id: "p3", designation: "LYSINE", prixHT: 320.00 },
    { id: "p4", designation: "CHLORURE DE CHOLINE", prixHT: 250.00 },
    { id: "p5", designation: "VITAMINE PRÉMÉLANGE", prixHT: 4500.00 },
];

export const PRODUCTS_KEY = "feedfacture_products_v1";

export function loadProducts() {
    try { return JSON.parse(localStorage.getItem(PRODUCTS_KEY)) || []; } catch { return []; }
}
export function saveProducts(p) { localStorage.setItem(PRODUCTS_KEY, JSON.stringify(p)); }

export const SELLER_KEY = "feedfacture_seller_v1";

export function loadSeller() {
    try { return JSON.parse(localStorage.getItem(SELLER_KEY)) || SELLER; } catch { return SELLER; }
}
export function saveSeller(s) { localStorage.setItem(SELLER_KEY, JSON.stringify(s)); }

// ─── Load clients from public file ───────────────────────────────────────────
export async function loadClientsFromPublic() {
    try {
        const response = await fetch('/clients.json');
        if (!response.ok) throw new Error('Failed to load clients');
        const data = await response.json();
        return data.clients || [];
    } catch (error) {
        console.warn('Could not load clients from public file:', error);
        return [];
    }
}

export const RC_API_BASE =
    import.meta.env.VITE_RC_API_BASE ||
    `${window.location.protocol}//${window.location.hostname}:5000`;

export function makeId(prefix = "id") {
    if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
        return `${prefix}_${globalThis.crypto.randomUUID()}`;
    }
    return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;
}
export function getNextInvoiceNumber(invoices) {
    const currentYear = new Date().getFullYear();
    const yearSuffix = `/${currentYear}`;

    // Filter invoices for current year
    const yearInvoices = invoices.filter(inv => inv.numero && inv.numero.endsWith(yearSuffix));

    if (yearInvoices.length === 0) return `0001${yearSuffix}`;

    // Extract max number
    const maxNum = yearInvoices.reduce((max, inv) => {
        const parts = inv.numero.split("/");
        const num = parseInt(parts[0], 10);
        return !isNaN(num) && num > max ? num : max;
    }, 0);

    return `${String(maxNum + 1).padStart(4, "0")}${yearSuffix}`;
}
