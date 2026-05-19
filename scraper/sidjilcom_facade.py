import logging
from typing import Dict, Any

from sidjilcom_session import SidjilcomSession, BASE_URL
from sidjilcom_search import execute_search_post
from sidjilcom_parser import parse_results_table, _parse_status
from sidjilcom_api_client import get_details_by_id, get_secondaires
from sidjilcom_normalizer import parse_rc_number

logger = logging.getLogger("sidjilcom_facade")

class SidjilcomFacade:
    """
    Interface orchestrant la session, la recherche, et l'enrichissement.
    Remplace l'ancienne implémentation monolithique de `scraper_requests.py`.
    """
    def __init__(self):
        self.session_manager = SidjilcomSession()

    def __enter__(self):
        self.session_manager.__enter__()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.session_manager.__exit__(exc_type, exc_val, exc_tb)

    def lookup(self, rc_input: str) -> Dict[str, Any]:
        """
        Recherche un registre de commerce et retourne un dictionnaire consolidé.
        """
        parsed = parse_rc_number(rc_input)
        if not parsed.get("serial"):
            return {
                "rc_original": rc_input,
                "rc_normalise": None,
                "found": False,
                "reason": "invalid_format",
            }
            
        forme = str(parsed.get("forme", "A")).upper()
        is_pm = (forme not in {"A", "C", "D", "P"})

        success, html_body, ptype_label = execute_search_post(self.session_manager, parsed)
        
        if not success:
            reason = html_body if html_body in ("no_results", "login_failed", "error") else "error"
            return {
                "rc_original": rc_input,
                "rc_normalise": parsed.get("clean"),
                "found": False,
                "reason": reason,
            }

        # Parser la table de résultats HTML
        rows = parse_results_table(html_body, BASE_URL)
        if not rows:
            return {
                "rc_original": rc_input,
                "rc_normalise": parsed.get("clean"),
                "found": False,
                "reason": "no_results",
            }

        # On prend le premier résultat
        best_match = rows[0]
        id_commercant = best_match.get("id_commercant")

        # Correspondance de base robuste (recherche de sous-chaînes dans les clés)
        nom, prenom, rs, wilaya, url, etat = None, None, None, None, None, None
        for k, v in best_match.items():
            kl = k.lower()
            if "dénomination" in kl or "raison" in kl or "تسمية" in kl or "عنوان" in kl or "تجاري" in kl: 
                rs = v
            elif "nom" in kl or "لقب" in kl: 
                nom = v
            elif "prénom" in kl or "prenom" in kl or "اسم" in kl or "إسم" in kl: 
                prenom = v
            elif "wilaya" in kl or "ولاية" in kl: 
                wilaya = v
            elif "etat" in kl or "état" in kl or "حالة" in kl: 
                etat = v
            elif "detail_url" == kl: 
                url = v
            
        result = {
            "rc_original": rc_input,
            "rc_normalise": parsed.get("clean"),
            "found": True,
            "type": ptype_label,
            "nom": nom,
            "prenom": prenom,
            "raison_sociale": rs,
            "wilaya": wilaya,
            "status": None,
            "detail_url": url,
        }
        if etat:
            result["status"] = _parse_status(etat)

        # Fetch Detailed info if an internal ID is found
        if id_commercant:
            detailed_info = get_details_by_id(self.session_manager, id_commercant, ptype_label)
            if detailed_info:
                result.update(detailed_info)
                # Ensure structure is consistent
                for k in ["nif", "nis", "num_article", "adresse", "activites", "date_immat"]:
                    if k not in result:
                        result[k] = None

        # Handle secondary establishments for both PM and PP
        # Construct Base NRC without the Wilaya/Branch code suffix (00/02)
        base_nrc = f"{parsed.get('annee', '')}{parsed.get('forme', '')}{str(parsed.get('serial', '')).zfill(7)}"
        secondaries = get_secondaires(self.session_manager, base_nrc, is_pm=is_pm)
        if secondaries:
            logger.info(f"Établissements secondaires trouvés pour {base_nrc} : {len(secondaries)}")
            result["etablissements_secondaires"] = secondaries
        else:
            result["etablissements_secondaires"] = None

        return result


# ── Compatibilité descendante (Tests & CLI) ───────────────────────────────────

# For backwards compatibility during the refactoring process
SidjilcomSessionFacade = SidjilcomFacade 

if __name__ == "__main__":
    import sys
    import json
    if len(sys.argv) < 2:
        print("Usage: python facade.py <rc_number>")
        sys.exit(1)

    rc_test = sys.argv[1]
    with SidjilcomFacade() as sidj:
        print(f"[*] Testing Lookup on modularized facade for: {rc_test}")
        res = sidj.lookup(rc_test)
        
        # Windows console unicode workaround
        if sys.platform == "win32":
            res_str = json.dumps(res, indent=2, ensure_ascii=False)
            try:
                print(res_str)
            except UnicodeEncodeError:
                print(res_str.encode('ascii', 'replace').decode('ascii'))
        else:
            print(json.dumps(res, indent=2, ensure_ascii=False))
