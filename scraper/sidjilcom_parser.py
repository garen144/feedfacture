import re
import logging
from typing import Dict, Any, List
from bs4 import BeautifulSoup

logger = logging.getLogger("sidjilcom_parser")

# ── Helpers ───────────────────────────────────────────────────────────────────

def _soup(html: str) -> BeautifulSoup:
    return BeautifulSoup(html, "html.parser")

def _parse_status(etat_text: str) -> str:
    """Normalise le texte de l'état CNRC."""
    t = etat_text.lower().strip()
    if "non conforme" in t: return "Non conforme"
    if "conforme" in t: return "Conforme"
    if "radi" in t: return "Radié"
    if "réimat" in t or "reimat" in t: return "Non réimatriculé"
    return etat_text.strip()

# ── Extraction des Résultats de Recherche ─────────────────────────────────────

def parse_results_table(html: str, base_url: str) -> List[Dict[str, Any]]:
    """
    Parse la table de résultats Liferay.
    Retourne une liste de dicts contenant les infos de base et l'id_commercant.
    """
    soup = _soup(html)
    table = soup.find("table", class_=re.compile(r"table-bordered|rclist", re.I))
    if not table:
        table = soup.find("table")
        if not table: return []

    thead = table.find("thead")
    if thead:
        headers = [re.sub(r'\s+', ' ', th.get_text(strip=True)) for th in thead.find_all("th")]
        tbody = table.find("tbody", class_="table-data") or table.find("tbody")
        rows = tbody.find_all("tr") if tbody else table.find_all("tr")[1:]
    else:
        all_rows = table.find_all("tr")
        if len(all_rows) < 2: return []
        headers = [re.sub(r'\s+', ' ', td.get_text(strip=True)) for td in all_rows[0].find_all(["th", "td"])]
        rows = all_rows[1:]

    results = []
    for tr in rows:
        cells = tr.find_all("td")
        if not cells: continue

        row: Dict[str, Any] = {}
        for i, td in enumerate(cells):
            key = headers[i] if i < len(headers) else f"col_{i}"
            row[key] = td.get_text(strip=True)

            # Chercher le lien complet (si existant)
            a = td.find("a", href=True)
            if a:
                href = a["href"]
                if href.startswith("/"): href = base_url + href
                row["detail_url"] = href

            # JS event trigger pour récupérer l'ID interne
            for el in td.find_all(True, onclick=True):
                onclick = el.get("onclick", "")
                m = re.search(r"get_details?(?:pm|pp|PM|PP)?\s*\(\s*['\\\"]([^'\\\"]+)['\\\"]", onclick, re.IGNORECASE)
                if m:
                    row["id_commercant"] = m.group(1)

        results.append(row)
    return results


# ── Extraction des Détails (Fragment JSP) ───────────────────────────────────

def parse_detail_fragment(html_frag: str) -> Dict[str, str]:
    """
    Analyse le fragment HTML renvoyé par Liferay (detailPM.jsp ou detailsPP.jsp)
    pour extraire NIF, NIS, Activités, Adresse, etc. Gère le markup PP et PM.
    """
    soup = _soup(html_frag)
    details: Dict[str, str] = {}

    # 1. Structure ligne standard : div.row > <label>Clef</label> : <label>Valeur</label>
    for row in soup.find_all("div", class_="row"):
        labels = row.find_all("label")
        if len(labels) >= 2:
            lbl = labels[0].get_text(strip=True).replace(":", "").strip()
            val = labels[1].get_text(strip=True)
            # Concatener si on trouve un 3è label (ex: prénom dans une autre balise)
            for extra in labels[2:]:
                val += " " + extra.get_text(strip=True)
            details[lbl] = val.strip()

        # Alternative: Label avec contenu direct sans sous-label (plus rare)
        elif len(labels) == 1:
            lbl_tag = labels[0]
            val_tag = lbl_tag.find_next_sibling(["span", "div"])
            if val_tag:
                details[lbl_tag.get_text(strip=True).replace(":", "").strip()] = val_tag.get_text(strip=True)

    # 2. Tableaux verticaux (tréquents chez PM)
    for row in soup.find_all("div", class_="row"):
        cols = row.find_all("div", class_=re.compile(r"col-md-"))
        for i in range(len(cols) - 1):
            lbl_tag = cols[i].find("label")
            if lbl_tag and "text-right" in cols[i].get("class", []):
                key = lbl_tag.get_text(strip=True).replace(":", "").strip()
                val_tag = cols[i+1].find(["label", "span", "div"])
                if val_tag:
                    details[key] = val_tag.get_text(strip=True)

    # 3. Structure Tableau d'Activités PM
    activities = []
    # Parfois l'activité est dans un tableau structuré (les 2 dernières colonnes)
    act_tables = soup.find_all("table", class_=re.compile(r"table-bordered"))
    for t in act_tables:
        header = t.find("th")
        if header and "nomenclatures" in header.get_text(strip=True).lower():
            act_rows = t.find_all("tr")[1:] # Skip header
            for ar in act_rows:
                tds = ar.find_all("td")
                if len(tds) >= 2:
                    code = tds[-2].get_text(strip=True)
                    desc = tds[-1].get_text(strip=True)
                    if code and desc:
                        activities.append(f"{code} - {desc}")

    if activities:
        details["Activites_Tab"] = " | ".join(activities)

    return details


# ── Mapping Clés Brutes ───────────────────────────────────────────────────────

def map_raw_details(raw_details: Dict[str, str]) -> Dict[str, str]:
    """
    Traduit le dictionnaire brut de Liferay vers notre format clair unifié.
    Supporte les labels arabes et français en tenant compte du flou.
    """
    out: Dict[str, str] = {
        "nif": "",
        "nis": "",
        "num_article": "",
        "adresse": "",
        "activites": "",
        "date_immat": "",
    }
    
    # Matching exact / partiel sur les clés renvoyées
    for lbl, val in raw_details.items():
        if not val:
            continue
            
        lbl_lower = lbl.lower()
        
        # NIF
        if "nif" in lbl_lower:
            out["nif"] = val
        elif "التعريف الضريبي" in lbl_lower and not out.get("nif"):
            out["nif"] = val
            
        # NIS
        elif "nis" in lbl_lower:
            out["nis"] = val
        elif "التعريف الإحصائي" in lbl_lower and not out.get("nis"):
            out["nis"] = val
            
        # Article
        elif "article" in lbl_lower:
            out["num_article"] = val
        elif ("مادة الضرائب" in lbl_lower or "لضريبي" in lbl_lower) and not out.get("num_article"):
            if "نظام التعريف الضريبي" not in lbl_lower:
                out["num_article"] = val
                
        # Adresse (Stricte: ne pas matcher si contient 'nom', 'dénomination', etc. pour éviter confusion avec en-têtes mixtes)
        elif ("adresse" in lbl_lower or "العنوان" in lbl_lower) and not any(x in lbl_lower for x in ["dénomination", "raison", "nom", "تسمية", "إسم"]):
            if "adresse" in lbl_lower:
                out["adresse"] = val
            elif not out.get("adresse"):
                out["adresse"] = val
            
        # Date
        elif "date d'inscription" in lbl_lower:
            out["date_immat"] = val
        elif ("تاريخ القيد" in lbl_lower or "تاريخ التسجيل" in lbl_lower) and not out.get("date_immat"):
            out["date_immat"] = val
        # Activités (Champs texte)
        elif "activité" in lbl_lower or "activite" in lbl_lower or "النشاطات" in lbl_lower or "النشاط" in lbl_lower:
            if not out["activites"]:
                out["activites"] = val
            else:
                out["activites"] += " | " + val

    # Si on a trouvé des activités via la table (très structurées), on préfère la table
    if raw_details.get("Activites_Tab"):
        out["activites"] = raw_details["Activites_Tab"]

    return {k: v for k, v in out.items() if v}
