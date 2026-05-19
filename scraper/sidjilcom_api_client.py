import html
import re
import logging
import requests
from typing import Dict, List, Any
from bs4 import BeautifulSoup

from sidjilcom_session import SidjilcomSession, SEARCH_URL, PORTLET_ID, PORTLET_PREFIX
from sidjilcom_parser import parse_detail_fragment, map_raw_details

logger = logging.getLogger("sidjilcom_api")
HTTP_TIMEOUT = 30

def get_details_by_id(session_manager: SidjilcomSession, id_commercant: str, forme: str) -> Dict[str, str]:
    """
    Récupère les détails étendus via un cycle en deux étapes :
    1. Lifecycle=2 (Resource) : 'cmd=get_detailsCommercantById' pour l'activation.
    2. Lifecycle=0 (Render) : mvcPath='/detailsPP.jsp' (ou PM) pour récupérer le contenu.
    """
    is_pp = (forme.upper() == "PP")
    setter_jsp = "/resultatRecherchePp.jsp" if is_pp else "/resultatRecherchePm.jsp"
    render_jsp = "/detailsPP.jsp" if is_pp else "/detailPM.jsp"
    cmd = "get_detailsCommercantById" if is_pp else "get_detailSocieteById"

    # --- STEP 1: SETTER ---
    setter_params = {
        "p_p_id": PORTLET_ID,
        "p_p_lifecycle": "2",
        "p_p_state": "normal",
        "p_p_mode": "view",
        "p_p_cacheability": "cacheLevelPage",
        f"{PORTLET_PREFIX}cmd": cmd,
        f"{PORTLET_PREFIX}mvcPath": setter_jsp,
        f"{PORTLET_PREFIX}id_commercant": id_commercant,
        f"{PORTLET_PREFIX}nat_hist": "0",
    }
    if session_manager._auth_token:
        setter_params["p_auth"] = session_manager._auth_token

    try:
        setter_headers = session_manager._session.headers.copy()
        setter_headers.update({
            "X-Requested-With": "XMLHttpRequest",
            "Referer": SEARCH_URL
        })
        resp_setter = session_manager._session.get(SEARCH_URL, params=setter_params, headers=setter_headers, timeout=HTTP_TIMEOUT)
        if resp_setter.text.strip() == "0":
            return {}
        
        # --- STEP 2: RENDER ---
        render_params = {
            "p_p_id": PORTLET_ID,
            "p_p_lifecycle": "0",
            "p_p_state": "normal",
            "p_p_mode": "view",
            f"{PORTLET_PREFIX}mvcPath": render_jsp,
        }
        if session_manager._auth_token:
            render_params["p_auth"] = session_manager._auth_token

        resp = session_manager._get(SEARCH_URL, params=render_params)
        html_frag = resp.text

        # Dé-échappement
        if "\\x" in html_frag:
            html_frag = re.sub(r'\\x([0-9a-fA-F]{2})', lambda m: chr(int(m.group(1), 16)), html_frag)
        html_frag = html.unescape(html_frag)
        
        raw_details = parse_detail_fragment(html_frag)
        return map_raw_details(raw_details)

    except requests.RequestException as e:
        logger.error(f"Erreur API (get_details_by_id) : {e}")
        return {}


def get_secondaires(session_manager: SidjilcomSession, base_nrc: str, is_pm: bool = True) -> List[Dict[str, Any]]:
    """
    Récupère la liste des établissements secondaires pour une Personne Morale ou Physique.
    Endpoint JSON natif (cmd=get_secondairesPmByNrc).
    Note: Pour les PP, la commande semble être la même ou acceptée par le backend.
    """
    # La commande 'get_secondairesByNrc' semble être la plus universelle (vue en probe)
    # ou 'get_secondairesPmByNrc' spécifique PM. On va utiliser get_secondairesByNrc pour les PP.
    cmd = "get_secondairesPmByNrc" if is_pm else "get_secondairesByNrc"
    
    params = {
        "p_p_id": PORTLET_ID,
        "p_p_lifecycle": "2",
        "p_p_state": "normal",
        "p_p_mode": "view",
        "p_p_cacheability": "cacheLevelPage",
        f"{PORTLET_PREFIX}cmd": cmd,
        f"{PORTLET_PREFIX}nrc": base_nrc,
    }
    if session_manager._auth_token:
        params["p_auth"] = session_manager._auth_token

    try:
        headers = session_manager._session.headers.copy()
        headers.update({
            "X-Requested-With": "XMLHttpRequest",
            "Referer": SEARCH_URL
        })
        resp = session_manager._session.get(SEARCH_URL, params=params, headers=headers, timeout=HTTP_TIMEOUT)
        
        try:
            data = resp.json()
        except ValueError:
            logger.error(f"La réponse n'est pas du JSON valide: {resp.text[:100]}...")
            return []

        secondaires = []
        if isinstance(data, list):
            for item in data:
                secondaires.append({
                    "id_commercant": item.get("nrcEtsWil", ""),  # RC format local (ex: 02B0000000)
                    "wilaya": item.get("libWilfr", ""),          # Ex: CHLEF
                    "adresse": item.get("adrFR", "") or item.get("adrAR", ""),
                    "date_immat": item.get("dtNrc", ""),         # Timestamp souvent formaté
                })
        return secondaires
        
    except requests.RequestException as e:
        logger.error(f"Erreur API (get_secondaires): {e}")
        return []
