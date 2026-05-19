import re
import time
import html
import logging
import requests
from typing import Dict, Any, Tuple
from bs4 import BeautifulSoup
from sidjilcom_session import SidjilcomSession, SEARCH_URL, PORTLET_ID, PORTLET_PREFIX, _extract_auth_token

logger = logging.getLogger("sidjilcom_search")

PP_FORMES = {"A", "C", "D", "P"}
FORME_ARABIC_LABELS = {
    "A": "أ", "D": "د", "P": "و1", "B": "ب", "E": "ي", "C": "ك",
}

def execute_search_post(session_manager: SidjilcomSession, parsed: dict) -> Tuple[bool, str, str]:
    """
    Exécute la complexe requête POST SPA Liferay pour rechercher un RC.
    Retourne (success, html_body, reason).
    """
    if getattr(session_manager, "_logged_in", False) is False:
        if not session_manager.ensure_auth():
            return False, "", "login_failed"

    forme = str(parsed.get("forme", "A")).upper()
    is_pp = forme in PP_FORMES
    label = "PP" if is_pp else "PM"
    jsp = "%2FrecherchePP.jsp" if is_pp else "%2FrecherchePM.jsp"

    # 1. Charger la page de recherche pour générer le bon p_auth et p_p_id
    try:
        resp = session_manager._get(SEARCH_URL)
        if "/login" in resp.url or "se-connecter" in resp.url.lower():
            logger.warning("Session HTTP expirée, reconnexion…")
            session_manager.invalidate()
            if not session_manager.ensure_auth():
                return False, "", "login_failed"
            resp = session_manager._get(SEARCH_URL)
    except requests.RequestException as e:
        logger.error(f"Échec accès page de recherche : {e}")
        return False, "", "error"

    html_content = resp.text
    p_auth = _extract_auth_token(html_content) or getattr(session_manager, "_auth_token", "")
    
    soup = BeautifulSoup(html_content, "html.parser")
    portlet = soup.find("section", {"id": lambda x: x and isinstance(x, str) and "RechercheDetailleePortlet" in x})
    raw_id_val = portlet.get("id") if portlet else None
    raw_id: str = str(raw_id_val) if raw_id_val else f"portlet_{PORTLET_ID}"
    p_p_id: str = raw_id[8:] if raw_id.startswith("portlet_") else raw_id
    prefix = f"_{p_p_id}_"

    # 2. Initialiser le fragment JSP 
    pp_url = f"{SEARCH_URL}?p_p_id={p_p_id}&{prefix}mvcPath={jsp}"
    if p_auth: pp_url += f"&p_auth={p_auth}"
    
    try:
        resp_fragment = session_manager._get(pp_url)
        fragment_html = resp_fragment.text
    except:
        fragment_html = html_content 

    # 3. Préparer le Hook Senna.js (lifecycle=1 POST)
    action_val = "actionPM" if not is_pp else "action"
    action_url = (
        f"{SEARCH_URL}"
        f"?p_p_id={p_p_id}&p_p_lifecycle=1&p_p_state=normal&p_p_mode=view"
        f"&{prefix}javax.portlet.action={action_val}"
    )

    payload = {
        f"{prefix}formDate": str(int(time.time() * 1000)),
        f"{prefix}nrc1": str(parsed.get("annee", "") or ""),
        f"{prefix}nrc2": "A", 
        f"{prefix}nrc3": str(parsed.get("serial", "") or ""),
        f"{prefix}nrc4": str(parsed.get("branche", "") or ""),
        f"{prefix}nrc5": str(parsed.get("wilaya", "") or "-1"),
        f"{prefix}wilcom": "",
        f"{prefix}secteur": "-1",
        f"{prefix}activite": "",
        f"{prefix}deb_immat": "",
        f"{prefix}fin_immat": "",
        f"{prefix}checkboxNames": "presume",
        f"{prefix}Rechercher": "",
    }
    
    if not is_pp:
        payload.update({
            f"{prefix}raison_social": "", f"{prefix}forme_juridi": "-1",
            f"{prefix}nom_prenom_assoc": "", f"{prefix}d_naiss": "",
            f"{prefix}nation": "", f"{prefix}qualite_associe": "-1",
        })
    else:
        payload.update({
            f"{prefix}nom_com": "", f"{prefix}nom": "", f"{prefix}prenom": "",
            f"{prefix}d_naiss": "", f"{prefix}nation": "",
        })
        
    if p_auth: payload["p_auth"] = p_auth

    # Résolution dynamique du "nrc2" (lettre PP/PM) basée sur le code Arabe du <select> 
    frag_soup = BeautifulSoup(fragment_html, "html.parser")
    nrc2_sel = frag_soup.find("select", {"id": lambda x: x and "nrc2" in x})
    if nrc2_sel:
        arabic_label = FORME_ARABIC_LABELS.get(forme, "")
        for opt in nrc2_sel.find_all("option"):
            if arabic_label and arabic_label in opt.text:
                payload[f"{prefix}nrc2"] = opt.get("value", "A")
                break

    multipart_data = {k: (None, str(v)) for k, v in payload.items()}
    headers = session_manager._session.headers.copy()
    headers.update({
        "Referer": pp_url,
        "X-PJAX": "true",
        "X-Requested-With": "XMLHttpRequest",
    })

    try:
        resp_post = session_manager._session.post(action_url, files=multipart_data, headers=headers)
        resp_post.raise_for_status()
    except requests.RequestException as e:
        logger.error(f"Erreur requête SPA POST: {e}")
        return False, "", "error"

    # Dé-échappement de la réponse JSON Senna/Liferay
    body = resp_post.text
    body = re.sub(r'\\x([0-9a-fA-F]{2})', lambda m: chr(int(m.group(1), 16)), body)
    body = html.unescape(body)

    if any(m in body.lower() for m in ["résultat pour les critères", "pas de résultat", "aucun résultat", "لا توجد"]):
        return False, body, "no_results"

    if "<table" not in body.lower():
        return False, body, "error"

    return True, body, label
